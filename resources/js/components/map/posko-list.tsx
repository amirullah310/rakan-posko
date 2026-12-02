import { Link } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { StatusBadge } from '@/components/posko/status-badge';
import { formatNumber, formatQty, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { show } from '@/routes/poskos';
import type { MapPosko } from '@/types/domain';

interface PoskoListProps {
    poskos: MapPosko[];
    /** Posko yang sedang dipilih lewat marker: disorot & digulir ke tampilan. */
    selectedId: number | null;
}

/**
 * Daftar posko. Urutan sudah dari server (merah → tidak_melapor → kuning →
 * hijau, lalu needs_score) sehingga tidak diurutkan ulang di sini.
 */
export function PoskoList({ poskos, selectedId }: PoskoListProps) {
    if (poskos.length === 0) {
        return (
            <p className="p-4 text-sm text-muted-foreground">
                Belum ada posko terverifikasi.
            </p>
        );
    }

    return (
        <ul className="divide-y">
            {poskos.map((posko) => (
                <PoskoListItem
                    key={posko.id}
                    posko={posko}
                    selected={posko.id === selectedId}
                />
            ))}
        </ul>
    );
}

function PoskoListItem({
    posko,
    selected,
}: {
    posko: MapPosko;
    selected: boolean;
}) {
    const ref = useRef<HTMLLIElement>(null);

    useEffect(() => {
        if (selected) {
            ref.current?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth',
            });
        }
    }, [selected]);

    return (
        <li ref={ref}>
            <Link
                href={show(posko.id)}
                aria-current={selected ? 'true' : undefined}
                className={cn(
                    'flex w-full flex-col gap-1.5 px-4 py-3 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none',
                    selected && 'bg-accent',
                )}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="truncate font-semibold">{posko.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                            {posko.gampong}, {posko.kecamatan}
                        </p>
                    </div>
                    <StatusBadge status={posko.status} size="sm" />
                </div>

                {posko.status_reason && (
                    <p className="text-sm">{posko.status_reason}</p>
                )}

                {posko.top_shortages.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                        Kurang:{' '}
                        {posko.top_shortages
                            .map(
                                (s) =>
                                    `${s.item_name} ${formatQty(s.shortage_qty, s.unit)}`,
                            )
                            .join(' · ')}
                    </p>
                )}

                <p className="text-xs text-muted-foreground">
                    {formatNumber(posko.total_refugees)} jiwa · lapor{' '}
                    {formatRelative(posko.last_report_at)}
                </p>
            </Link>
        </li>
    );
}
