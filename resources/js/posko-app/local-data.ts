import type { ApiReport } from './api';
import { db } from './db';
import type { OutboxReport } from './db';
import { latestServerReport } from './session';

/**
 * Data yang ditampilkan PWA saat offline: gabungan data server terakhir
 * (bootstrap) dan data lokal yang belum terkirim.
 */

/**
 * Stok lokal per item = stok server terakhir + pergerakan lokal yang belum
 * terkirim (masuk +, keluar −) (PRD §12.3). Satu-satunya perhitungan yang
 * boleh dilakukan di frontend (aturan arsitektur PRD §8 butir 2).
 */
export async function localStock(): Promise<Map<number, number>> {
    const [server, pending] = await Promise.all([
        db.serverStock.toArray(),
        db.stockMovements.where('state').equals('pending').toArray(),
    ]);

    const stock = new Map<number, number>();

    for (const row of server) {
        stock.set(row.item_id, row.available_qty);
    }

    for (const movement of pending) {
        const sign = movement.type === 'keluar' ? -1 : 1;
        stock.set(
            movement.item_id,
            (stock.get(movement.item_id) ?? 0) + sign * movement.qty,
        );
    }

    return stock;
}

/**
 * Laporan terakhir untuk mengisi form (PRD F1.3 AC4): yang paling baru antara
 * laporan lokal (belum/sudah terkirim) dan laporan dari server.
 */
export async function latestReport(): Promise<Pick<
    ApiReport,
    | 'dewasa'
    | 'anak'
    | 'balita'
    | 'bayi'
    | 'ibu_hamil'
    | 'lansia'
    | 'disabilitas'
    | 'recorded_at'
> | null> {
    const local: OutboxReport | undefined = await db.reports
        .orderBy('recorded_at')
        .filter((r) => r.state !== 'failed')
        .last();
    const server = await latestServerReport();

    if (local && (!server || local.recorded_at > server.recorded_at)) {
        return local;
    }

    return server;
}
