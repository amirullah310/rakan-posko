import { Link } from '@inertiajs/react';
import { CloudOff, RefreshCw, Smartphone } from 'lucide-react';
import { poskoApp } from '@/routes';
import poskoSenja from '../../../images/latar/posko-senja.webp';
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
 * Bagian malam hari: aplikasi petugas tetap bekerja saat sinyal putus.
 * Lukisan posko berlentera di kiri, teks di langit gelap sebelah kanan.
 */
export function OfflineBand() {
    return (
        <section
            aria-labelledby="offline-title"
            className="relative isolate overflow-hidden rounded-[1.75rem] bg-[#0d2b45] text-white"
        >
            <img
                src={poskoSenja}
                alt=""
                aria-hidden
                width={1774}
                height={887}
                loading="lazy"
                className="absolute inset-0 -z-10 size-full object-cover object-left"
            />
            {/* menggelapkan sisi kanan agar teks tetap terbaca (kontras ≥ 4.5:1) */}
            <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0b2433]/30 via-[#0b2433]/70 to-[#0b2433]/95 lg:bg-gradient-to-r lg:from-transparent lg:via-[#0b2433]/55 lg:to-[#0b2433]/90"
            />

            <div className="grid gap-10 px-6 py-14 sm:px-10 lg:grid-cols-2 lg:py-20">
                <div className="hidden lg:block" />
                <div className="flex flex-col gap-8">
                    <SectionHeading
                        id="offline-title"
                        tone="inverse"
                        eyebrow="Aplikasi petugas posko"
                        title={
                            <>
                                Sinyal putus?{' '}
                                <em className="text-[#ffd494] italic">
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
                                    <step.icon aria-hidden className="size-5" />
                                </span>
                                <span>
                                    <span className="block font-semibold">
                                        <span className="mr-2 font-display text-lg text-[#9de8d5]">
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
                        className="w-fit rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#10364a] transition-colors hover:bg-[#f9f3dc]"
                    >
                        Buka aplikasi posko
                    </Link>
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
            <span className="relative flex size-10 items-center justify-center rounded-full bg-[#f4a45f]/20">
                <CloudOff className="size-5 text-[#ffd494]" />
                <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#f4a45f] text-[10px] font-bold text-[#10364a]">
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
