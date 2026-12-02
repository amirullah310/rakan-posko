import { formatDistanceToNowStrict } from 'date-fns';
import { id } from 'date-fns/locale';

/**
 * Format angka & waktu untuk UI berbahasa Indonesia.
 * Data dari server berupa UTC ISO 8601; tampilan memakai zona WIB (PRD NF8).
 */

const DISPLAY_TIMEZONE = 'Asia/Jakarta';

const numberFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
});

/** 1234.5 → "1.234,5" */
export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

/** Jumlah + satuan: (40, 'liter') → "40 liter" */
export function formatQty(value: number, unit: string): string {
    return `${formatNumber(value)} ${unit}`;
}

/** "2026-12-20T03:10:00Z" → "12 menit lalu" */
export function formatRelative(iso: string | null): string {
    if (!iso) {
        return 'belum pernah';
    }

    return formatDistanceToNowStrict(new Date(iso), {
        addSuffix: true,
        locale: id,
    });
}

/** "2026-12-20T03:10:00Z" → "20 Des 2026, 10.10 WIB" */
export function formatDateTime(iso: string | null): string {
    if (!iso) {
        return '-';
    }

    const formatted = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: DISPLAY_TIMEZONE,
    }).format(new Date(iso));

    return `${formatted} WIB`;
}

/** Jam saja: "10.42.13 WIB" (untuk penanda "diperbarui terakhir"). */
export function formatClock(date: Date): string {
    const formatted = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: DISPLAY_TIMEZONE,
    }).format(date);

    return `${formatted} WIB`;
}

/** Hari cakupan: 0.4 → "0,4 hari"; null → "-" */
export function formatDays(days: number | null): string {
    return days === null ? '-' : `${formatNumber(days)} hari`;
}
