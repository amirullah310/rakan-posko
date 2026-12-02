import { Check } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { PLEDGE_STATUS, PLEDGE_STEPS } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { Pledge, PledgeStatus } from '@/types/domain';

const STEP_TIME: Record<
    Exclude<PledgeStatus, 'batal'>,
    (p: Pledge) => string | null
> = {
    diklaim: (p) => p.created_at,
    dikirim: (p) => p.shipped_at,
    diterima: (p) => p.received_at,
};

/**
 * Stepper status klaim: Diklaim → Dikirim → Diterima (PRD F4.3 AC4).
 * Langkah yang sudah lewat diberi tanda centang + waktu (bukan warna saja).
 */
export function PledgeStepper({ pledge }: { pledge: Pledge }) {
    const current = PLEDGE_STEPS.indexOf(pledge.status);

    return (
        <ol className="grid grid-cols-3 gap-1" aria-label="Tahapan klaim">
            {PLEDGE_STEPS.map((step, index) => {
                const done = index <= current;
                const time =
                    STEP_TIME[step as Exclude<PledgeStatus, 'batal'>](pledge);

                return (
                    <li
                        key={step}
                        aria-current={index === current ? 'step' : undefined}
                        className="flex flex-col gap-1"
                    >
                        <span
                            className={cn(
                                'h-1.5 rounded-full',
                                done ? 'bg-primary' : 'bg-muted',
                            )}
                        />
                        <span
                            className={cn(
                                'flex items-center gap-1 text-xs font-semibold',
                                done
                                    ? 'text-foreground'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {done && <Check aria-hidden className="size-3.5" />}
                            {PLEDGE_STATUS[step].label}
                        </span>
                        {done && time && (
                            <span className="text-[11px] text-muted-foreground">
                                {formatDateTime(time)}
                            </span>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
