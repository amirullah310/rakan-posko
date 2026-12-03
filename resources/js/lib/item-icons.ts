import airBersih from '../../images/gotong-royong/ikon/pangan/galon.svg';
import beras from '../../images/ikon/logistik/beras.svg';
import laukSiapSaji from '../../images/ikon/logistik/lauk-siap-saji.svg';
import mpasi from '../../images/ikon/logistik/mpasi.svg';
import obatDasar from '../../images/ikon/logistik/obat-dasar.svg';
import pembalut from '../../images/ikon/logistik/pembalut.svg';
import popok from '../../images/ikon/logistik/popok.svg';
import sabunMandi from '../../images/ikon/logistik/sabun-mandi.svg';
import selimut from '../../images/ikon/logistik/selimut.svg';
import susuIbuHamil from '../../images/ikon/logistik/susu-ibu-hamil.svg';
import terpal from '../../images/ikon/logistik/terpal.svg';
import tikar from '../../images/ikon/logistik/tikar.svg';

/**
 * Ikon barang per `items.code` (paket aset visual tim). Dipakai web & PWA,
 * jadi file ini tidak boleh mengimpor Inertia/Leaflet. Kode yang tidak
 * dikenal (barang baru) tampil tanpa ikon.
 */
const ITEM_ICONS: Record<string, string> = {
    AIR_BERSIH: airBersih,
    BERAS: beras,
    LAUK_SIAP_SAJI: laukSiapSaji,
    MPASI: mpasi,
    POPOK: popok,
    SUSU_IBU_HAMIL: susuIbuHamil,
    SABUN_MANDI: sabunMandi,
    SELIMUT: selimut,
    TIKAR: tikar,
    PEMBALUT: pembalut,
    OBAT_DASAR: obatDasar,
    TERPAL: terpal,
};

export function itemIcon(code: string | null | undefined): string | null {
    return code ? (ITEM_ICONS[code] ?? null) : null;
}
