import { apiRequest, AuthError, HttpError, NetworkError } from './api';
import type { SyncResponse } from './api';
import { db, getDeviceId, setMeta } from './db';
import type {
    OutboxPledgeConfirmation,
    OutboxReport,
    OutboxStockMovement,
} from './db';
import { bootstrap, markSessionExpired } from './session';

/**
 * Pengirim antrean (outbox) ke POST /api/v1/sync (PRD F1.6).
 *
 * - Pemicu: event "online", interval 30 detik saat ada antrean, aplikasi dibuka,
 *   tombol "Kirim sekarang".
 * - Hanya satu proses sinkron pada satu waktu (lock di memori).
 * - Maksimal 100 data per request; sisanya dikirim di putaran berikutnya.
 * - Diterima/duplikat → "synced"; ditolak → "failed" + pesan.
 * - Gagal jaringan → tetap "pending", dicoba lagi dengan jeda 30s, 60s, 120s, maks 5 menit.
 */

export const BATCH_SIZE = 100;
export const INTERVAL_MS = 30_000;
export const MAX_BACKOFF_MS = 5 * 60_000;

export type SyncOutcome =
    | { kind: 'idle' }
    | { kind: 'success'; sent: number; failed: number }
    | { kind: 'offline' }
    | { kind: 'auth' }
    | { kind: 'error'; message: string };

type Listener = (state: SyncState) => void;

export interface SyncState {
    running: boolean;
    lastOutcome: SyncOutcome;
    /** Waktu (ms) paling cepat untuk mencoba lagi setelah gagal jaringan. */
    retryAt: number | null;
}

let state: SyncState = {
    running: false,
    lastOutcome: { kind: 'idle' },
    retryAt: null,
};
let failures = 0;
const listeners = new Set<Listener>();

function setState(next: Partial<SyncState>): void {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener(state));
}

export function getSyncState(): SyncState {
    return state;
}

