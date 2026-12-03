import { Head, Link, usePage } from '@inertiajs/react';
import koordinasiPeta from '../../../images/ilustrasi/koordinasi-peta.webp';
import { ChevronUp, Info, MapPinPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { PoskoList } from '@/components/map/posko-list';
import { PoskoMap } from '@/components/map/posko-map';
import { StatusLegend } from '@/components/map/status-legend';
import { usePolling } from '@/hooks/use-polling';
import { formatClock, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { about } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate } from '@/routes/poskos';
import type { MapResponse, MapSummary } from '@/types/domain';

/** PRD F3.2 AC1: polling tiap 10 detik. */
const POLL_INTERVAL_MS = 10_000;
const MAP_URL = '/api/v1/map/poskos';

type SheetState = 'peek' | 'half' | 'full';

const SHEET_HEIGHT: Record<SheetState, string> = {
    peek: 'h-[76px]',
    half: 'h-[45svh]',
    full: 'h-[calc(100svh-7rem)]',
};

export default function MapPage() {
    const { data, failed, lastUpdatedAt } = usePolling<MapResponse>(
        MAP_URL,
        POLL_INTERVAL_MS,
    );
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [sheet, setSheet] = useState<SheetState>('peek');

    const poskos = data?.data ?? [];

    return (
        <>
            <Head title="Peta Kebutuhan Posko" />

            <div className="relative flex h-[calc(100svh-3.5rem)] flex-col">
                <MapIntro />
                <SummaryBar
                    summary={data?.summary ?? null}
                    failed={failed}
                    lastUpdatedAt={lastUpdatedAt}
                />

                <div className="relative flex min-h-0 flex-1">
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
                        <ListHeader count={poskos.length} />
                        <div className="min-h-0 flex-1 overflow-y-auto">
                            <ListBody
                                loading={data === null}
                                poskos={poskos}
                                selectedId={selectedId}
                            />
                        </div>
                    </aside>
                </div>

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
        </>
    );
}

const INTRO_DISMISSED_KEY = 'rakan-posko:intro-ditutup';

/**
 * Pengantar satu baris untuk pengunjung yang belum masuk: apa peta ini dan
 * apa yang bisa dilakukan. Bisa ditutup; pilihan disimpan di browser.
 */
function MapIntro() {
    const { auth } = usePage().props;
    const [visible, setVisible] = useState(false);

    // baca localStorage setelah render pertama (tidak tersedia saat SSR/hidrasi)
    useEffect(() => {
        setVisible(localStorage.getItem(INTRO_DISMISSED_KEY) === null);
    }, []);

    if (auth.user || !visible) {
        return null;
    }

    const dismiss = (): void => {
        localStorage.setItem(INTRO_DISMISSED_KEY, '1');
        setVisible(false);
    };

    return (
        <section
            aria-label="Pengantar"
            className="relative border-b bg-primary px-4 py-3 pr-12 text-primary-foreground"
        >
            <div className="mx-auto flex max-w-7xl flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                    <img
                        src={koordinasiPeta}
                        alt=""
                        aria-hidden
                        width={96}
                        height={64}
                        className="hidden h-14 w-21 shrink-0 rounded-md bg-primary-foreground/90 object-cover sm:block"
                    />
                    <p className="text-sm leading-snug">
                        <strong>Peta kebutuhan posko pengungsian.</strong>{' '}
                        <span className="opacity-90">
                            Warna menunjukkan posko yang paling kekurangan.
                            Pilih posko, lalu bantu penuhi barang yang kurang.
                        </span>
                    </p>
                </div>
                <div className="flex shrink-0 gap-2 text-sm font-medium">
                    <Link
                        href={needsIndex()}
                        className="rounded-md bg-primary-foreground px-3 py-1.5 text-primary hover:bg-primary-foreground/90"
                    >
                        Lihat yang dibutuhkan
                    </Link>
                    <Link
                        href={about()}
                        className="rounded-md border border-primary-foreground/40 px-3 py-1.5 hover:bg-primary-foreground/10"
                    >
                        Cara kerja
                    </Link>
                </div>
            </div>
            <button
                type="button"
                onClick={dismiss}
                aria-label="Tutup pengantar"
                className="absolute top-2 right-2 rounded-md p-1.5 hover:bg-primary-foreground/10"
            >
                <X aria-hidden className="size-4" />
            </button>
        </section>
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
        <div className="border-b bg-background px-4 py-2">
            <dl className="mx-auto grid max-w-7xl grid-cols-3 gap-2 text-center lg:text-left">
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
                className="mx-auto mt-1 max-w-7xl text-center text-[11px] text-muted-foreground lg:text-left"
                aria-live="polite"
            >
                {failed
                    ? 'Gagal memperbarui, mencoba lagi…'
                    : lastUpdatedAt
                      ? `Diperbarui otomatis tiap 10 detik · terakhir ${formatClock(lastUpdatedAt)}`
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
            <dd className={cn('text-xl leading-tight font-bold', className)}>
                {value}
            </dd>
        </div>
    );
}

function ListHeader({ count }: { count: number }) {
    return (
        <div className="border-b px-4 py-3">
            <h2 className="font-semibold">Daftar posko ({count})</h2>
            <p className="text-xs text-muted-foreground">
                Paling mendesak di atas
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
                'absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-2xl border-t bg-background shadow-[0_-4px_16px_rgba(0,0,0,0.15)] transition-[height] duration-200 lg:hidden',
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
