import { Head, Link, usePoll } from '@inertiajs/react';
import riwayatIcon from '../../../images/gotong-royong/ikon/koordinasi/catat-waktu.svg';
import pasangTenda from '../../../images/gotong-royong/adegan/pasang-tenda.webp';
import { PageBanner } from '@/components/page-banner';
import type { ReactNode } from 'react';
import { ArrowLeft, CheckCircle2, MapPin, Phone, Users } from 'lucide-react';
import { ClaimDialog } from '@/components/pledge/claim-dialog';
import { StatusBadge } from '@/components/posko/status-badge';
import {
    formatDateTime,
    formatDays,
    formatNumber,
    formatQty,
    formatRelative,
} from '@/lib/format';
import { ItemIcon } from '@/components/item-icon';
import { SharePosko } from '@/components/posko/share-posko';
import { DISABILITY_ICON, REFUGEE_FIELDS } from '@/lib/refugees';
import { cn } from '@/lib/utils';
import { map } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import type {
    ItemPriority,
    PoskoDetail,
    PoskoNeed,
    PoskoReport,
} from '@/types/domain';

const PRIORITY_LABEL: Record<ItemPriority, string> = {
    tinggi: 'Prioritas tinggi',
    sedang: 'Prioritas sedang',
    rendah: 'Prioritas rendah',
};

