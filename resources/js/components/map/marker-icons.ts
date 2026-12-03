import L from 'leaflet';
import type { PoskoStatus } from '@/types/domain';
import belumTerverifikasi from '../../../images/penanda-peta/belum-terverifikasi.svg';
import cukup from '../../../images/penanda-peta/cukup.svg';
import kritis from '../../../images/penanda-peta/kritis.svg';
import tidakMelapor from '../../../images/penanda-peta/tidak-melapor.svg';
import waspada from '../../../images/penanda-peta/waspada.svg';

/**
 * Penanda posko dari paket aset visual tim. Warnanya sama dengan
 * `POSKO_STATUS.color`, dan setiap status punya simbol berbeda di dalam pin
 * (segitiga, jam, centang, larangan, lingkaran putus-putus), sehingga status
 * tetap terbaca oleh pengguna buta warna.
 */
export const MARKER_IMAGES: Record<PoskoStatus, string> = {
    merah: kritis,
    kuning: waspada,
    hijau: cukup,
    tidak_melapor: tidakMelapor,
    belum_terverifikasi: belumTerverifikasi,
};

const cache = new Map<string, L.Icon>();

/** Ikon Leaflet per status; posko terpilih tampil lebih besar. */
export function markerIcon(status: PoskoStatus, selected = false): L.Icon {
    const key = `${status}:${selected ? 1 : 0}`;
    let icon = cache.get(key);

    if (!icon) {
        const [w, h] = selected ? [44, 55] : [32, 40];
        icon = L.icon({
            iconUrl: MARKER_IMAGES[status],
            iconSize: [w, h],
            // ujung bawah pin tepat di titik lokasi
            iconAnchor: [w / 2, h - 1],
            popupAnchor: [0, -h + 4],
            className: selected ? 'posko-marker-selected' : '',
        });
        cache.set(key, icon);
    }

    return icon;
}
