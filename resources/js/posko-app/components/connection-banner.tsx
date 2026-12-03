import { ICONS } from '../icons';

interface Props {
    online: boolean;
}

/**
 * Banner koneksi yang selalu terlihat (PRD F1.5 AC1, §15.3).
 * Teks + ikon, bukan warna saja.
 */
export function ConnectionBanner({ online }: Props) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white ${
                // green-700 / gray-600: kontras teks putih ≥ 4.5:1 (NF5)
                online ? 'bg-green-700' : 'bg-gray-600'
            }`}
        >
            <img
                src={online ? ICONS.online : ICONS.offline}
                alt=""
                aria-hidden
                width={24}
                height={24}
                className="size-6 rounded-full bg-white p-0.5"
            />
            {online ? 'Online' : 'Offline — data disimpan di HP'}
        </div>
    );
}
