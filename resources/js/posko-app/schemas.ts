import { z } from 'zod';

/**
 * Validasi form di HP (offline). Mencerminkan aturan server di SyncService,
 * agar petugas langsung tahu kesalahan tanpa menunggu sinyal (PRD F1.3 AC2).
 */

export const MAX_PER_CATEGORY = 10_000;

const count = z
    .number({ error: 'Isi dengan angka' })
    .int('Harus bilangan bulat')
    .min(0, 'Tidak boleh negatif')
    .max(
        MAX_PER_CATEGORY,
        `Maksimal ${MAX_PER_CATEGORY.toLocaleString('id-ID')}`,
    );

export { REFUGEE_FIELDS } from '@/lib/refugees';
export type { RefugeeKey } from '@/lib/refugees';

export const reportSchema = z
    .object({
        dewasa: count,
        anak: count,
        balita: count,
        bayi: count,
        ibu_hamil: count,
        lansia: count,
        disabilitas: count,
        note: z.string().max(500, 'Catatan maksimal 500 karakter'),
    })
    .refine(
        (r) =>
            r.disabilitas <=
            r.dewasa + r.anak + r.balita + r.bayi + r.ibu_hamil + r.lansia,
        {
            message:
                'Penyandang disabilitas tidak boleh melebihi total pengungsi',
            path: ['disabilitas'],
        },
    );

export type ReportInput = z.infer<typeof reportSchema>;

export function makeStockSchema(currentStock: number) {
    return z
        .object({
            item_id: z
                .number({ error: 'Pilih barang' })
                .int()
                .positive('Pilih barang'),
            type: z.enum(['masuk', 'keluar']),
            qty: z
                .number({ error: 'Isi jumlah' })
                .positive('Jumlah harus lebih dari 0')
                .max(1_000_000, 'Jumlah terlalu besar'),
            note: z.string().max(255, 'Catatan maksimal 255 karakter'),
        })
        .refine((s) => s.type !== 'keluar' || s.qty <= currentStock, {
            message: 'Stok tidak cukup untuk dikeluarkan',
            path: ['qty'],
        });
}

export type StockInput = z.infer<ReturnType<typeof makeStockSchema>>;

/**
 * Konfirmasi bantuan diterima (PRD F1.7 AC2): jumlah > 0 dan tidak melebihi
 * jumlah yang diklaim relawan. Barang tidak datang → jangan dikonfirmasi.
 */
export function makeConfirmSchema(claimedQty: number) {
    return z.object({
        received_qty: z
            .number({ error: 'Isi jumlah yang diterima' })
            .positive('Jumlah harus lebih dari 0')
            .max(
                claimedQty,
                `Maksimal ${claimedQty.toLocaleString('id-ID')} (jumlah yang diklaim)`,
            ),
    });
}

/** Ubah hasil zod menjadi { field: pesan } untuk ditampilkan di form. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
    const errors: Record<string, string> = {};

    for (const issue of error.issues) {
        const key = String(issue.path[0] ?? 'form');
        errors[key] ??= issue.message;
    }

    return errors;
}
