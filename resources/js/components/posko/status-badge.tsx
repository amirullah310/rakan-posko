import { cn } from '@/lib/utils';
import { PLEDGE_STATUS, POSKO_STATUS } from '@/lib/status';
import type { StatusMeta } from '@/lib/status';
import type { PledgeStatus, PoskoStatus } from '@/types/domain';

interface BadgeProps {
    meta: StatusMeta;
    className?: string;
    size?: 'sm' | 'md';
}

function Badge({ meta, className, size = 'md' }: BadgeProps) {
    const Icon = meta.icon;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap',
                size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
                meta.badgeClass,
                className,
            )}
            title={meta.description}
        >
            <Icon
                aria-hidden
                className={size === 'sm' ? 'size-3.5' : 'size-4'}
            />
            {meta.label}
        </span>
    );
}

/** Badge status posko: warna + ikon + label (PRD NF5). */
export function StatusBadge({
    status,
    ...props
}: { status: PoskoStatus } & Omit<BadgeProps, 'meta'>) {
    return <Badge meta={POSKO_STATUS[status]} {...props} />;
}

export function PledgeStatusBadge({
    status,
    ...props
}: { status: PledgeStatus } & Omit<BadgeProps, 'meta'>) {
    return <Badge meta={PLEDGE_STATUS[status]} {...props} />;
}
