import { POSKO_STATUS, POSKO_STATUS_ORDER } from '@/lib/status';
import { cn } from '@/lib/utils';
import { MARKER_IMAGES } from './marker-icons';

/** Legenda penanda peta (PRD F3.1 AC2). Warna selalu disertai simbol & label. */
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
                    <img
                        src={MARKER_IMAGES[status]}
                        alt=""
                        aria-hidden
                        width={14}
                        height={18}
                        className="h-[18px] w-[14px]"
                    />
                    {POSKO_STATUS[status].label}
                </li>
            ))}
        </ul>
    );
}
