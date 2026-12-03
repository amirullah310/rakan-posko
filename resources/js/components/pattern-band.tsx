import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Pita selebar layar berlatar pola dari paket aset (bulir padi, arus sungai,
 * jalur relawan, ...). Pola SVG kecil diulang lewat CSS, jadi ringan.
 *
 * `underHeader` menarik pita ke atas sampai di bawah header mengambang,
 * sehingga latar menyambung dari tepi atas layar (dipakai sebagai kepala halaman).
 */
export function PatternBand({
    pattern,
    children,
    className,
    innerClassName,
    underHeader = false,
}: {
    pattern: string;
    children: ReactNode;
    className?: string;
    innerClassName?: string;
    underHeader?: boolean;
}) {
    return (
        <div
            className={cn(
                'relative isolate overflow-hidden bg-[#eef6f2] dark:bg-[#10293a]',
                underHeader && '-mt-16 sm:-mt-[4.25rem]',
                className,
            )}
        >
            <div
                aria-hidden
                className="absolute inset-0 -z-10 opacity-45 dark:opacity-15"
                style={{ backgroundImage: `url(${pattern})` }}
            />
            <div
                className={cn(
                    'mx-auto w-full max-w-6xl px-4 sm:px-6',
                    underHeader ? 'pt-24 pb-8 sm:pt-28 sm:pb-10' : 'py-24',
                    innerClassName,
                )}
            >
                {children}
            </div>
        </div>
    );
}
