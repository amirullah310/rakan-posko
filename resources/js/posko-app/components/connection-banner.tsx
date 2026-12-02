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
            <span aria-hidden>{online ? '●' : '○'}</span>
            {online ? 'Online' : 'Offline — data disimpan di HP'}
        </div>
    );
}
