import { getMeta } from './db';

/**
 * Pembungkus fetch untuk API Rakan Posko (PRD §13):
 * - timeout 15 detik (sinyal lemah sering "menggantung", bukan gagal),
 * - header Authorization: Bearer <token> dari IndexedDB,
 * - error dibedakan agar sync tahu harus mencoba lagi atau tidak.
 */

export const API_TIMEOUT_MS = 15_000;

/** Tidak ada koneksi / timeout → data tetap di antrean dan dicoba lagi. */
export class NetworkError extends Error {
    constructor(message = 'Tidak ada koneksi ke server') {
        super(message);
        this.name = 'NetworkError';
    }
}

/** Token tidak berlaku (401) → tampilkan layar login lagi, antrean tidak dihapus. */
export class AuthError extends Error {
    constructor(message = 'Sesi berakhir. Silakan masuk lagi.') {
        super(message);
        this.name = 'AuthError';
    }
}

/** Server menjawab dengan error lain (403, 422, 429, 500...). */
export class HttpError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly body: unknown = null,
    ) {
        super(message);
        this.name = 'HttpError';
    }
}

interface RequestOptions {
    method?: 'GET' | 'POST' | 'DELETE';
    body?: unknown;
    /** false untuk endpoint publik (login, ping). */
    auth?: boolean;
    timeoutMs?: number;
}

function messageFrom(body: unknown, fallback: string): string {
    if (body && typeof body === 'object' && 'message' in body) {
        const message = (body as { message: unknown }).message;

        if (typeof message === 'string' && message !== '') {
            return message;
        }
    }

    return fallback;
}

export async function apiRequest<T>(
    path: string,
    {
        method = 'GET',
        body,
        auth = true,
        timeoutMs = API_TIMEOUT_MS,
    }: RequestOptions = {},
): Promise<T> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
    };

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    if (auth) {
        const token = await getMeta<string>('token');

        if (!token) {
            throw new AuthError();
        }

        headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;

    try {
        response = await fetch(`/api/v1${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: controller.signal,
            cache: 'no-store',
        });
    } catch {
        // fetch gagal (offline, DNS, timeout/abort) → anggap masalah jaringan
        throw new NetworkError();
    } finally {
        clearTimeout(timer);
    }

    const data: unknown =
        response.status === 204
            ? null
            : await response.json().catch(() => null);

    if (response.status === 401) {
        throw new AuthError();
    }

    if (!response.ok) {
        throw new HttpError(
            response.status,
            messageFrom(data, `Server menjawab ${response.status}`),
            data,
        );
    }

    return data as T;
}

/* ---------- Bentuk respons API (cermin Resource di server) ---------- */

export interface ApiPosko {
    id: number;
    name: string;
    kabupaten: string;
    kecamatan: string;
    gampong: string;
    verified: boolean;
    status:
        | 'belum_terverifikasi'
        | 'tidak_melapor'
        | 'merah'
        | 'kuning'
        | 'hijau';
    status_reason: string | null;
    total_refugees: number;
    last_report_at: string | null;
    needs_updated_at: string | null;
}

export interface ApiUser {
    id: number;
    name: string;
    role: 'relawan' | 'petugas' | 'koordinator';
}

export interface LoginResponse {
    token: string;
    expires_at: string;
    user: ApiUser;
    posko: ApiPosko | null;
}

export interface ApiReport {
    uuid: string;
    dewasa: number;
    anak: number;
    balita: number;
    bayi: number;
    ibu_hamil: number;
    lansia: number;
    disabilitas: number;
    total: number;
    note: string | null;
    recorded_at: string;
}

export interface BootstrapResponse {
    server_time: string;
    posko: ApiPosko | null;
    items: {
        id: number;
        code: string;
        name: string;
        unit: string;
        priority: 'tinggi' | 'sedang' | 'rendah';
        consumption: 'harian' | 'sekali';
        sort_order: number;
    }[];
    stock: { item_id: number; available_qty: number }[];
    latest_report: ApiReport | null;
    incoming_pledges: {
        uuid: string;
        item_id: number;
        qty: number;
        status: 'diklaim' | 'dikirim';
        volunteer_name: string;
        eta: string | null;
    }[];
}

export interface SyncRejected {
    uuid: string;
    code: 'validation' | 'forbidden' | 'invalid_transition' | 'clock_skew';
    message: string;
}

export interface SyncResponse {
    server_time: string;
    accepted: string[];
    duplicates: string[];
    rejected: SyncRejected[];
    posko: ApiPosko | null;
}
