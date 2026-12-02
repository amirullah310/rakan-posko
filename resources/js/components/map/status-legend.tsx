import { POSKO_STATUS, POSKO_STATUS_ORDER } from '@/lib/status';
import { cn } from '@/lib/utils';

/** Legenda warna marker (PRD F3.1 AC2). Warna selalu disertai label. */
export function StatusLegend({ className }: { className?: string }) {
    return (
        <ul
            aria-label="Legenda status posko"
            className={cn(
                'flex flex-wrap gap-x-3 gap-y-1 rounded-md bg-white/95 px-3 py-2 text-xs text-gray-800 shadow',
                className,
            )}
        >
            {POSKO_STATUS_ORDER.map((status) => (
                <li key={status} className="flex items-center gap-1.5">
                    <span
                        aria-hidden
                        className="size-3 rounded-full border-2 border-white ring-1 ring-gray-400"
                        style={{ backgroundColor: POSKO_STATUS[status].color }}
                    />
                    {POSKO_STATUS[status].label}
                </li>
            ))}
        </ul>
    );
}
