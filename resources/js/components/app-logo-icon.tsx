import type { SVGAttributes } from 'react';

/**
 * Tanda Rakan Posko: pin lokasi dengan tenda posko di dalamnya
 * ("posko di peta"). Satu path evenodd, warna mengikuti `fill-current`.
 * Ikon PWA & favicon di public/ memakai bentuk yang sama.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 48 48"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
        >
            <path
                fillRule="evenodd"
                d="M24 3.5C15.4 3.5 8.5 10.2 8.5 18.6 8.5 29.9 24 44.5 24 44.5S39.5 29.9 39.5 18.6C39.5 10.2 32.6 3.5 24 3.5ZM24 10.5 33 25.5H15ZM24 18.8 20.6 25.5H27.4Z"
            />
        </svg>
    );
}
