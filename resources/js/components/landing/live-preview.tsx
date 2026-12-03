import { Link, router } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { ItemIcon } from '@/components/item-icon';
import { PoskoMap } from '@/components/map/posko-map';
import { StatusBadge } from '@/components/posko/status-badge';
import { formatNumber, formatQty } from '@/lib/format';
import { cn } from '@/lib/utils';
import { map } from '@/routes';
import { show as poskoShow } from '@/routes/poskos';
import type { MapPosko } from '@/types/domain';

export interface LandingStats {
    poskos: number;
    refugees: number;
    vulnerable: number;
    red: number;
    active_pledges: number;
    received_last_24h: number;
}

/** Jumlah posko paling mendesak yang ditampilkan di pratinjau. */
const URGENT_POSKOS = 4;

/**
 * Pratinjau aplikasi di bawah hero: bukan gambar, melainkan data asli
 * (ringkasan, peta, posko paling mendesak) dari cache kebutuhan.
 */
export function LivePreview({
    stats,
    poskos,
}: {
    stats: LandingStats;
    poskos: MapPosko[];
}) {
    const urgent = poskos.slice(0, URGENT_POSKOS);

    return (
        <section
            aria-labelledby="preview-title"
            className="overflow-hidden rounded-[1.75rem] border border-border/80 bg-card shadow-[0_40px_80px_-40px_rgb(16_54_74/0.45)]"
        >
            <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-6">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <AppLogoIcon className="size-5 fill-current" />
                </span>
                <div className="min-w-[11rem] flex-1">
                    <h2 id="preview-title" className="font-semibold">
                        Ringkasan wilayah hari ini
                    </h2>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span
                            aria-hidden
                            className="size-1.5 animate-pulse rounded-full bg-primary"
                        />
                        Data langsung dari laporan posko · data contoh
                    </p>
                </div>
                <Link
                    href={map()}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-accent"
                >
                    Buka peta lengkap
                    <ArrowRight aria-hidden className="size-4" />
                </Link>
            </header>

            <dl className="grid grid-cols-2 divide-border border-b sm:grid-cols-4 sm:divide-x">
                <Stat label="Posko aktif" value={stats.poskos} />
                <Stat label="Pengungsi" value={stats.refugees} />
                <Stat
                    label="Bayi, balita, ibu hamil & lansia"
                    value={stats.vulnerable}
                />
                <Stat
                    label="Posko kritis"
                    value={stats.red}
                    className="text-red-700 dark:text-red-400"
                />
            </dl>

            <div className="grid lg:grid-cols-[3fr_2fr]">
                <div className="relative isolate h-72 border-b sm:h-96 lg:h-auto lg:min-h-[26rem] lg:border-r lg:border-b-0">
                    <PoskoMap
                        poskos={poskos}
                        selectedId={null}
                        onSelect={(id) => router.visit(poskoShow(id))}
                        scrollWheelZoom={false}
                    />
                </div>

                <div className="flex min-w-0 flex-col">
                    <p className="px-4 pt-4 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase sm:px-6">
                        Paling mendesak
                    </p>
                    <ul className="flex flex-col divide-y">
                        {urgent.map((posko) => (
                            <li key={posko.id}>
                                <Link
                                    href={poskoShow(posko.id)}
                                    className="flex flex-col gap-1.5 px-4 py-3 transition-colors hover:bg-accent/60 sm:px-6"
                                >
                                    <span className="flex w-full min-w-0 items-start justify-between gap-3">
                                        <span className="min-w-0">
                                            <span className="block truncate font-medium">
                                                {posko.name}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {posko.kecamatan} ·{' '}
                                                {formatNumber(
                                                    posko.total_refugees,
                                                )}{' '}
                                                jiwa
                                            </span>
                                        </span>
                                        <StatusBadge
                                            status={posko.status}
                                            size="sm"
                                            className="shrink-0"
                                        />
                                    </span>
                                    {posko.top_shortages.length > 0 && (
                                        <span className="flex flex-wrap gap-1.5">
                                            {posko.top_shortages.map((s) => (
                                                <span
                                                    key={s.item_code}
                                                    className="inline-flex items-center gap-1 rounded-full bg-muted py-0.5 pr-2 pl-0.5 text-xs"
                                                >
                                                    <ItemIcon
                                                        code={s.item_code}
                                                        className="size-5 rounded-full bg-card p-0.5"
                                                    />
                                                    {s.item_name}{' '}
                                                    <span className="text-muted-foreground">
                                                        −
                                                        {formatQty(
                                                            s.shortage_qty,
                                                            s.unit,
                                                        )}
                                                    </span>
                                                </span>
                                            ))}
                                        </span>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}

function Stat({
    label,
    value,
    className,
}: {
    label: string;
    value: number;
    className?: string;
}) {
    return (
        <div className="flex flex-col gap-1 px-4 py-4 sm:px-6">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd
                className={cn(
                    'font-display text-4xl leading-none tabular-nums',
                    className,
                )}
            >
                {formatNumber(value)}
            </dd>
        </div>
    );
}
