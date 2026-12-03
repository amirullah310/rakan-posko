/**
 * Tipe domain Rakan Posko. Mencerminkan API Resource di app/Http/Resources
 * (PRD §13). Jika Resource berubah, ubah juga file ini.
 */

export type PoskoStatus =
    | 'belum_terverifikasi'
    | 'tidak_melapor'
    | 'merah'
    | 'kuning'
    | 'hijau';

export type PledgeStatus = 'diklaim' | 'dikirim' | 'diterima' | 'batal';

export type ItemPriority = 'tinggi' | 'sedang' | 'rendah';

export type ItemConsumption = 'harian' | 'sekali';

export type UserRole = 'relawan' | 'petugas' | 'koordinator';

export type RefugeeCategory =
    | 'dewasa'
    | 'anak'
    | 'balita'
    | 'bayi'
    | 'ibu_hamil'
    | 'lansia';

export interface Item {
    id: number;
    code: string;
    name: string;
    unit: string;
    priority: ItemPriority;
    consumption: ItemConsumption;
    sort_order: number;
}

export interface TopShortage {
    item_code: string;
    item_name: string;
    unit: string;
    shortage_qty: number;
}

/** MapPoskoResource (PRD §13.6) */
export interface MapPosko {
    id: number;
    name: string;
    kabupaten: string;
    kecamatan: string;
    gampong: string;
    lat: number;
    lng: number;
    status: PoskoStatus;
    status_reason: string | null;
    total_refugees: number;
    last_report_at: string | null;
    needs_score: number;
    top_shortages: TopShortage[];
}

export interface MapSummary {
    poskos: number;
    refugees: number;
    red: number;
    stale: number;
}

export interface MapResponse {
    generated_at: string;
    summary: MapSummary;
    data: MapPosko[];
}

export type RefugeeCounts = Record<RefugeeCategory, number> & {
    disabilitas: number;
};

export interface PoskoReport extends RefugeeCounts {
    uuid: string;
    total: number;
    note: string | null;
    recorded_at: string;
}

/** PoskoNeedResource */
export interface PoskoNeed {
    item_id: number;
    item_code: string;
    item_name: string;
    unit: string;
    priority: ItemPriority;
    consumption: ItemConsumption;
    required_qty: number;
    available_qty: number;
    in_transit_qty: number;
    shortage_qty: number;
    coverage_days: number | null;
}

/** PoskoDetailResource */
export interface PoskoDetail extends Omit<MapPosko, 'top_shortages'> {
    address_note: string | null;
    verified: boolean;
    needs_updated_at: string | null;
    latest_report: PoskoReport | null;
    needs: PoskoNeed[];
    /** Hanya untuk koordinator. */
    petugas?: { name: string; phone: string | null } | null;
}

/** PledgeResource */
export interface Pledge {
    id: number;
    uuid: string;
    status: PledgeStatus;
    qty: number;
    received_qty: number | null;
    eta: string | null;
    note: string | null;
    created_at: string;
    shipped_at: string | null;
    received_at: string | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    item: { id: number; code: string; name: string; unit: string };
    posko: { id: number; name: string; kecamatan: string; kabupaten: string };
    volunteer_name?: string;
    allowed_transitions: PledgeStatus[];
}

/** NeedRowResource — satu baris /kebutuhan (posko × barang yang kurang) */
export interface NeedRow {
    id: number;
    shortage_qty: number;
    required_qty: number;
    in_transit_qty: number;
    coverage_days: number | null;
    posko: {
        id: number;
        name: string;
        kecamatan: string;
        kabupaten: string;
        status: PoskoStatus;
    };
    item: {
        id: number;
        code: string;
        name: string;
        unit: string;
        priority: ItemPriority;
    };
}

/** Target klaim: cukup informasi untuk form klaim. */
export interface ClaimTarget {
    posko: { id: number; name: string };
    item: { id: number; code: string; name: string; unit: string };
    shortage_qty: number;
}
