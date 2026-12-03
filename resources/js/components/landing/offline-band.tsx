import { Link } from '@inertiajs/react';
import { CloudOff, RefreshCw, Smartphone } from 'lucide-react';
import { poskoApp } from '@/routes';
import isiDaya from '../../../images/gotong-royong/adegan/isi-daya.webp';
import ombakPerahu from '../../../images/gotong-royong/pembatas/ombak-perahu.svg';
import lampuSurya from '../../../images/gotong-royong/stiker/lampu-tenaga-surya.webp';
import { SectionHeading } from './section-heading';

const STEPS = [
    {
        icon: Smartphone,
        title: 'Masuk sekali saat ada sinyal',
        text: 'Aplikasi posko tersimpan di HP seperti aplikasi biasa.',
    },
    {
        icon: CloudOff,
        title: 'Lapor tanpa sinyal',
        text: 'Pengungsi, stok, dan bantuan diterima tersimpan aman di HP.',
    },
    {
        icon: RefreshCw,
        title: 'Terkirim otomatis',
        text: 'Begitu sinyal kembali, data dikirim sekali saja, tanpa data ganda.',
    },
];

/**
 * Aplikasi petugas tetap bekerja saat sinyal putus. Pita biru ultramarine
 * dengan pembatas ombak di atasnya; adegan relawan mengisi daya HP dari
 * panel surya di kiri, langkah-langkahnya di kanan.
 */
export function OfflineBand() {
    return (
        <section aria-labelledby="offline-title" className="relative isolate">
            <img
                src={ombakPerahu}
                alt=""
                aria-hidden
                width={1200}
                height={120}
                className="-mb-px block h-16 w-full object-cover object-bottom sm:h-24"
            />
            <div className="relative isolate bg-[#234fd5] text-white">
                <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
                    <div className="relative">
                        <img
                            src={isiDaya}
                            alt="Relawan mengisi daya HP dari stasiun daya portabel dan panel surya"
                            width={960}
                            height={720}
                            loading="lazy"
                            className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl shadow-[#0d1a5c]/40"
                        />
                        <img
                            src={lampuSurya}
                            alt=""
                            aria-hidden
                            width={336}
                            height={420}
                            loading="lazy"
                            className="absolute -right-6 -bottom-10 hidden w-28 rotate-6 drop-shadow-xl sm:block lg:w-32"
                        />
                    </div>
                    <div className="flex flex-col gap-8">
                        <SectionHeading
                            id="offline-title"
                            tone="inverse"
                            title={
                                <>
                                    Sinyal putus?{' '}
                                    <em className="text-[#ffd049] italic">
                                        Laporan tetap jalan.
                                    </em>
                                </>
                            }
                            description="Saat banjir, listrik dan jaringan bisa mati berhari-hari. Petugas tetap bisa melapor dari posko; tidak ada data yang hilang."
                        />

                        <ol className="flex flex-col gap-4">
                            {STEPS.map((step, i) => (
                                <li key={step.title} className="flex gap-4">
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur">
                                        <step.icon
                                            aria-hidden
                                            className="size-5"
                                        />
                                    </span>
                                    <span>
                                        <span className="block font-semibold">
                                            <span className="mr-2 font-display text-lg text-[#b7e23a]">
                                                0{i + 1}
                                            </span>
                                            {step.title}
                                        </span>
                                        <span className="text-sm text-white/75">
                                            {step.text}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ol>

                        <PendingCard />

                        <Link
                            href={poskoApp()}
                            className="w-fit rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#19284f] transition-colors hover:bg-[#fff7e2]"
                        >
                            Buka aplikasi posko
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}

/** Tiruan kartu "menunggu sinyal" dari aplikasi posko (dekoratif). */
function PendingCard() {
    return (
        <div
            aria-hidden
            className="flex max-w-sm items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
        >
            <span className="relative flex size-10 items-center justify-center rounded-full bg-[#f46c3d]/25">
                <CloudOff className="size-5 text-[#ffd049]" />
                <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#f46c3d] text-[10px] font-bold text-white">
                    3
                </span>
            </span>
            <span>
                <span className="block font-semibold">
                    3 data menunggu sinyal
                </span>
                <span className="text-xs text-white/70">
                    Tersimpan di HP · dikirim otomatis
                </span>
            </span>
        </div>
    );
}
