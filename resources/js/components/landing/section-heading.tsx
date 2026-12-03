import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Judul bagian halaman depan: judul serif besar + deskripsi.
 * Bagian judul yang ditekankan ditulis miring lewat <Em>.
 */
export function SectionHeading({
    title,
    description,
    align = 'left',
    tone = 'default',
    id,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    align?: 'left' | 'center';
    tone?: 'default' | 'inverse';
    id?: string;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col gap-3',
                align === 'center' && 'mx-auto items-center text-center',
                className,
            )}
        >
            <h2
                id={id}
                className="max-w-3xl font-display text-4xl leading-[1.05] text-balance sm:text-5xl"
            >
                {title}
            </h2>
            {description && (
                <p
                    className={cn(
                        'max-w-2xl text-base text-pretty sm:text-lg',
                        tone === 'inverse'
                            ? 'text-white/80'
                            : 'text-muted-foreground',
                    )}
                >
                    {description}
                </p>
            )}
        </div>
    );
}

/** Kata yang ditekankan di judul serif (miring, warna teal). */
export function Em({ children }: { children: ReactNode }) {
    return <em className="text-primary italic">{children}</em>;
}
