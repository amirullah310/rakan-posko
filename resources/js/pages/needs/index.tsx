import { Head, Link, router } from '@inertiajs/react';
import inventarisLogistik from '../../../images/gotong-royong/vinyet/pilih-posko.webp';
import bagiSelimut from '../../../images/gotong-royong/adegan/bagi-selimut.webp';
import serahTerima from '../../../images/gotong-royong/vinyet/stok-bertambah.webp';
import { ItemIcon } from '@/components/item-icon';
import { X } from 'lucide-react';
import { PageBanner } from '@/components/page-banner';
import { ClaimDialog } from '@/components/pledge/claim-dialog';
import { StatusBadge } from '@/components/posko/status-badge';
import { formatQty } from '@/lib/format';
import { index as needsIndex } from '@/routes/needs';
import { show as poskoShow } from '@/routes/poskos';
import type { ItemPriority, NeedRow } from '@/types/domain';

interface Filters {
    kabupaten: string | null;
    item: number | null;
    posko: number | null;
}

interface Props {
    needs: NeedRow[];
    filters: Filters;
    options: {
        kabupatens: string[];
        items: { id: number; name: string; unit: string }[];
    };
    canClaim: boolean;
}

const PRIORITY_LABEL: Record<ItemPriority, string> = {
    tinggi: 'Prioritas tinggi',
    sedang: 'Prioritas sedang',
    rendah: 'Prioritas rendah',
};

const SELECT_CLASS =
    'h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs';

export default function NeedsIndex({
    needs,
    filters,
    options,
    canClaim,
}: Props) {
    const applyFilters = (next: Partial<Filters>): void => {
        const merged = { ...filters, ...next };
        router.get(
            needsIndex().url,
            Object.fromEntries(
                Object.entries(merged).filter(
                    ([, value]) => value !== null && value !== '',
                ),
            ),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const poskoFilterName =
        filters.posko !== null
            ? needs.find((n) => n.posko.id === filters.posko)?.posko.name
            : null;

    return (
        <>
            <Head title="Kebutuhan Posko" />

            <PageBanner
                image={bagiSelimut}
                alt="Relawan dan warga memilah selimut di balai gampong"
                position="center 45%"
                underHeader
                className="max-w-5xl"
            >
                <header className="flex items-center gap-4">
                    <div>
                        <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                            Kebutuhan posko
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Barang yang masih kurang untuk 3 hari ke depan.
                            Posko kritis dan barang prioritas tinggi di atas.
                        </p>
                    </div>
                    <img
                        src={inventarisLogistik}
                        alt=""
                        aria-hidden
                        width={720}
                        height={369}
                        className="ml-auto hidden h-28 w-auto shrink-0 sm:block"
                    />
                </header>
            </PageBanner>

            <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6">
                <div className="grid gap-2 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm font-medium">
                        Kabupaten/kota
                        <select
                            className={SELECT_CLASS}
                            value={filters.kabupaten ?? ''}
                            onChange={(e) =>
                                applyFilters({
                                    kabupaten: e.target.value || null,
                                })
                            }
                        >
                            <option value="">Semua wilayah</option>
                            {options.kabupatens.map((k) => (
                                <option key={k} value={k}>
                                    {k}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                        Barang
                        <select
                            className={SELECT_CLASS}
                            value={filters.item ?? ''}
                            onChange={(e) =>
                                applyFilters({
                                    item: e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                })
                            }
                        >
                            <option value="">Semua barang</option>
                            {options.items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                {filters.posko !== null && (
                    <button
                        type="button"
                        onClick={() => applyFilters({ posko: null })}
                        className="inline-flex w-fit items-center gap-1 rounded-full border bg-accent px-3 py-1 text-sm"
                    >
                        Hanya {poskoFilterName ?? 'posko terpilih'}
                        <X aria-hidden className="size-4" />
                        <span className="sr-only">hapus filter posko</span>
                    </button>
                )}

                <p className="text-sm text-muted-foreground" aria-live="polite">
                    {needs.length} kebutuhan ditemukan
                </p>

                {needs.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center text-muted-foreground">
                        <img
                            src={serahTerima}
                            alt=""
                            aria-hidden
                            width={720}
                            height={480}
                            className="w-full max-w-60"
                        />
                        <p>Tidak ada kebutuhan yang kurang untuk filter ini.</p>
                    </div>
                ) : (
                    <ul className="grid gap-3 md:grid-cols-2">
                        {needs.map((need) => (
                            <NeedCard
                                key={need.id}
                                need={need}
                                canClaim={canClaim}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

function NeedCard({ need, canClaim }: { need: NeedRow; canClaim: boolean }) {
    return (
        <li className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                    <ItemIcon code={need.item.code} className="size-11" />
                    <div>
                        <p className="text-lg font-semibold">
                            {need.item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {PRIORITY_LABEL[need.item.priority]}
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-xs text-muted-foreground">Kurang</p>
                    <p className="text-xl font-bold text-red-800 dark:text-red-400">
                        {formatQty(need.shortage_qty, need.item.unit)}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                    <Link
                        href={poskoShow(need.posko.id)}
                        className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                        {need.posko.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                        {need.posko.kecamatan}, {need.posko.kabupaten}
                    </p>
                </div>
                <StatusBadge status={need.posko.status} size="sm" />
            </div>

            {need.in_transit_qty > 0 && (
                <p className="text-xs text-muted-foreground">
                    Sudah dijanjikan relawan lain:{' '}
                    {formatQty(need.in_transit_qty, need.item.unit)}
                </p>
            )}

            <ClaimDialog
                target={need}
                canClaim={canClaim}
                className="w-full sm:w-auto sm:self-end"
            />
        </li>
    );
}
