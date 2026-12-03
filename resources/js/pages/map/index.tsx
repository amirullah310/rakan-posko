import { Head, Link, usePage } from '@inertiajs/react';
import { ChevronUp, Info, MapPinPlus } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { PoskoList } from '@/components/map/posko-list';
import { PoskoMap } from '@/components/map/posko-map';
import { StatusLegend } from '@/components/map/status-legend';
import { usePolling } from '@/hooks/use-polling';
import { formatClock, formatNumber } from '@/lib/format';
import { POSKO_STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';
import { about } from '@/routes';
import { create as poskoCreate } from '@/routes/poskos';
import type {
    MapPosko,
    MapResponse,
    MapSummary,
    PoskoStatus,
} from '@/types/domain';
import saringPeta from '../../../images/gotong-royong/ikon/transportasi/rambu-arah.svg';

/** PRD F3.2 AC1: polling tiap 10 detik. */
const POLL_INTERVAL_MS = 10_000;
const MAP_URL = '/api/v1/map/poskos';

type SheetState = 'peek' | 'half' | 'full';

const SHEET_HEIGHT: Record<SheetState, string> = {
    peek: 'h-[76px]',
    half: 'h-[45svh]',
    full: 'h-[calc(100svh-12rem)]',
};

/** Pilihan saring status di peta (posko belum terverifikasi tidak tampil di peta). */
const STATUS_FILTERS: PoskoStatus[] = [
    'merah',
    'kuning',
    'hijau',
    'tidak_melapor',
];

interface MapFilters {
    status: PoskoStatus | null;
    kabupaten: string | null;
}

/** Saring di browser: data peta sudah lengkap, jadi tidak perlu meminta server lagi. */
function applyFilters(poskos: MapPosko[], filters: MapFilters): MapPosko[] {
    return poskos.filter(
        (posko) =>
            (filters.status === null || posko.status === filters.status) &&
            (filters.kabupaten === null ||
                posko.kabupaten === filters.kabupaten),
    );
}

export default function MapPage() {
    const { data, failed, lastUpdatedAt } = usePolling<MapResponse>(
        MAP_URL,
        POLL_INTERVAL_MS,
    );
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [sheet, setSheet] = useState<SheetState>('peek');
    const [filters, setFilters] = useState<MapFilters>({
        status: null,
        kabupaten: null,
    });

    const allPoskos = useMemo(() => data?.data ?? [], [data]);
    const poskos = useMemo(
        () => applyFilters(allPoskos, filters),
        [allPoskos, filters],
    );
    const kabupatens = useMemo(
        () =>
            [...new Set(allPoskos.map((p) => p.kabupaten))].sort((a, b) =>
                a.localeCompare(b, 'id'),
            ),
        [allPoskos],
    );
    const filtered = filters.status !== null || filters.kabupaten !== null;

    return (
        <>
            <Head title="Peta Kebutuhan Posko" />

            <div className="relative flex h-[calc(100svh-4rem)] flex-col gap-2 px-2 pt-2 pb-0 sm:h-[calc(100svh-4.25rem)] sm:px-4 sm:pt-3 lg:pb-3">
                <SummaryBar
                    summary={data?.summary ?? null}
                    failed={failed}
                    lastUpdatedAt={lastUpdatedAt}
                />
                <FilterBar
                    filters={filters}
                    kabupatens={kabupatens}
                    onChange={(next) => {
                        setFilters(next);
                        setSelectedId(null);
                    }}
                    shown={poskos.length}
                    total={allPoskos.length}
                />

                <div className="relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 overflow-hidden rounded-t-2xl border border-border/80 bg-card shadow-sm lg:rounded-2xl">
                    {/* Peta: penuh di mobile, 2/3 kiri di desktop */}
                    <div className="relative isolate min-h-0 flex-1 pb-[76px] lg:basis-2/3 lg:pb-0">
                        <PoskoMap
                            poskos={poskos}
                            selectedId={selectedId}
                            onSelect={setSelectedId}
                        />
                        <StatusLegend className="absolute top-3 right-3 z-[500] max-w-[60%]" />
                    </div>

                    {/* Panel samping desktop (1/3 kanan) */}
                    <aside className="hidden min-h-0 basis-1/3 flex-col border-l lg:flex">
                        <ListHeader count={poskos.length} filtered={filtered} />
                        <div className="min-h-0 flex-1 overflow-y-auto">
                            <ListBody
                                loading={data === null}
                                poskos={poskos}
                                selectedId={selectedId}
                            />
                        </div>
                    </aside>

                    {/* Bottom sheet mobile */}
                    <BottomSheet
                        state={sheet}
                        onChange={setSheet}
                        count={poskos.length}
                    >
                        <ListBody
                            loading={data === null}
                            poskos={poskos}
                            selectedId={selectedId}
                        />
                    </BottomSheet>
                </div>
            </div>
        </>
    );
}

function FilterBar({
    filters,
    kabupatens,
    onChange,
    shown,
    total,
}: {
    filters: MapFilters;
    kabupatens: string[];
    onChange: (filters: MapFilters) => void;
    shown: number;
    total: number;
}) {
    const chip = (active: boolean): string =>
        cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
            active
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-card hover:bg-accent',
        );

    return (
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2">
            <div
                role="group"
                aria-label="Saring status posko"
                className="-mx-2 flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-2"
            >
                <img
                    src={saringPeta}
                    alt=""
                    aria-hidden
                    width={20}
                    height={20}
                    className="size-5 shrink-0"
                />
                <button
                    type="button"
                    aria-pressed={filters.status === null}
                    onClick={() => onChange({ ...filters, status: null })}
                    className={chip(filters.status === null)}
                >
                    Semua status
                </button>
                {STATUS_FILTERS.map((status) => {
                    const meta = POSKO_STATUS[status];
                    const active = filters.status === status;

                    return (
                        <button
                            key={status}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                                onChange({
                                    ...filters,
                                    status: active ? null : status,
                                })
                            }
                            className={chip(active)}
                        >
                            <span
                                aria-hidden
                                className="size-2 rounded-full"
                                style={{ backgroundColor: meta.color }}
                            />
                            {meta.label}
                        </button>
                    );
                })}
            </div>
            <label className="sr-only" htmlFor="map-kabupaten">
                Kabupaten/kota
            </label>
            <select
                id="map-kabupaten"
                value={filters.kabupaten ?? ''}
                onChange={(e) =>
                    onChange({
                        ...filters,
                        kabupaten:
                            e.target.value === '' ? null : e.target.value,
                    })
                }
                className="h-8 max-w-36 shrink-0 rounded-full border border-border bg-card px-3 text-xs font-medium sm:max-w-none"
            >
                <option value="">Semua wilayah</option>
                {kabupatens.map((k) => (
                    <option key={k} value={k}>
                        {k}
                    </option>
                ))}
            </select>
            <p
                className="hidden shrink-0 text-xs text-muted-foreground md:block"
                aria-live="polite"
            >
                {shown} dari {total} posko
            </p>
        </div>
    );
}

