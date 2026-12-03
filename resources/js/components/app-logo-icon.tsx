import type { SVGAttributes } from 'react';

interface AppLogoIconProps extends SVGAttributes<SVGElement> {
    /** "warna": tiga warna seri; "satu-warna": mengikuti `currentColor`. */
    tone?: 'warna' | 'satu-warna';
}

/** Tiga orang (hijau, biru, oranye) yang saling bergandengan membentuk lingkaran. */
const PEOPLE = [
    { rotate: 0, color: '#087a69' },
    { rotate: 120, color: '#234fd5' },
    { rotate: 240, color: '#f46c3d' },
] as const;

/**
 * Simbol Rakan Posko, konsep "Lingkar Rakan" (paket aset seri Gotong Royong):
 * warga, relawan, dan petugas bergandengan, sesuai arti "rakan" (kawan).
 * Favicon & ikon PWA di public/ memakai simbol yang sama.
 */
export default function AppLogoIcon({
    tone = 'warna',
    ...props
}: AppLogoIconProps) {
    return (
        <svg
            {...props}
            viewBox="0 0 96 96"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
        >
            {PEOPLE.map(({ rotate, color }) => {
                const fill = tone === 'warna' ? color : 'currentColor';

                return (
                    <g key={rotate} transform={`rotate(${rotate} 48 49)`}>
                        <circle cx="48" cy="16" r="8" fill={fill} />
                        <path
                            d="M23 33q5-7 11-4l14 8 14-8q6-3 11 4l-25 16Z"
                            fill={fill}
                        />
                    </g>
                );
            })}
        </svg>
    );
}
