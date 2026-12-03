import { Head, Link, router } from '@inertiajs/react';
import pengirimanRelawan from '../../../images/gotong-royong/vinyet/laporan-siap.webp';
import angkutGerobak from '../../../images/gotong-royong/adegan/angkut-gerobak.webp';
import { PageBanner } from '@/components/page-banner';
import { ItemIcon } from '@/components/item-icon';
import { useState } from 'react';
import { PledgeStepper } from '@/components/pledge/pledge-stepper';
import { PledgeStatusBadge } from '@/components/posko/status-badge';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatQty } from '@/lib/format';
import { map } from '@/routes';
import { status as pledgeStatus } from '@/routes/pledges';
import { show as poskoShow } from '@/routes/poskos';
import type { Pledge, PledgeStatus } from '@/types/domain';

const CANCEL_REASON: Record<string, string> = {
    relawan: 'dibatalkan oleh Anda',
    koordinator: 'dibatalkan koordinator',
    kedaluwarsa: 'otomatis batal: 48 jam tanpa pengiriman',
};

export default function PledgesIndex({ pledges }: { pledges: Pledge[] }) {
    const active = pledges.filter(
        (p) => p.status === 'diklaim' || p.status === 'dikirim',
    ).length;

    return (
        <>
            <Head title="Klaim saya" />

            <PageBanner
                image={angkutGerobak}
                alt="Relawan mendorong gerobak berisi bantuan melewati jembatan kayu"
                position="center 45%"
                underHeader
                className="max-w-3xl"
            >
                <header className="flex items-center gap-4">
                    <div>
                        <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                            Klaim saya
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {active > 0
                                ? `${active} klaim masih berjalan. Tandai "sudah dikirim" saat barang berangkat.`
                                : 'Riwayat bantuan yang Anda janjikan ke posko.'}
                        </p>
                    </div>
                    <img
                        src={pengirimanRelawan}
                        alt=""
                        aria-hidden
                        width={720}
                        height={480}
                        className="ml-auto hidden h-28 w-auto shrink-0 sm:block"
                    />
                </header>
            </PageBanner>

            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
                {pledges.length === 0 ? (
                    <EmptyState />
                ) : (
                    <ul className="flex flex-col gap-3">
                        {pledges.map((pledge) => (
                            <PledgeCard key={pledge.id} pledge={pledge} />
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

function EmptyState() {
    return (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center">
            <img
                src={pengirimanRelawan}
                alt=""
                aria-hidden
                width={720}
                height={480}
                className="w-full max-w-sm"
            />
            <p className="font-medium">Belum ada klaim bantuan.</p>
            <p className="text-sm text-muted-foreground">
                Pilih posko di peta untuk melihat barang yang masih kurang.
            </p>
            <Button asChild>
                <Link href={map()}>Lihat peta posko</Link>
            </Button>
        </div>
    );
}

function PledgeCard({ pledge }: { pledge: Pledge }) {
    const [busy, setBusy] = useState(false);

    const change = (to: PledgeStatus): void => {
        if (
            to === 'batal' &&
            !window.confirm(
                'Batalkan klaim ini? Kebutuhan akan kembali terbuka untuk relawan lain.',
            )
        ) {
            return;
        }

        router.patch(
            pledgeStatus(pledge.id).url,
            { status: to },
            {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
            },
        );
    };

    return (
        <li className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                    <ItemIcon code={pledge.item.code} className="size-11" />
                    <div className="min-w-0">
                        <p className="text-lg font-semibold">
                            {formatQty(pledge.qty, pledge.item.unit)}{' '}
                            {pledge.item.name}
                        </p>
                        <Link
                            href={poskoShow(pledge.posko.id)}
                            className="text-sm text-primary underline-offset-2 hover:underline"
                        >
                            {pledge.posko.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                            {pledge.posko.kecamatan}, {pledge.posko.kabupaten}
                        </p>
                    </div>
                </div>
                <PledgeStatusBadge status={pledge.status} size="sm" />
            </div>

            {pledge.status === 'batal' ? (
                <p className="text-sm text-muted-foreground">
                    {pledge.cancel_reason
                        ? (CANCEL_REASON[pledge.cancel_reason] ??
                          pledge.cancel_reason)
                        : 'Dibatalkan'}
                    {pledge.cancelled_at &&
                        ` · ${formatDateTime(pledge.cancelled_at)}`}
                </p>
            ) : (
                <PledgeStepper pledge={pledge} />
            )}

            {pledge.status === 'diterima' &&
                pledge.received_qty !== null &&
                pledge.received_qty !== pledge.qty && (
                    <p className="text-sm">
                        Diterima posko:{' '}
                        {formatQty(pledge.received_qty, pledge.item.unit)}
                    </p>
                )}

            {(pledge.eta || pledge.note) && (
                <p className="text-sm text-muted-foreground">
                    {pledge.eta &&
                        `Perkiraan tiba ${formatDateTime(pledge.eta)}`}
                    {pledge.eta && pledge.note && ' · '}
                    {pledge.note}
                </p>
            )}

            {pledge.allowed_transitions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {pledge.allowed_transitions.includes('dikirim') && (
                        <Button
                            disabled={busy}
                            onClick={() => change('dikirim')}
                        >
                            Tandai sudah dikirim
                        </Button>
                    )}
                    {pledge.allowed_transitions.includes('diterima') && (
                        <Button
                            disabled={busy}
                            onClick={() => change('diterima')}
                        >
                            Konfirmasi diterima
                        </Button>
                    )}
                    {pledge.allowed_transitions.includes('batal') && (
                        <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => change('batal')}
                        >
                            Batalkan
                        </Button>
                    )}
                </div>
            )}
        </li>
    );
}
