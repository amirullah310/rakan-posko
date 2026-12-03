import anak from '../../images/ikon/warga/anak.svg';
import balita from '../../images/ikon/warga/balita.svg';
import bayi from '../../images/ikon/warga/bayi.svg';
import dewasa from '../../images/ikon/warga/dewasa.svg';
import disabilitas from '../../images/ikon/warga/disabilitas.svg';
import ibuHamil from '../../images/ikon/warga/ibu-hamil.svg';
import lansia from '../../images/ikon/warga/lansia.svg';

/**
 * Kategori pengungsi (PRD §11.1), dipakai PWA petugas dan halaman web.
 * Disabilitas dicatat terpisah: sudah termasuk dalam kategori usia di atas.
 * Ikon dari paket aset visual tim (resources/images/ikon/warga).
 */
export const REFUGEE_FIELDS = [
    { key: 'dewasa', label: 'Dewasa', hint: '18–59 tahun', icon: dewasa },
    { key: 'anak', label: 'Anak', hint: '5–17 tahun', icon: anak },
    { key: 'balita', label: 'Balita', hint: '6 bulan–4 tahun', icon: balita },
    { key: 'bayi', label: 'Bayi', hint: '0–6 bulan', icon: bayi },
    { key: 'ibu_hamil', label: 'Ibu hamil', hint: '', icon: ibuHamil },
    { key: 'lansia', label: 'Lansia', hint: '60 tahun ke atas', icon: lansia },
] as const;

export type RefugeeKey = (typeof REFUGEE_FIELDS)[number]['key'];

export const DISABILITY_ICON = disabilitas;
