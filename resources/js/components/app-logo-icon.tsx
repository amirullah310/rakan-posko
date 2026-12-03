import type { SVGAttributes } from 'react';

interface AppLogoIconProps extends SVGAttributes<SVGElement> {
    /** Warna atap tenda (aksen). Bawaan: krem hangat untuk latar teal. */
    accent?: string;
}

/**
 * Simbol Rakan Posko (paket aset visual tim): pin lokasi berisi tenda posko.
 * Bentuk pin mengikuti `fill-current`; atap tenda memakai warna aksen.
 * Favicon & ikon PWA di public/ memakai simbol yang sama.
 */
export default function AppLogoIcon({
    accent = '#ffd44b',
    ...props
}: AppLogoIconProps) {
    return (
        <svg
            {...props}
            viewBox="0 0 96 96"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
        >
            <path
                fillRule="evenodd"
                d="M48 4C27.7 4 12 18.2 12 38.5c0 18.8 15.6 34.1 32.5 51.4a4.9 4.9 0 0 0 7 0C68.4 72.6 84 57.3 84 38.5 84 18.2 68.3 4 48 4ZM23.6 53.5 44.5 24.8a3.7 3.7 0 0 1 6 0l21.2 28.7H23.6Z"
            />
            <path fill={accent} d="m48.2 34.7 13.9 18.8H48.2Z" />
        </svg>
    );
}
