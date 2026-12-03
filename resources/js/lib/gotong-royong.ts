/**
 * Aset seri "Gotong Royong" (paket visual tim): ikon lapangan, pola, dan
 * pembatas. Gambar besar (panorama, adegan, vinyet, stiker) diimpor langsung
 * di komponen yang memakainya agar hanya diunduh di halaman itu.
 */

const iconFiles = import.meta.glob<string>(
    '../../images/gotong-royong/ikon/*/*.svg',
    { eager: true, import: 'default' },
);

export type FieldIconCategory =
    | 'transportasi'
    | 'sarana'
    | 'perlengkapan'
    | 'pangan'
    | 'koordinasi';

/** Label Indonesia per ikon, sesuai indeks ikon paket aset. */
const LABELS: Record<FieldIconCategory, Record<string, string>> = {
    transportasi: {
        'sepeda-kargo': 'Sepeda kargo',
        'gerobak-tangan': 'Gerobak tangan',
        'troli-boks': 'Troli boks',
        dermaga: 'Dermaga sungai',
        'perahu-motor': 'Perahu motor',
        'pickup-kanopi': 'Pikap berkanopi',
        'titik-transit': 'Titik transit',
        'jalan-alternatif': 'Jalan alternatif',
        'rambu-arah': 'Rambu arah',
        'akses-ramp': 'Jalur landai',
    },
    sarana: {
        kanopi: 'Kanopi lapangan',
        'toilet-portabel': 'Toilet portabel',
        'meja-lipat': 'Meja lipat',
        'lampu-gantung': 'Lampu gantung',
        genset: 'Genset posko',
        stopkontak: 'Terminal daya',
        'keran-umum': 'Keran umum',
        'panel-surya': 'Panel surya',
        'baterai-portabel': 'Baterai portabel',
        'papan-informasi': 'Papan informasi',
    },
    perlengkapan: {
        'rompi-relawan': 'Rompi relawan',
        'sepatu-bot': 'Sepatu bot',
        'jas-hujan': 'Jas hujan',
        'sarung-tangan': 'Sarung tangan kerja',
        senter: 'Senter genggam',
        'topi-lapangan': 'Topi lapangan',
        'tas-pinggang': 'Tas pinggang',
        'botol-isi-ulang': 'Botol isi ulang',
        peluit: 'Peluit lapangan',
        'pengikat-muatan': 'Tali pengikat muatan',
    },
    pangan: {
        'paket-nasi': 'Nasi bungkus',
        'panci-besar': 'Panci besar',
        'sendok-sayur': 'Sendok sayur',
        'keranjang-pangan': 'Keranjang pangan',
        'mangkuk-saji': 'Mangkuk saji',
        galon: 'Galon air minum',
        'saringan-air': 'Saringan air',
        'rak-piring': 'Rak piring',
        'wadah-tutup': 'Wadah bertutup',
        'termometer-dapur': 'Termometer dapur',
    },
    koordinasi: {
        'buku-serah-terima': 'Buku serah terima',
        'jadwal-piket': 'Jadwal piket',
        'nomor-antrean': 'Nomor antrean',
        'cap-verifikasi': 'Cap verifikasi',
        'catat-waktu': 'Catat waktu tiba',
        'papan-rute': 'Papan rute',
        'label-muatan': 'Label muatan',
        'rekap-per-posko': 'Rekap per posko',
        'tukar-shift': 'Serah terima piket',
        'radius-layanan': 'Radius layanan',
    },
};

export interface FieldIcon {
    name: string;
    label: string;
    category: FieldIconCategory;
    src: string;
}

/** Semua ikon lapangan, berurutan per kategori. */
export const FIELD_ICONS: FieldIcon[] = (
    Object.keys(LABELS) as FieldIconCategory[]
).flatMap((category) =>
    Object.entries(LABELS[category]).flatMap(([name, label]) => {
        const src =
            iconFiles[
                `../../images/gotong-royong/ikon/${category}/${name}.svg`
            ];

        return src ? [{ name, label, category, src }] : [];
    }),
);

/** URL satu ikon lapangan berdasarkan nama berkasnya (mis. "cap-verifikasi"). */
export function fieldIcon(name: string): string {
    const icon = FIELD_ICONS.find((i) => i.name === name);

    if (!icon) {
        throw new Error(`Ikon lapangan tidak dikenal: ${name}`);
    }

    return icon.src;
}