export function subscribeSync(listener: Listener): () => void {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

/** Jeda percobaan ulang: 30s, 60s, 120s, ..., maks 5 menit. */
export function backoffDelay(failureCount: number): number {
    return Math.min(
        INTERVAL_MS * 2 ** Math.max(0, failureCount - 1),
        MAX_BACKOFF_MS,
    );
}

export async function countPending(): Promise<number> {
    const [reports, stock, confirmations] = await Promise.all([
        db.reports.where('state').equals('pending').count(),
        db.stockMovements.where('state').equals('pending').count(),
        db.pledgeConfirmations.where('state').equals('pending').count(),
    ]);

    return reports + stock + confirmations;
}

interface Batch {
    reports: OutboxReport[];
    stock: OutboxStockMovement[];
    confirmations: OutboxPledgeConfirmation[];
}

async function nextBatch(): Promise<Batch> {
    // Urut waktu kejadian, laporan dulu, total maksimal 100
    const reports = await db.reports
        .where('state')
        .equals('pending')
        .sortBy('recorded_at');
    const stock = await db.stockMovements
        .where('state')
        .equals('pending')
        .sortBy('recorded_at');
    const confirmations = await db.pledgeConfirmations
        .where('state')
        .equals('pending')
        .sortBy('recorded_at');

    const batch: Batch = { reports: [], stock: [], confirmations: [] };
    let room = BATCH_SIZE;

    batch.reports = reports.slice(0, room);
    room -= batch.reports.length;
    batch.stock = stock.slice(0, room);
    room -= batch.stock.length;
    batch.confirmations = confirmations.slice(0, room);

    return batch;
}

function batchSize(batch: Batch): number {
    return (
        batch.reports.length + batch.stock.length + batch.confirmations.length
    );
}

async function sendBatch(batch: Batch): Promise<SyncResponse> {
    return apiRequest<SyncResponse>('/sync', {
        method: 'POST',
        body: {
            device_id: await getDeviceId(),
            client_sent_at: new Date().toISOString(),
            reports: batch.reports.map(
                ({ state: _s, error: _e, attempts: _a, ...record }) => record,
            ),
            stock_movements: batch.stock.map(
                ({ state: _s, error: _e, attempts: _a, ...record }) => record,
            ),
            pledge_confirmations: batch.confirmations.map(
                ({ state: _s, error: _e, attempts: _a, ...record }) => record,
            ),
        },
    });
}

/**
 * Tandai hasil per record. uuid unik di ketiga tabel, jadi cukup update
 * di tabel tempat record itu berada.
 */
async function applyResult(
    batch: Batch,
    response: SyncResponse,
): Promise<{ failed: number; resolved: number }> {
    const done = new Set([...response.accepted, ...response.duplicates]);
    const rejected = new Map(response.rejected.map((r) => [r.uuid, r]));
    let resolved = 0;

    await db.transaction(
        'rw',
        [db.reports, db.stockMovements, db.pledgeConfirmations],
        async () => {
            const tables = [
                [db.reports, batch.reports],
                [db.stockMovements, batch.stock],
                [db.pledgeConfirmations, batch.confirmations],
            ] as const;

            for (const [table, records] of tables) {
                for (const record of records) {
                    const reject = rejected.get(record.uuid);

                    if (reject) {
                        await table.update(record.uuid, {
                            state: 'failed',
                            error: reject.message,
                            attempts: record.attempts + 1,
                        });
                        resolved++;
                    } else if (done.has(record.uuid)) {
                        await table.update(record.uuid, {
                            state: 'synced',
                            error: undefined,
                            attempts: record.attempts + 1,
                        });
                        resolved++;
                    }
                }
            }
        },
    );

    return { failed: rejected.size, resolved };
}

/** Batch ditolak utuh (422): tandai semua gagal agar antrean tidak macet. */
async function failWholeBatch(batch: Batch, message: string): Promise<void> {
    await db.transaction(
        'rw',
        [db.reports, db.stockMovements, db.pledgeConfirmations],
        async () => {
            for (const r of batch.reports) {
                await db.reports.update(r.uuid, {
                    state: 'failed',
                    error: message,
                });
            }

            for (const s of batch.stock) {
                await db.stockMovements.update(s.uuid, {
                    state: 'failed',
                    error: message,
                });
            }

            for (const c of batch.confirmations) {
                await db.pledgeConfirmations.update(c.uuid, {
                    state: 'failed',
                    error: message,
                });
            }
        },
    );
}

/**
 * Kirim semua antrean. Aman dipanggil berkali-kali: jika sedang berjalan,
 * panggilan berikutnya langsung kembali (lock).
 *
 * @param force abaikan jeda backoff (tombol "Kirim sekarang")
 */
export async function syncNow(force = false): Promise<SyncOutcome> {
    if (state.running) {
        return state.lastOutcome;
    }

    if (!force && state.retryAt !== null && Date.now() < state.retryAt) {
        return state.lastOutcome;
    }

    setState({ running: true });

    let sent = 0;
    let failed = 0;
    let outcome: SyncOutcome = { kind: 'idle' };

    try {
        for (;;) {
            const batch = await nextBatch();

            if (batchSize(batch) === 0) {
                break;
            }

            try {
                const response = await sendBatch(batch);
                const result = await applyResult(batch, response);
                failed += result.failed;
                sent += response.accepted.length + response.duplicates.length;

                if (response.posko) {
                    await setMeta('posko', response.posko);
                }

                // Pengaman: server tidak menyebut record mana pun → jangan
                // mengulang batch yang sama tanpa henti; coba lagi di putaran berikutnya.
                if (result.resolved === 0) {
                    break;
                }
            } catch (error) {
                if (error instanceof HttpError && error.status === 422) {
                    await failWholeBatch(batch, error.message);
                    failed += batchSize(batch);
                    continue;
                }

                throw error;
            }
        }

        failures = 0;
        outcome =
            sent > 0 || failed > 0
                ? { kind: 'success', sent, failed }
                : { kind: 'idle' };
        setState({ retryAt: null });

        // Segarkan stok server & status posko setelah data masuk
        if (sent > 0) {
            await bootstrap().catch(() => undefined);
        }
    } catch (error) {
        if (error instanceof AuthError) {
            await markSessionExpired();
            outcome = { kind: 'auth' };
        } else if (error instanceof NetworkError) {
            failures += 1;
            setState({ retryAt: Date.now() + backoffDelay(failures) });
            outcome = { kind: 'offline' };
        } else {
            failures += 1;
            setState({ retryAt: Date.now() + backoffDelay(failures) });
            outcome = {
                kind: 'error',
                message:
                    error instanceof Error
                        ? error.message
                        : 'Gagal mengirim data',
            };
        }
    } finally {
        setState({ running: false, lastOutcome: outcome });
    }

    return outcome;
}

let started = false;

/**
 * Pasang pemicu sinkron otomatis. Dipanggil sekali saat aplikasi dibuka.
 */
export function startAutoSync(): () => void {
    if (started) {
        return () => undefined;
    }

    started = true;

    const onOnline = () => {
        // Sinyal kembali: abaikan jeda backoff
        void syncNow(true);
    };

    const tick = async () => {
        if ((await countPending()) > 0) {
            await syncNow();
        }
    };

    window.addEventListener('online', onOnline);
    const timer = window.setInterval(() => void tick(), INTERVAL_MS);
    void syncNow(); // aplikasi dibuka

    return () => {
        started = false;
        window.removeEventListener('online', onOnline);
        window.clearInterval(timer);
    };
}
