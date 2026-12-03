import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, MapPinPlus } from 'lucide-react';
import { register } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate } from '@/routes/poskos';
import terasMeunasah from '../../../images/gotong-royong/panorama/teras-meunasah.webp';
import megafon from '../../../images/gotong-royong/stiker/megafon-komunitas.webp';
import { Em } from './section-heading';

/**
 * Ajakan bergabung: pita langit pirus (warna langit lukisan) dengan teks di
 * kiri dan lukisan teras meunasah sebagai kartu berbingkai di kanan. Bingkai
 * membuat potongan gambar terlihat disengaja, dan pita tetap ringkas.
 */
export function JoinBand({ canRegisterPosko }: { canRegisterPosko: boolean }) {
    const { auth } = usePage().props;

    return (
        <section
            aria-labelledby="join-title"
            className="relative isolate bg-[#66e6f3] text-[#19284f]"
        >
            <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
                <div className="flex flex-col items-start">
                    <img
                        src={megafon}
                        alt=""
                        aria-hidden
                        width={420}
                        height={280}
                        loading="lazy"
                        className="mb-4 w-24 -rotate-6 drop-shadow-lg sm:w-28"
                    />
                    <h2
                        id="join-title"
                        className="max-w-xl font-display text-4xl leading-[1.05] text-balance sm:text-5xl lg:text-[3.4rem]"
                    >
                        Bantuan terbaik adalah yang <Em>tepat sasaran.</Em>
                    </h2>
                    <p className="mt-5 max-w-md font-medium text-pretty sm:text-lg">
                        Satu klaim kecil dari Anda langsung mengurangi
                        kekurangan di peta, sehingga relawan lain tidak mengirim
                        barang yang sama.
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                        <Link
                            href={auth.user ? needsIndex() : register()}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#234fd5] px-6 py-3.5 font-semibold text-white transition-colors hover:bg-[#1b3fb0]"
                        >
                            {auth.user
                                ? 'Pilih barang yang dikirim'
                                : 'Daftar jadi relawan'}
                            <ArrowRight aria-hidden className="size-4" />
                        </Link>
                        {canRegisterPosko && (
                            <Link
                                href={poskoCreate()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#19284f]/15 bg-white px-6 py-3.5 font-semibold transition-colors hover:bg-[#e9effd]"
                            >
                                <MapPinPlus aria-hidden className="size-4" />
                                Daftarkan posko
                            </Link>
                        )}
                    </div>
                </div>

                <img
                    src={terasMeunasah}
                    alt="Lukisan meunasah gampong dengan terpal bantuan dan peti logistik, warga berjalan di pematang sawah"
                    width={1774}
                    height={887}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-3xl border-4 border-white object-cover object-[35%_center] shadow-[0_24px_50px_-24px_rgb(25_40_79/0.55)] sm:aspect-[16/10]"
                />
            </div>
        </section>
    );
}
