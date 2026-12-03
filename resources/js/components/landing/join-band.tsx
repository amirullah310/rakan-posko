import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, MapPinPlus } from 'lucide-react';
import { register } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate } from '@/routes/poskos';
import bukitSeusaiHujan from '../../../images/latar/bukit-seusai-hujan.webp';
import { Em } from './section-heading';

/**
 * Ajakan bergabung di atas lukisan bukit seusai hujan. Teks ditempatkan di
 * langit biru muda (kontras navy cukup), jadi gambar tidak perlu ditutup lapisan.
 */
export function JoinBand({ canRegisterPosko }: { canRegisterPosko: boolean }) {
    const { auth } = usePage().props;

    return (
        <section
            aria-labelledby="join-title"
            className="relative isolate overflow-hidden"
        >
            <img
                src={bukitSeusaiHujan}
                alt="Lukisan sawah dan rumah panggung di kaki bukit setelah hujan reda"
                width={1024}
                height={1536}
                loading="lazy"
                className="absolute inset-0 -z-10 size-full object-cover object-[center_44%]"
            />
            <div className="mx-auto flex min-h-[36rem] max-w-6xl flex-col items-center px-4 pt-20 pb-64 text-center text-[#10364a] sm:min-h-[48rem] sm:px-6 sm:pt-24">
                <h2
                    id="join-title"
                    className="max-w-3xl font-display text-4xl leading-[1.05] text-balance sm:text-6xl"
                >
                    Bantuan terbaik adalah yang <Em>tepat sasaran.</Em>
                </h2>
                <p className="mt-5 max-w-xl font-medium text-pretty sm:text-lg">
                    Satu klaim kecil dari Anda langsung mengurangi kekurangan di
                    peta, sehingga relawan lain tidak mengirim barang yang sama.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link
                        href={auth.user ? needsIndex() : register()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-6 py-3.5 font-semibold text-white transition-colors hover:bg-[#0c5f59]"
                    >
                        {auth.user
                            ? 'Pilih barang yang dikirim'
                            : 'Daftar jadi relawan'}
                        <ArrowRight aria-hidden className="size-4" />
                    </Link>
                    {canRegisterPosko && (
                        <Link
                            href={poskoCreate()}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#10364a]/15 bg-white px-6 py-3.5 font-semibold transition-colors hover:bg-[#eef6f2]"
                        >
                            <MapPinPlus aria-hidden className="size-4" />
                            Daftarkan posko
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}
