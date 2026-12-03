import { useLiveQuery } from 'dexie-react-hooks';
import { ICONS } from '../icons';
import { POSKO_STATUS } from '@/lib/status';
import type { ApiPosko, ApiUser } from '../api';
import { getMeta } from '../db';
import { useFailedCount, useSyncState } from '../hooks';
import { unconfirmedIncoming } from '../local-data';
import { syncNow } from '../sync';
import type { Route } from '../app';

interface Props {
    user: ApiUser;
    online: boolean;
    pendingCount: number;
    navigate: (route: Route) => void;
    onLogout: () => void;
}

function timeAgo(iso: string | null): string {
    if (!iso) {
        return 'belum pernah';
    }

    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);

    if (minutes < 1) {
        return 'baru saja';
    }

    if (minutes < 60) {
        return `${minutes} menit lalu`;
    }

    const hours = Math.round(minutes / 60);

    return hours < 48
        ? `${hours} jam lalu`
        : `${Math.round(hours / 24)} hari lalu`;
}

export function HomeScreen({
    user,
    online,
    pendingCount,
    navigate,
    onLogout,
}: Props) {
    const posko = useLiveQuery(() => getMeta<ApiPosko | null>('posko'), []);
    const incomingCount =
        useLiveQuery(async () => (await unconfirmedIncoming()).length, []) ?? 0;
    const failedCount = useFailedCount();
    const sync = useSyncState();

    const status = posko ? POSKO_STATUS[posko.status] : null;
    const StatusIcon = status?.icon;

    return (
        <section className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4">
            <header className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-sm text-gray-600">
                        Petugas: {user.name}
                    </p>
                    <h1 className="text-2xl font-bold">
                        {/* undefined = masih dimuat dari IndexedDB */}
                        {posko === undefined
                            ? '…'
                            : (posko?.name ?? 'Belum ada posko')}
                    </h1>
                    {posko ? (
                        <p className="text-sm text-gray-600">
                            {posko.gampong}, {posko.kecamatan}
                        </p>
                    ) : null}
                </div>
                <button
                    type="button"
                    onClick={onLogout}
                    className="h-12 rounded-xl px-3 text-sm font-semibold text-gray-700 active:bg-gray-100"
                >
                    Keluar
                </button>
            </header>

            {posko && status && StatusIcon ? (
                <div
                    className={`flex flex-col gap-1 rounded-2xl p-4 ${status.badgeClass}`}
                >
                    <p className="flex items-center gap-2 text-lg font-bold">
                        <StatusIcon aria-hidden className="size-5" />
                        Status: {status.label}
                    </p>
                    {posko.status_reason ? <p>{posko.status_reason}</p> : null}
                    <p className="text-sm">
                        {posko.total_refugees.toLocaleString('id-ID')} pengungsi
                        · laporan terakhir {timeAgo(posko.last_report_at)}
                    </p>
                    <p className="text-xs">
                        Status dari server; diperbarui setelah data terkirim.
                    </p>
                </div>
            ) : null}

            <div
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
                    pendingCount > 0
                        ? 'border-status-kuning bg-amber-50'
                        : 'border-gray-200'
                }`}
            >
                <img
                    src={
                        sync.running
                            ? ICONS.sinkronisasi
                            : pendingCount > 0
                              ? ICONS.menungguSinyal
                              : ICONS.tersinkron
                    }
                    alt=""
                    aria-hidden
                    width={40}
                    height={40}
                    className="size-10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                    <p
                        className="text-lg font-bold"
                        data-testid="pending-count"
                    >
                        {pendingCount > 0
                            ? `${pendingCount} data menunggu sinyal`
                            : 'Semua data terkirim'}
                    </p>
                    <p className="text-sm text-gray-700">
                        {pendingCount === 0
                            ? 'Tidak ada data tertunda.'
                            : sync.running
                              ? 'Mengirim…'
                              : online
                                ? 'Akan dikirim otomatis.'
                                : 'Tersimpan di HP. Akan dikirim otomatis saat ada sinyal.'}
                    </p>
                </div>
                {pendingCount > 0 ? (
                    <button
                        type="button"
                        disabled={sync.running}
                        onClick={() => void syncNow(true)}
                        className="h-12 shrink-0 rounded-xl bg-primary px-4 font-semibold text-white disabled:opacity-60"
                    >
                        Kirim sekarang
                    </button>
                ) : null}
            </div>

            {failedCount > 0 ? (
                <button
                    type="button"
                    onClick={() => navigate('failed')}
                    className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border-2 border-status-merah bg-red-50 p-4 text-left font-bold text-red-800"
                >
                    <img
                        src={ICONS.perluDiperbaiki}
                        alt=""
                        aria-hidden
                        width={32}
                        height={32}
                        className="size-8 shrink-0"
                    />
                    <span className="flex-1">
                        {failedCount} data perlu diperbaiki
                    </span>
                    <span aria-hidden>→</span>
                </button>
            ) : null}

            <nav className="mt-2 flex flex-col gap-3">
                <BigAction
                    label="Lapor Pengungsi"
                    icon={ICONS.komposisiPengungsi}
                    description="Jumlah pengungsi per kategori"
                    onClick={() => navigate('report')}
                />
                <BigAction
                    label="Catat Stok"
                    icon={ICONS.stokGudang}
                    description="Barang masuk atau keluar"
                    onClick={() => navigate('stock')}
                />
                <BigAction
                    label="Bantuan Masuk"
                    icon={ICONS.dikirim}
                    description={
                        incomingCount > 0
                            ? `${incomingCount} bantuan sedang menuju posko`
                            : 'Belum ada bantuan dalam perjalanan'
                    }
                    onClick={() => navigate('incoming')}
                />
            </nav>
        </section>
    );
}

function BigAction({
    label,
    icon,
    description,
    onClick,
}: {
    label: string;
    icon: string;
    description: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex min-h-20 items-center gap-4 rounded-2xl bg-primary px-4 py-4 text-left text-white shadow active:opacity-90"
        >
            <img
                src={icon}
                alt=""
                aria-hidden
                width={48}
                height={48}
                className="size-12 shrink-0 rounded-xl bg-white p-1.5"
            />
            <span className="flex flex-col">
                <span className="text-xl font-bold">{label}</span>
                <span className="text-sm opacity-90">{description}</span>
            </span>
        </button>
    );
}
