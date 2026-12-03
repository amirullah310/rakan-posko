import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Kepala halaman bergambar: adegan seri Gotong Royong tampil jernih selebar
 * layar, lalu judul halaman di kartu putih yang menumpuk bagian bawah gambar.
 * Tidak ada lapisan di atas gambar; keterbacaan dijaga oleh kartu.
 *
 * `underHeader` menarik gambar sampai di bawah header mengambang (halaman
 * publik). Di dasbor (ada sidebar) gambar tampil sebagai kartu bersudut.
 */
export function PageBanner({
    image,
    alt,
    position = 'center',
    underHeader = false,
    className,
    children,
}: {
    image: string;
    alt: string;
    /** Titik fokus gambar (CSS object-position), mis. "center 40%". */
    position?: string;
    underHeader?: boolean;
    /** Lebar maksimum kartu judul (mis. "max-w-5xl"). */
    className?: string;
    children: ReactNode;
}) {
    return (
        <div
            className={cn(
                'relative isolate',
                underHeader && '-mt-16 sm:-mt-[4.25rem]',
            )}
        >
            <img
                src={image}
                alt={alt}
                width={960}
                height={720}
                fetchPriority="high"
                className={cn(
                    'w-full object-cover',
                    underHeader
                        ? 'h-60 sm:h-80'
                        : 'h-40 rounded-2xl border sm:h-52',
                )}
                style={{ objectPosition: position }}
            />
            <div
                className={cn(
                    'relative mx-auto',
                    underHeader
                        ? '-mt-16 w-full px-4 sm:-mt-20'
                        : '-mt-12 px-3 sm:px-5',
                    className,
                )}
            >
                <div className="rounded-2xl border bg-card p-5 shadow-[0_18px_40px_-24px_rgb(28_38_80/0.45)] sm:p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}