export default function PoskoShow({
    posko,
    canClaim,
    history,
}: {
    posko: PoskoDetail;
    canClaim: boolean;
    /** Hanya untuk koordinator (PRD F5.3). */
    history: PoskoHistory | null;
}) {
    // Halaman ini juga dibuka saat demo: ikut berubah tanpa reload (sama seperti peta).
    usePoll(10_000, { only: ['posko'] });

    const report = posko.latest_report;
    const shortages = posko.needs.filter((n) => n.shortage_qty > 0).length;

    return (
        <>
            <Head title={posko.name} />

            <PageBanner
                image={pasangTenda}
                alt="Warga mendirikan tenda posko bersama"
                position="center 35%"
                underHeader
                className="max-w-5xl [&>div]:flex [&>div]:flex-col [&>div]:gap-5"
            >
                <Link
                    href={map()}
                    className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft aria-hidden className="size-4" />
                    Kembali ke peta
                </Link>

                {!posko.verified && (
                    <p className="rounded-md border border-dashed border-status-abu bg-gray-50 px-4 py-3 text-sm text-gray-800">
                        Posko ini belum diverifikasi koordinator dan belum
                        tampil di peta publik.
                    </p>
                )}

                {/* Identitas & status */}
                <header className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                            {posko.name}
                        </h1>
                        <StatusBadge status={posko.status} />
                    </div>
                    <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                        <MapPin
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0"
                        />
                        <span>
                            {posko.gampong}, Kec. {posko.kecamatan},{' '}
                            {posko.kabupaten}
                            {posko.address_note && (
                                <>
                                    <br />
                                    {posko.address_note}
                                </>
                            )}
                        </span>
                    </p>
                    {posko.status_reason && (
                        <p className="text-base font-medium">
                            {posko.status_reason}
                        </p>
                    )}
                    <p
                        className="text-sm text-muted-foreground"
                        title={formatDateTime(posko.last_report_at)}
                    >
                        Laporan terakhir:{' '}
                        <span className="font-medium text-foreground">
                            {formatRelative(posko.last_report_at)}
                        </span>
                    </p>
                    {posko.verified && <SharePosko posko={posko} />}
                    {posko.petugas && (
                        <p className="text-sm">
                            Petugas: {posko.petugas.name}
                            {posko.petugas.phone && (
                                <a
                                    href={`tel:${posko.petugas.phone}`}
                                    className="ml-2 inline-flex items-center gap-1 font-medium text-primary underline"
                                >
                                    <Phone aria-hidden className="size-3.5" />
                                    {posko.petugas.phone}
                                </a>
                            )}
                        </p>
                    )}
                </header>
            </PageBanner>

            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:py-8">
                {/* Komposisi pengungsi */}
                <section
                    aria-labelledby="refugees"
                    className="flex flex-col gap-3"
                >
                    <h2
                        id="refugees"
                        className="flex items-center gap-2 font-display text-3xl"
                    >
                        <Users aria-hidden className="size-5" />
                        Pengungsi: {formatNumber(posko.total_refugees)} jiwa
                    </h2>
                    {report ? (
                        <dl className="grid grid-cols-3 gap-2 sm:grid-cols-7">
                            {REFUGEE_FIELDS.map((field) => (
                                <RefugeeCell
                                    key={field.key}
                                    label={field.label}
                                    icon={field.icon}
                                    value={report[field.key]}
                                />
                            ))}
                            <RefugeeCell
                                label="Disabilitas*"
                                icon={DISABILITY_ICON}
                                value={report.disabilitas}
                            />
                        </dl>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Belum ada laporan pengungsi.
                        </p>
                    )}
                    {report && (
                        <p className="text-xs text-muted-foreground">
                            *Disabilitas sudah termasuk dalam kategori usia.
                        </p>
                    )}
                </section>

                {/* Tabel kebutuhan */}
                <section
                    aria-labelledby="needs"
                    className="flex flex-col gap-3"
                >
                    <div>
                        <h2 id="needs" className="font-display text-3xl">
                            Kebutuhan 3 hari
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {shortages > 0
                                ? `${shortages} barang masih kurang.`
                                : 'Semua kebutuhan tercukupi.'}{' '}
                            Dihitung ulang{' '}
                            {formatRelative(posko.needs_updated_at)}.
                        </p>
                    </div>

                    {/* Mobile: kartu */}
                    <ul className="flex flex-col gap-2 sm:hidden">
                        {posko.needs.map((need) => (
                            <NeedCard
                                key={need.item_id}
                                need={need}
                                action={
                                    <HelpButton
                                        posko={posko}
                                        need={need}
                                        canClaim={canClaim}
                                    />
                                }
                            />
                        ))}
                    </ul>

                    {/* Desktop: tabel */}
                    <div className="hidden overflow-x-auto rounded-md border sm:block">
                        <table className="w-full text-sm">
                            <thead className="bg-muted text-left">
                                <tr>
                                    <th className="px-3 py-2 font-semibold">
                                        Barang
                                    </th>
                                    <th className="px-3 py-2 text-right font-semibold">
                                        Butuh 3 hari
                                    </th>
                                    <th className="px-3 py-2 text-right font-semibold">
                                        Tersedia
                                    </th>
                                    <th className="px-3 py-2 text-right font-semibold">
                                        Sedang dikirim
                                    </th>
                                    <th className="px-3 py-2 text-right font-semibold">
                                        Kurang
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {posko.needs.map((need) => (
                                    <tr
                                        key={need.item_id}
                                        className={cn(
                                            need.shortage_qty > 0 &&
                                                'bg-red-50/60 dark:bg-red-950/30',
                                        )}
                                    >
                                        <td className="px-3 py-2">
                                            <div className="flex items-center gap-2.5">
                                                <ItemIcon
                                                    code={need.item_code}
                                                />
                                                <div>
                                                    <p className="font-medium">
                                                        {need.item_name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {
                                                            PRIORITY_LABEL[
                                                                need.priority
                                                            ]
                                                        }
                                                        {need.coverage_days !==
                                                            null &&
                                                            ` · cukup ${formatDays(need.coverage_days)}`}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {formatQty(
                                                need.required_qty,
                                                need.unit,
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {formatQty(
                                                need.available_qty,
                                                need.unit,
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {formatQty(
                                                need.in_transit_qty,
                                                need.unit,
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <div className="flex flex-col items-end gap-1">
                                                <Shortage need={need} />
                                                <HelpButton
                                                    posko={posko}
                                                    need={need}
                                                    canClaim={canClaim}
                                                    size="sm"
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {history && <HistorySection history={history} />}
            </div>

            {/* Mobile: tombol "Bantu Penuhi" lengket di bawah (PRD §15.3) */}
            {posko.verified && shortages > 0 && (
                <div className="sticky bottom-0 z-10 border-t bg-background/95 p-3 backdrop-blur sm:hidden">
                    <Link
                        href={needsIndex({ query: { posko: posko.id } })}
                        className="flex h-12 w-full items-center justify-center rounded-md bg-primary text-base font-semibold text-primary-foreground"
                    >
                        Bantu Penuhi ({shortages} barang kurang)
                    </Link>
                </div>
            )}
        </>
    );
}

function RefugeeCell({
    label,
    icon,
    value,
}: {
    label: string;
    icon: string;
    value: number;
}) {
    return (
        <div className="flex flex-col items-center rounded-md border px-2 py-2 text-center">
            <img
                src={icon}
                alt=""
                aria-hidden
                width={32}
                height={32}
                className="mb-1 size-8"
            />
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-bold">{formatNumber(value)}</dd>
        </div>
    );
}

function Shortage({ need }: { need: PoskoNeed }) {
    if (need.shortage_qty <= 0) {
        return (
            <span className="inline-flex items-center gap-1 font-medium text-green-800 dark:text-green-400">
                <CheckCircle2 aria-hidden className="size-4" />
                Cukup
            </span>
        );
    }

    return (
        <span className="font-bold text-red-800 dark:text-red-400">
            {formatQty(need.shortage_qty, need.unit)}
        </span>
    );
}

/** Tombol "Bantu" per barang yang masih kurang (form klaim, PRD F3.3). */
function HelpButton({
    posko,
    need,
    canClaim,
    size,
}: {
    posko: PoskoDetail;
    need: PoskoNeed;
    canClaim: boolean;
    size?: 'sm';
}) {
    if (need.shortage_qty <= 0 || !posko.verified) {
        return null;
    }

    return (
        <ClaimDialog
            label="Bantu"
            canClaim={canClaim}
            className={size === 'sm' ? 'h-8 px-3 text-xs' : 'mt-2 w-full'}
            target={{
                posko: { id: posko.id, name: posko.name },
                item: {
                    id: need.item_id,
                    code: need.item_code,
                    name: need.item_name,
                    unit: need.unit,
                },
                shortage_qty: need.shortage_qty,
            }}
        />
    );
}

function NeedCard({ need, action }: { need: PoskoNeed; action: ReactNode }) {
    return (
        <li
            className={cn(
                'rounded-md border px-3 py-2',
                need.shortage_qty > 0 &&
                    'border-status-merah/40 bg-red-50/60 dark:bg-red-950/30',
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                    <ItemIcon code={need.item_code} />
                    <div>
                        <p className="font-medium">{need.item_name}</p>
                        <p className="text-xs text-muted-foreground">
                            {PRIORITY_LABEL[need.priority]}
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-xs text-muted-foreground">Kurang</p>
                    <Shortage need={need} />
                </div>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-1 text-xs">
                <div>
                    <dt className="text-muted-foreground">Butuh 3 hari</dt>
                    <dd>{formatQty(need.required_qty, need.unit)}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Tersedia</dt>
                    <dd>{formatQty(need.available_qty, need.unit)}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Sedang dikirim</dt>
                    <dd>{formatQty(need.in_transit_qty, need.unit)}</dd>
                </div>
            </dl>
            {action}
        </li>
    );
}

interface StockRow {
    uuid: string;
    type: 'masuk' | 'keluar' | 'koreksi';
    qty: number;
    item_code: string;
    item_name: string;
    unit: string;
    note: string | null;
    from_pledge: boolean;
    recorded_at: string;
}

interface PoskoHistory {
    reports: PoskoReport[];
    stock: StockRow[];
}

const STOCK_TYPE_LABEL: Record<StockRow['type'], string> = {
    masuk: 'Masuk',
    keluar: 'Keluar',
    koreksi: 'Koreksi',
};

/** Riwayat laporan (10) & stok (20) untuk koordinator (PRD F5.3). */
function HistorySection({ history }: { history: PoskoHistory }) {
    return (
        <section aria-labelledby="history" className="flex flex-col gap-4">
            <h2
                id="history"
                className="flex items-center gap-2 font-display text-3xl"
            >
                <img
                    src={riwayatIcon}
                    alt=""
                    aria-hidden
                    width={28}
                    height={28}
                    className="size-7"
                />
                Riwayat (khusus koordinator)
            </h2>

            <div className="grid gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                    <h3 className="font-semibold">
                        Laporan pengungsi ({history.reports.length} terakhir)
                    </h3>
                    {history.reports.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Belum ada laporan.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-md border text-sm">
                            {history.reports.map((report) => (
                                <li key={report.uuid} className="px-3 py-2">
                                    <p className="font-medium">
                                        {formatNumber(report.total)} jiwa
                                        <span className="font-normal text-muted-foreground">
                                            {' '}
                                            ·{' '}
                                            {formatDateTime(report.recorded_at)}
                                        </span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {REFUGEE_FIELDS.map(
                                            (f) =>
                                                `${f.label} ${formatNumber(report[f.key])}`,
                                        ).join(' · ')}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="flex flex-col gap-2">
                    <h3 className="font-semibold">
                        Pergerakan stok ({history.stock.length} terakhir)
                    </h3>
                    {history.stock.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Belum ada pergerakan stok.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-md border text-sm">
                            {history.stock.map((row) => (
                                <li
                                    key={row.uuid}
                                    className="flex items-start justify-between gap-2 px-3 py-2"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <ItemIcon
                                            code={row.item_code}
                                            className="size-8"
                                        />
                                        <div>
                                            <p className="font-medium">
                                                {row.item_name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    row.recorded_at,
                                                )}
                                                {row.from_pledge &&
                                                    ' · dari klaim relawan'}
                                                {row.note && ` · ${row.note}`}
                                            </p>
                                        </div>
                                    </div>
                                    <p className="text-right whitespace-nowrap">
                                        <span className="text-xs text-muted-foreground">
                                            {STOCK_TYPE_LABEL[row.type]}
                                        </span>
                                        <br />
                                        <span className="font-semibold">
                                            {row.type === 'keluar' ||
                                            row.qty < 0
                                                ? '−'
                                                : '+'}
                                            {formatQty(
                                                Math.abs(row.qty),
                                                row.unit,
                                            )}
                                        </span>
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </section>
    );
}
