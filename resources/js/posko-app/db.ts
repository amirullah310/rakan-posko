import Dexie from 'dexie';
import type { EntityTable } from 'dexie';

/**
 * Penyimpanan lokal (IndexedDB) untuk PWA petugas posko (PRD §12.3).
 *
 * - Tabel "outbox" (reports, stockMovements, pledgeConfirmations) berisi data
 *   yang dibuat saat offline dan menunggu dikirim ke server.
 * - Tabel referensi (meta, items, serverStock, incomingPledges) adalah salinan
 *   data server dari bootstrap terakhir agar aplikasi tetap bisa dipakai offline.
 */

export type SyncState = 'pending' | 'synced' | 'failed';

export interface OutboxReport {
    uuid: string;
    posko_id: number;
    dewasa: number;
    anak: number;
    balita: number;
    bayi: number;
    ibu_hamil: number;
    lansia: number;
    disabilitas: number;
    note?: string | null;
    recorded_at: string;
    state: SyncState;
    error?: string;
    attempts: number;
}

export type StockMovementType = 'masuk' | 'keluar' | 'koreksi';

export interface OutboxStockMovement {
    uuid: string;
    posko_id: number;
    item_id: number;
    type: StockMovementType;
    qty: number;
    note?: string | null;
    recorded_at: string;
    state: SyncState;
    error?: string;
    attempts: number;
}

export interface OutboxPledgeConfirmation {
    uuid: string;
    pledge_uuid: string;
    received_qty: number;
    recorded_at: string;
    state: SyncState;
    error?: string;
    attempts: number;
}

export interface MetaEntry {
    key: string;
    value: unknown;
}

export interface LocalItem {
    id: number;
    code: string;
    name: string;
    unit: string;
    priority: 'tinggi' | 'sedang' | 'rendah';
    sort_order: number;
}

export interface ServerStock {
    item_id: number;
    available_qty: number;
}

export interface IncomingPledge {
    uuid: string;
    item_id: number;
    qty: number;
    status: 'diklaim' | 'dikirim';
    volunteer_name: string;
    eta: string | null;
}

export class PoskoDatabase extends Dexie {
    reports!: EntityTable<OutboxReport, 'uuid'>;
    stockMovements!: EntityTable<OutboxStockMovement, 'uuid'>;
    pledgeConfirmations!: EntityTable<OutboxPledgeConfirmation, 'uuid'>;
    meta!: EntityTable<MetaEntry, 'key'>;
    items!: EntityTable<LocalItem, 'id'>;
    serverStock!: EntityTable<ServerStock, 'item_id'>;
    incomingPledges!: EntityTable<IncomingPledge, 'uuid'>;

    constructor() {
        super('rakan-posko');

        this.version(1).stores({
            reports: 'uuid, state, recorded_at',
            stockMovements: 'uuid, state, item_id, recorded_at',
            pledgeConfirmations: 'uuid, state, pledge_uuid',
            meta: 'key',
            items: 'id, code',
            serverStock: 'item_id',
            incomingPledges: 'uuid, status',
        });
    }
}

export const db = new PoskoDatabase();

export async function getMeta<T>(key: string): Promise<T | undefined> {
    const entry = await db.meta.get(key);

    return entry?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
    await db.meta.put({ key, value });
}

/**
 * ID perangkat dibuat sekali lalu disimpan, dipakai server untuk mencatat
 * asal setiap batch sinkronisasi.
 */
export async function getDeviceId(): Promise<string> {
    const existing = await getMeta<string>('device_id');

    if (existing) {
        return existing;
    }

    const id = crypto.randomUUID();
    await setMeta('device_id', id);

    return id;
}
