import { cn } from '@/lib/utils';

/**
 * Stiker perlengkapan dari paket aset (PNG/WebP transparan) yang ditempel
 * miring di tepi bagian. Murni hiasan: disembunyikan dari pembaca layar dan
 * hanya tampil di layar lebar agar tidak menutupi isi di HP.
 */
export function Sticker({
    src,
    width,
    height,
    className,
}: {
    src: string;
    width: number;
    height: number;
    className?: string;
}) {
    return (
        <img
            src={src}
            alt=""
            aria-hidden
            width={width}
            height={height}
            loading="lazy"
            className={cn(
                'pointer-events-none absolute -z-10 hidden h-auto drop-shadow-[0_10px_18px_rgb(28_38_80/0.18)] select-none lg:block',
                className,
            )}
        />
    );
}
