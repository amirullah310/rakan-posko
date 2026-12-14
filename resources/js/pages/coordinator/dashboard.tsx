import { Head, Link, usePoll } from '@inertiajs/react';
import { AlertTriangle, ClipboardCheck, Phone } from 'lucide-react';
import { useState } from 'react';
import { PoskoMap } from '@/components/map/posko-map';
import { MARKER_IMAGES } from '@/components/map/marker-icons';
import { StatusLegend } from '@/components/map/status-legend';
import { StatusBadge } from '@/components/posko/status-badge';
import { usePolling } from '@/hooks/use-polling';
import { formatDateTime, formatNumber, formatRelative } from '@/lib/format';
import { REFUGEE_FIELDS } from '@/lib/refugees';
import { POSKO_STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';
import {
    dashboard as coordinatorDashboard,
    recap,
    verification,
} from '@/routes/coordinator';
import { show as poskoShow } from '@/routes/poskos';
import type { MapResponse, PoskoStatus } from '@/types/domain';
import diklaimIcon from '../../../images/gotong-royong/ikon/koordinasi/label-muatan.svg';
import diterimaIcon from '../../../images/gotong-royong/ikon/koordinasi/buku-serah-terima.svg';
import komposisiPengungsi from '../../../images/ikon/operasional/komposisi-pengungsi.svg';
import poskoIcon from '../../../images/gotong-royong/ikon/sarana/kanopi.svg';
import dokumenRekap from '../../../images/gotong-royong/ikon/koordinasi/rekap-per-posko.svg';
import timbangPrioritas from '../../../images/gotong-royong/adegan/timbang-prioritas.webp';
import { PageBanner } from '@/components/page-banner';

interface Summary {
    poskos: number;
    pending_verification: number;
    refugees: number;
    refugees_by_category: Record<string, number>;
    red: number;
    stale: number;
    active_pledges: number;
    received_last_24h: number;
}

interface CriticalPosko {
    id: number;
    name: string;
    kecamatan: string;
    kabupaten: string;
    status: PoskoStatus;
    status_reason: string | null;
    last_report_at: string | null;
    total_refugees: number;
    petugas: { name: string; phone: string | null } | null;
}

interface Props {
    summary: Summary;
    critical: CriticalPosko[];
}

/** Dashboard koordinator (PRD F5.1, §15.3): 6 angka, tabel posko kritis, peta mini. */
export default function CoordinatorDashboard({ summary, critical }: Props) {
    // angka & tabel ikut segar tanpa reload; peta mini memakai polling API peta
    usePoll(30_000, { only: ['summary', 'critical'] });
    const map = usePolling<MapResponse>('/api/v1/map/poskos', 10_000);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    const refugeeBreakdown = REFUGEE_FIELDS.map((f) => ({
        label: f.label,
        value: summary.refugees_by_category[f.key] ?? 0,
    }))
        .filter((row) => row.value > 0)
        .map((row) => `${row.label} ${formatNumber(row.value)}`)
        .join(' · ');

    return (
        <>
            <Head title="Dasbor koordinator" />

            <div className="flex flex-1 flex-col gap-6 p-4">
                <PageBanner
                    image={timbangPrioritas}
                    alt="Perwakilan warga membahas prioritas kebutuhan di balai pada malam hari"
                    position="center 40%"
                >
                    <header className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                                Dasbor koordinator
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Ringkasan seluruh posko terverifikasi.
                                Diperbarui otomatis.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {summary.pending_verification > 0 && (
                                <Link
                                    href={verification()}
                                    className="inline-flex items-center gap-2 rounded-md border border-status-kuning bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900"
                                >
                                    <ClipboardCheck
                                        aria-hidden
                                        className="size-4"
                                    />
                                    {summary.pending_verification} posko
                                    menunggu verifikasi
                                </Link>
                            )}
                            {/* unduhan berkas: <a> biasa, bukan kunjungan Inertia */}
                            <a
                                href={recap().url}
                                download
                                className="inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-medium hover:bg-accent"
                            >
                                <img
                                    src={dokumenRekap}
                                    alt=""
                                    aria-hidden
                                    width={20}
                                    height={20}
                                    className="size-5"
                                />
                                Unduh rekap (CSV)
                            </a>
                        </div>
                    </header>
                </PageBanner>

                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
                    <StatTile
                        icon={poskoIcon}
                        label="Posko terverifikasi"
                        value={summary.poskos}
                    />
                    <StatTile
                        icon={komposisiPengungsi}
                        label="Total pengungsi"
                        value={summary.refugees}
                        detail={refugeeBreakdown || undefined}
                    />
                    <StatTile
                        icon={MARKER_IMAGES.merah}
                        label={`Posko ${POSKO_STATUS.merah.label.toLowerCase()}`}
                        value={summary.red}
                        status="merah"
                    />
                    <StatTile
                        icon={MARKER_IMAGES.tidak_melapor}
                        label="Posko tidak melapor"
                        value={summary.stale}
                        status="tidak_melapor"
                        detail="> 24 jam tanpa laporan"
                    />
                    <StatTile
                        icon={diklaimIcon}
                        label="Klaim aktif"
                        value={summary.active_pledges}
                        detail="diklaim + dikirim"
                    />
                    <StatTile
                        icon={diterimaIcon}
                        label="Bantuan diterima"
                        value={summary.received_last_24h}
                        detail="24 jam terakhir"
                    />
                </dl>

                <div className="grid gap-6 xl:grid-cols-5">
                    <section
                        aria-labelledby="critical-title"
                        className="flex flex-col gap-3 xl:col-span-3"
                    >
                        {/* Tabel = merah + tidak melapor (PRD F5.1 AC2); kartu "Posko kritis" di atas hanya merah. */}
                        <div>
                            <h2
                                id="critical-title"
                                className="flex items-center gap-2 font-display text-3xl"
                            >
                                <AlertTriangle aria-hidden className="size-5" />
                                Perlu ditindak ({critical.length})
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {summary.red} posko kritis · {summary.stale}{' '}
                                posko tidak melapor
                            </p>
                        </div>
                        {critical.length === 0 ? (
                            <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
                                Tidak ada posko kritis atau yang berhenti
                                melapor saat ini.
                            </p>
                        ) : (
                            <CriticalList critical={critical} />
                        )}
                    </section>

                    <section
                        aria-labelledby="map-title"
                        className="flex flex-col gap-3 xl:col-span-2"
                    >
                        <h2 id="map-title" className="font-display text-3xl">
                            Peta posko
                        </h2>
                        <div className="relative isolate h-80 overflow-hidden rounded-lg border">
                            <PoskoMap
                                poskos={map.data?.data ?? []}
                                selectedId={selectedId}
                                onSelect={setSelectedId}
                            />
                            <StatusLegend className="absolute top-2 right-2 z-[500] max-w-[70%]" />
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

CoordinatorDashboard.layout = {
    breadcrumbs: [
        { title: 'Dasbor koordinator', href: coordinatorDashboard() },
    ],
};

function StatTile({
    icon,
    label,
    value,
    detail,
    status,
}: {
    /** Ikon dari paket aset visual tim (URL gambar). */
    icon: string;
    label: string;
    value: number;
    detail?: string;
    /** Status posko yang diwakili angka ini: ikon + garis warna, angka tetap warna teks. */
    status?: PoskoStatus;
}) {
    return (
        <div
            className={cn(
                'flex flex-col gap-1 rounded-lg border bg-card p-4',
                status === 'merah' &&
                    value > 0 &&
                    'border-l-4 border-l-status-merah',
                status === 'tidak_melapor' &&
                    value > 0 &&
                    'border-l-4 border-l-status-abu',
            )}
        >
            <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <img
                    src={icon}
                    alt=""
                    aria-hidden
                    width={24}
                    height={24}
                    className="size-6 shrink-0 object-contain"
                />
                {label}
            </dt>
            <dd className="font-display text-4xl leading-none tabular-nums">
                {formatNumber(value)}
            </dd>
            {detail && (
                <dd className="text-xs text-muted-foreground">{detail}</dd>
            )}
        </div>
    );
}

function CriticalList({ critical }: { critical: CriticalPosko[] }) {
    return (
        <>
            {/* Mobile: kartu */}
            <ul className="flex flex-col gap-2 md:hidden">
                {critical.map((posko) => (
                    <li
                        key={posko.id}
                        className="flex flex-col gap-1.5 rounded-lg border p-3"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <Link
                                href={poskoShow(posko.id)}
                                className="font-semibold text-primary underline-offset-2 hover:underline"
                            >
                                {posko.name}
                            </Link>
                            <StatusBadge status={posko.status} size="sm" />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {posko.kecamatan}, {posko.kabupaten} · lapor{' '}
                            {formatRelative(posko.last_report_at)}
                        </p>
                        {posko.status_reason && (
                            <p className="text-sm">{posko.status_reason}</p>
                        )}
                        <PetugasContact petugas={posko.petugas} />
                    </li>
                ))}
            </ul>

            {/* Desktop: tabel */}
            <div className="hidden overflow-x-auto rounded-lg border md:block">
                <table className="w-full text-sm">
                    <thead className="bg-muted text-left">
                        <tr>
                            <th className="px-3 py-2 font-semibold">Posko</th>
                            <th className="px-3 py-2 font-semibold">
                                Alasan status
                            </th>
                            <th className="px-3 py-2 font-semibold">
                                Laporan terakhir
                            </th>
                            <th className="px-3 py-2 font-semibold">Petugas</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {critical.map((posko) => (
                            <tr key={posko.id} className="align-top">
                                <td className="px-3 py-2">
                                    <Link
                                        href={poskoShow(posko.id)}
                                        className="font-medium text-primary underline-offset-2 hover:underline"
                                    >
                                        {posko.name}
                                    </Link>
                                    <p className="text-xs text-muted-foreground">
                                        Kec. {posko.kecamatan}
                                    </p>
                                    <div className="mt-1">
                                        <StatusBadge
                                            status={posko.status}
                                            size="sm"
                                        />
                                    </div>
                                </td>
                                <td className="min-w-48 px-3 py-2">
                                    {posko.status_reason ?? '-'}
                                </td>
                                <td
                                    className="px-3 py-2 whitespace-nowrap"
                                    title={formatDateTime(posko.last_report_at)}
                                >
                                    {formatRelative(posko.last_report_at)}
                                </td>
                                <td className="px-3 py-2">
                                    <PetugasContact petugas={posko.petugas} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

function PetugasContact({ petugas }: { petugas: CriticalPosko['petugas'] }) {
    if (!petugas) {
        return <span className="text-muted-foreground">-</span>;
    }

    return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {petugas.name}
            {petugas.phone && (
                <a
                    href={`tel:${petugas.phone}`}
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium text-primary hover:bg-accent"
                >
                    <Phone aria-hidden className="size-3.5" />
                    {petugas.phone}
                </a>
            )}
        </span>
    );
}
