import { apiRequest } from './api';
import type {
    ApiPosko,
    ApiReport,
    ApiUser,
    BootstrapResponse,
    LoginResponse,
} from './api';
import { db, getDeviceId, getMeta, setMeta } from './db';

/**
 * Sesi PWA: login, salin data server ke IndexedDB (bootstrap), logout.
 * Semua yang dibutuhkan saat offline disimpan di tabel meta/items/serverStock.
 */

export interface Session {
    user: ApiUser;
    posko: ApiPosko | null;
    /** true jika token ditolak server (401); antrean data tetap disimpan. */
    expired: boolean;
}

export async function loadSession(): Promise<Session | null> {
    const [token, user, posko, expired] = await Promise.all([
        getMeta<string>('token'),
        getMeta<ApiUser>('user'),
        getMeta<ApiPosko | null>('posko'),
        getMeta<boolean>('auth_expired'),
    ]);

    if (!user) {
        return null;
    }

    return { user, posko: posko ?? null, expired: !token || expired === true };
}

export async function login(email: string, password: string): Promise<void> {
    const response = await apiRequest<LoginResponse>('/auth/token', {
        method: 'POST',
        auth: false,
        body: {
            email,
            password,
            device_name: navigator.userAgent.slice(0, 100) || 'PWA',
        },
    });

    await getDeviceId();
    await db.transaction('rw', db.meta, async () => {
        await setMeta('token', response.token);
        await setMeta('token_expires_at', response.expires_at);
        await setMeta('user', response.user);
        await setMeta('posko', response.posko);
        await setMeta('auth_expired', false);
        await setMeta('last_email', email);
    });

    // Minta browser tidak menghapus IndexedDB saat memori HP penuh, agar data
    // "menunggu sinyal" tidak hilang. Hasilnya tidak wajib (browser boleh menolak).
    void navigator.storage?.persist?.();

    await bootstrap();
}

/**
 * Ambil data terbaru dari server dan simpan ke IndexedDB (PRD §13.3).
 */
export async function bootstrap(): Promise<void> {
    const data = await apiRequest<BootstrapResponse>('/bootstrap');

    await db.transaction(
        'rw',
        [db.meta, db.items, db.serverStock, db.incomingPledges],
        async () => {
            await setMeta('posko', data.posko);
            await setMeta('latest_report', data.latest_report);
            await setMeta('last_bootstrap_at', new Date().toISOString());

            await db.items.clear();
            await db.items.bulkPut(
                data.items.map((item) => ({
                    id: item.id,
                    code: item.code,
                    name: item.name,
                    unit: item.unit,
                    priority: item.priority,
                    sort_order: item.sort_order,
                })),
            );

            await db.serverStock.clear();
            await db.serverStock.bulkPut(data.stock);

            await db.incomingPledges.clear();
            await db.incomingPledges.bulkPut(data.incoming_pledges);
        },
    );
}

/**
 * Tandai sesi kedaluwarsa tanpa menghapus antrean (PRD F1.2 AC3).
 */
export async function markSessionExpired(): Promise<void> {
    await setMeta('auth_expired', true);
}

/**
 * Akhiri juga sesi login web (cookie) di browser yang sama. Tanpa ini, petugas
 * yang pernah masuk lewat /login tetap tercatat masuk di web, sehingga membuka
 * /login lagi tidak menampilkan form masuk. Token CSRF diambil dari cookie
 * XSRF-TOKEN yang dipasang Laravel; gagal (offline/belum ada cookie) diabaikan.
 */
async function endWebSession(): Promise<void> {
    const xsrf = document.cookie
        .split('; ')
        .find((c) => c.startsWith('XSRF-TOKEN='))
        ?.slice('XSRF-TOKEN='.length);

    if (!xsrf) {
        return;
    }

    try {
        await fetch('/logout', {
            method: 'POST',
            credentials: 'same-origin',
            redirect: 'manual',
            headers: { 'X-XSRF-TOKEN': decodeURIComponent(xsrf) },
        });
    } catch {
        // Offline: sesi web akan berakhir sendiri.
    }
}

/**
 * Keluar dari PWA. Data yang belum terkirim TIDAK dihapus, agar tidak hilang.
 */
export async function logout(): Promise<void> {
    try {
        await apiRequest('/auth/token', { method: 'DELETE' });
    } catch {
        // Offline atau token sudah tidak berlaku: tetap keluar secara lokal.
        // Token yang tidak dicabut akan kedaluwarsa sendiri (30 hari).
    }

    await db.transaction('rw', db.meta, async () => {
        await db.meta.bulkDelete([
            'token',
            'token_expires_at',
            'user',
            'posko',
            'latest_report',
            'auth_expired',
        ]);
    });

    await endWebSession();
}

export async function latestServerReport(): Promise<ApiReport | null> {
    return (await getMeta<ApiReport | null>('latest_report')) ?? null;
}
