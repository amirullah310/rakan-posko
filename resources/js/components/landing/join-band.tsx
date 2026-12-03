import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, MapPinPlus } from 'lucide-react';
import { register } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate } from '@/routes/poskos';
import terasMeunasah from '../../../images/gotong-royong/panorama/teras-meunasah.webp';
import megafon from '../../../images/gotong-royong/stiker/megafon-komunitas.webp';
import { Em } from './section-heading';

/**
 * Ajakan bergabung. Teks navy ada di langit pirus polos (warna langit lukisan),
 * lalu lukisan teras meunasah menyambung di bawahnya. Teks tidak menimpa gambar.
 */
export function JoinBand({ canRegisterPosko }: { canRegisterPosko: boolean }) {
    const { auth } = usePage().props;

    return (
        <section
            aria-labelledby="join-title"
            className="relative isolate overflow-hidden bg-[#66e6f3]"
        >
            <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 text-center text-[#19284f] sm:px-6 sm:pt-20">
                <img
                    src={megafon}
                    alt=""
                    aria-hidden
                    width={420}
                    height={280}
                    loading="lazy"
                    className="mb-4 w-28 -rotate-6 drop-shadow-lg sm:w-32"
                />
                <h2
                    id="join-title"
                    className="max-w-2xl font-display text-4xl leading-[1.05] text-balance sm:text-6xl"
                >
                    Bantuan terbaik adalah yang <Em>tepat sasaran.</Em>
                </h2>
                <p className="mt-5 max-w-lg font-medium text-pretty sm:text-lg">
                    Satu klaim kecil dari Anda langsung mengurangi kekurangan di
                    peta, sehingga relawan lain tidak mengirim barang yang sama.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link
                        href={auth.user ? needsIndex() : register()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087a69] px-6 py-3.5 font-semibold text-white transition-colors hover:bg-[#066554]"
                    >
                        {auth.user
                            ? 'Pilih barang yang dikirim'
                            : 'Daftar jadi relawan'}
                        <ArrowRight aria-hidden className="size-4" />
                    </Link>
                    {canRegisterPosko && (
                        <Link
                            href={poskoCreate()}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#19284f]/15 bg-white px-6 py-3.5 font-semibold transition-colors hover:bg-[#fff7e2]"
                        >
                            <MapPinPlus aria-hidden className="size-4" />
                            Daftarkan posko
                        </Link>
                    )}
                </div>
            </div>

            <div className="relative mt-10 h-[20rem] sm:mt-12 sm:h-[26rem] lg:h-[30rem]">
                <img
                    src={terasMeunasah}
                    alt="Lukisan meunasah gampong dengan terpal bantuan dan peti logistik, warga berjalan di pematang sawah"
                    width={1774}
                    height={887}
                    loading="lazy"
                    className="size-full object-cover object-[30%_bottom] lg:object-bottom"
                />
                <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-[#66e6f3] to-transparent sm:h-28"
                />
            </div>
        </section>
    );
}
