/**
 * Kategori pengungsi (PRD §11.1), dipakai PWA petugas dan halaman web.
 * Disabilitas dicatat terpisah: sudah termasuk dalam kategori usia di atas.
 */
export const REFUGEE_FIELDS = [
    { key: 'dewasa', label: 'Dewasa', hint: '18–59 tahun' },
    { key: 'anak', label: 'Anak', hint: '5–17 tahun' },
    { key: 'balita', label: 'Balita', hint: '6 bulan–4 tahun' },
    { key: 'bayi', label: 'Bayi', hint: '0–6 bulan' },
    { key: 'ibu_hamil', label: 'Ibu hamil', hint: '' },
    { key: 'lansia', label: 'Lansia', hint: '60 tahun ke atas' },
] as const;

export type RefugeeKey = (typeof REFUGEE_FIELDS)[number]['key'];