function SummaryBar({
    summary,
    failed,
    lastUpdatedAt,
}: {
    summary: MapSummary | null;
    failed: boolean;
    lastUpdatedAt: Date | null;
}) {
    const value = (n: number | undefined): string =>
        n === undefined ? '…' : formatNumber(n);

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-x-6 gap-y-1">
            <dl className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:gap-8">
                <SummaryItem label="Posko" value={value(summary?.poskos)} />
                <SummaryItem
                    label="Pengungsi"
                    value={value(summary?.refugees)}
                />
                <SummaryItem
                    label="Posko kritis"
                    value={value(summary?.red)}
                    className="text-red-700 dark:text-red-400"
                />
            </dl>
            <p
                className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                aria-live="polite"
            >
                <span
                    aria-hidden
                    className={cn(
                        'size-1.5 rounded-full',
                        failed
                            ? 'bg-status-kuning'
                            : 'animate-pulse bg-primary',
                    )}
                />
                {failed
                    ? 'Gagal memperbarui, mencoba lagi…'
                    : lastUpdatedAt
                      ? `Langsung · diperbarui tiap 10 detik · ${formatClock(lastUpdatedAt)}`
                      : 'Memuat data…'}
            </p>
        </div>
    );
}

function SummaryItem({
    label,
    value,
    className,
}: {
    label: string;
    value: string;
    className?: string;
}) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd
                className={cn(
                    'font-display text-3xl leading-none tabular-nums',
                    className,
                )}
            >
                {value}
            </dd>
        </div>
    );
}

