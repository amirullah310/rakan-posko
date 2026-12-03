/**
 * Ikon PWA dari seri Gotong Royong (resources/images/gotong-royong/ikon) dan
 * ikon pelengkap yang diwarnai ulang ke palet yang sama (resources/images/ikon).
 * File SVG ikut di-precache service worker (globPatterns svg di vite.config),
 * sehingga tetap tampil saat offline.
 */
import diterima from '../../images/gotong-royong/ikon/koordinasi/buku-serah-terima.svg';
import dikirim from '../../images/gotong-royong/ikon/transportasi/pickup-kanopi.svg';
import komposisiPengungsi from '../../images/ikon/operasional/komposisi-pengungsi.svg';
import stokGudang from '../../images/gotong-royong/ikon/transportasi/troli-boks.svg';
import stokKeluar from '../../images/ikon/operasional/stok-keluar.svg';
import stokMasuk from '../../images/ikon/operasional/stok-masuk.svg';
import menungguSinyal from '../../images/ikon/koneksi/menunggu-sinyal.svg';
import offline from '../../images/ikon/koneksi/offline.svg';
import online from '../../images/ikon/koneksi/online.svg';
import perluDiperbaiki from '../../images/ikon/koneksi/perlu-diperbaiki.svg';
import sinkronisasi from '../../images/ikon/koneksi/sinkronisasi.svg';
import tersinkron from '../../images/ikon/koneksi/tersinkron.svg';

export const ICONS = {
    diterima,
    dikirim,
    komposisiPengungsi,
    stokGudang,
    stokKeluar,
    stokMasuk,
    menungguSinyal,
    offline,
    online,
    perluDiperbaiki,
    sinkronisasi,
    tersinkron,
} as const;
