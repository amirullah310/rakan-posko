import {
    AlertTriangle,
    CheckCircle2,
    CircleDashed,
    CircleSlash,
    Clock,
    PackageCheck,
    Truck,
    XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PledgeStatus, PoskoStatus } from '@/types/domain';

/**
 * SUMBER TUNGGAL warna, label, dan ikon status di frontend (PRD §15.2).
 * Status tidak boleh dibedakan dengan warna saja: selalu tampilkan label + ikon.
 */

export interface StatusMeta {
    label: string;
    description: string;
    /** Warna hex untuk marker peta (Leaflet tidak memakai kelas Tailwind). */
    color: string;
    /**
     * Kelas Tailwind untuk badge. Latar lembut + teks gelap agar kontras ≥ 4.5:1
     * (teks putih di atas amber/hijau PRD hanya ±3:1, tidak lolos NF5).
     */
    badgeClass: string;
    icon: LucideIcon;
}

export const POSKO_STATUS: Record<PoskoStatus, StatusMeta> = {
    merah: {
        label: 'Kritis',
        description: 'Kebutuhan utama habis dalam kurang dari 1 hari',
        color: '#dc2626',
        badgeClass: 'border border-status-merah bg-red-50 text-red-800',
        icon: AlertTriangle,
    },
    kuning: {
        label: 'Waspada',
        description: 'Kebutuhan utama cukup kurang dari 3 hari',
        color: '#d97706',
        badgeClass: 'border border-status-kuning bg-amber-50 text-amber-900',
        icon: Clock,
    },
    hijau: {
        label: 'Cukup',
        description: 'Kebutuhan utama tercukupi 3 hari',
        color: '#087a69',
        badgeClass: 'border border-status-hijau bg-[#e3f3ef] text-[#065e4d]',
        icon: CheckCircle2,
    },
    tidak_melapor: {
        label: 'Tidak melapor',
        description: 'Tidak ada laporan lebih dari 24 jam',
        color: '#6b7394',
        badgeClass: 'border border-status-abu bg-[#eef1f8] text-[#2a3358]',
        icon: CircleSlash,
    },
    belum_terverifikasi: {
        label: 'Belum terverifikasi',
        description: 'Menunggu verifikasi koordinator',
        color: '#6b7394',
        badgeClass:
            'border border-dashed border-status-abu bg-white text-gray-700',
        icon: CircleDashed,
    },
};

/** Urutan tampil di daftar: merah → tidak_melapor → kuning → hijau (PRD F3.1). */
export const POSKO_STATUS_ORDER: PoskoStatus[] = [
    'merah',
    'tidak_melapor',
    'kuning',
    'hijau',
];

export const PLEDGE_STATUS: Record<PledgeStatus, StatusMeta> = {
    diklaim: {
        label: 'Diklaim',
        description: 'Bantuan dijanjikan, belum dikirim',
        color: '#234fd5',
        badgeClass: 'border border-primary bg-[#e9effd] text-[#1a3aa6]',
        icon: PackageCheck,
    },
    dikirim: {
        label: 'Dikirim',
        description: 'Bantuan dalam perjalanan',
        color: '#d97706',
        badgeClass: 'border border-status-kuning bg-amber-50 text-amber-900',
        icon: Truck,
    },
    diterima: {
        label: 'Diterima',
        description: 'Bantuan sudah diterima posko',
        color: '#087a69',
        badgeClass: 'border border-status-hijau bg-[#e3f3ef] text-[#065e4d]',
        icon: CheckCircle2,
    },
    batal: {
        label: 'Batal',
        description: 'Klaim dibatalkan',
        color: '#6b7394',
        badgeClass: 'border border-status-abu bg-[#eef1f8] text-[#2a3358]',
        icon: XCircle,
    },
};

/** Langkah stepper klaim (tanpa "batal"). */
export const PLEDGE_STEPS: PledgeStatus[] = ['diklaim', 'dikirim', 'diterima'];