function ListHeader({ count, filtered }: { count: number; filtered: boolean }) {
    return (
        <div className="border-b px-4 py-3">
            <h2 className="font-display text-2xl">
                Daftar posko{' '}
                <span className="text-muted-foreground">({count})</span>
            </h2>
            <p className="text-xs text-muted-foreground">
                {filtered ? 'Hasil saringan · ' : ''}Paling mendesak di atas
            </p>
        </div>
    );
}

function ListBody({
    loading,
    ...props
}: { loading: boolean } & Parameters<typeof PoskoList>[0]) {
    if (loading) {
        return (
            <p className="p-4 text-sm text-muted-foreground">Memuat posko…</p>
        );
    }

    return (
        <>
            <PoskoList {...props} />
            <ListFooter />
        </>
    );
}

/**
 * Di bawah daftar: ajakan mendaftarkan posko (PRD §5 F0) + tautan Tentang
 * (di HP, menu header tidak memuat "Tentang"). Tamu tetap melihat ajakan:
 * setelah login mereka langsung kembali ke form.
 */
function ListFooter() {
    const { auth } = usePage().props;
    const canRegister = !auth.user || auth.can.registerPosko;
    const linkClass =
        'inline-flex items-center gap-1.5 font-medium text-primary underline-offset-2 hover:underline';

    return (
        <div className="flex flex-col gap-3 border-t p-4 text-sm">
            {canRegister && (
                <div>
                    <p className="text-muted-foreground">
                        Posko Anda belum ada di peta?
                    </p>
                    <Link
                        href={poskoCreate()}
                        className={cn('mt-1', linkClass)}
                    >
                        <MapPinPlus aria-hidden className="size-4" />
                        Daftarkan posko
                    </Link>
                </div>
            )}
            <Link href={about()} className={linkClass}>
                <Info aria-hidden className="size-4" />
                Tentang Rakan Posko · data contoh
            </Link>
        </div>
    );
}

const NEXT_UP: Record<SheetState, SheetState> = {
    peek: 'half',
    half: 'full',
    full: 'full',
};
const NEXT_DOWN: Record<SheetState, SheetState> = {
    peek: 'peek',
    half: 'peek',
    full: 'half',
};

/** Bottom sheet yang bisa ditarik/ketuk: peek → setengah → penuh. */
function BottomSheet({
    state,
    onChange,
    count,
    children,
}: {
    state: SheetState;
    onChange: (state: SheetState) => void;
    count: number;
    children: ReactNode;
}) {
    const startY = useRef<number | null>(null);

    const onPointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
        startY.current = event.clientY;
    };

    const onPointerUp = (event: PointerEvent<HTMLButtonElement>): void => {
        if (startY.current === null) {
            return;
        }

        const delta = event.clientY - startY.current;
        startY.current = null;

        if (delta < -30) {
            onChange(NEXT_UP[state]);
        } else if (delta > 30) {
            onChange(NEXT_DOWN[state]);
        } else {
            // ketukan biasa: buka, atau tutup jika sudah penuh
            onChange(state === 'full' ? 'peek' : NEXT_UP[state]);
        }
    };

    return (
        <section
            aria-label="Daftar posko"
            className={cn(
                'absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-2xl border-t bg-card shadow-[0_-4px_16px_rgba(0,0,0,0.15)] transition-[height] duration-200 lg:hidden',
                SHEET_HEIGHT[state],
            )}
        >
            <button
                type="button"
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                aria-expanded={state !== 'peek'}
                className="flex w-full touch-none flex-col items-center gap-1 px-4 pt-2 pb-3"
            >
                <span
                    aria-hidden
                    className="h-1.5 w-10 rounded-full bg-gray-300"
                />
                <span className="flex w-full items-center justify-between">
                    <span className="font-semibold">
                        Daftar posko ({count})
                    </span>
                    <ChevronUp
                        aria-hidden
                        className={cn(
                            'size-5 transition-transform',
                            state === 'full' && 'rotate-180',
                        )}
                    />
                </span>
                <span className="w-full text-left text-xs text-muted-foreground">
                    Paling mendesak di atas · tarik ke atas untuk melihat
                </span>
            </button>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </section>
    );
}
