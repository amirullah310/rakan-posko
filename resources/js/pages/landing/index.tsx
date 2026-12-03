import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, MapPinPlus } from 'lucide-react';
import { ItemIcon } from '@/components/item-icon';
import { Faq } from '@/components/landing/faq';
import { LivePreview } from '@/components/landing/live-preview';
import type { LandingStats } from '@/components/landing/live-preview';
import { OfflineBand } from '@/components/landing/offline-band';
import { Em, SectionHeading } from '@/components/landing/section-heading';
import { SiteFooter } from '@/components/landing/site-footer';
import { ClaimDialog } from '@/components/pledge/claim-dialog';
import { StatusBadge } from '@/components/posko/status-badge';
import { formatNumber, formatQty } from '@/lib/format';
import { about, login, map, poskoApp } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate, show as poskoShow } from '@/routes/poskos';
import type { MapPosko, NeedRow } from '@/types/domain';
import diklaim from '../../../images/ikon/operasional/diklaim.svg';
import diterima from '../../../images/ikon/operasional/diterima.svg';
import kebutuhan from '../../../images/ikon/operasional/kebutuhan.svg';
import laporanHarian from '../../../images/ikon/operasional/laporan-harian.svg';
import koordinasiPeta from '../../../images/ilustrasi/koordinasi-peta.webp';
import laporanTanpaSinyal from '../../../images/ilustrasi/laporan-tanpa-sinyal.webp';
import serahTerima from '../../../images/ilustrasi/serah-terima-bantuan.webp';
import gampongPagi from '../../../images/latar/gampong-pagi.webp';
import garisPerjalanan from '../../../images/ornamen/garis-perjalanan.svg';

interface Props {
    stats: LandingStats;
    poskos: MapPosko[];
    urgent: NeedRow[];
    canRegisterPosko: boolean;
    canClaim: boolean;
}

const PROBLEMS = [
    {
        title: 'Bantuan menumpuk di tempat yang mudah dijangkau',
        text: 'Posko di tepi jalan besar kebanjiran kiriman, posko di ujung gampong kekurangan. Peta Rakan Posko menampilkan kekurangan setiap posko, dan barang yang sudah diklaim relawan langsung dikurangkan.',
    },
    {
        title: 'Kebutuhan kelompok rentan tidak terhitung',
        text: 'Pendataan per kepala keluarga tidak memperlihatkan berapa bayi, balita, ibu hamil, dan lansia. Di sini petugas melapor per kelompok, sehingga popok dan MPASI dihitung, bukan ditebak.',
    },
    {
        title: 'Formulir online berhenti saat sinyal mati',
        text: 'Aplikasi petugas posko menyimpan laporan di HP dan mengirimnya otomatis begitu sinyal kembali, tanpa data ganda.',
    },
];

const STEPS = [
    {
        icon: laporanHarian,
        title: 'Petugas melapor',
        text: 'Jumlah pengungsi per kelompok & stok barang, dari HP.',
    },
    {
        icon: kebutuhan,
        title: 'Kekurangan dihitung',
        text: 'Kebutuhan 3 hari dikurangi stok dan kiriman di jalan.',
    },
    {
        icon: diklaim,
        title: 'Relawan mengklaim',
        text: 'Pilih barang yang kurang; kekurangan langsung berkurang.',
    },
    {
        icon: diterima,
        title: 'Posko mengonfirmasi',
        text: 'Barang diterima, stok bertambah, status diperbarui.',
    },
];

/** Halaman depan: cerita singkat + data nyata, lalu ajakan sesuai peran. */
export default function Landing({
    stats,
    poskos,
    urgent,
    canRegisterPosko,
    canClaim,
}: Props) {
    const { name } = usePage().props;

    return (
        <>
            <Head title="Koordinasi kebutuhan posko pengungsian" />

            <Hero />

            <div className="relative z-10 mx-auto -mt-28 w-full max-w-6xl px-3 sm:-mt-40 sm:px-6">
                <LivePreview stats={stats} poskos={poskos} />
            </div>

            <div className="mx-auto flex w-full max-w-6xl flex-col gap-28 px-4 pt-28 sm:px-6">
                <ProblemSection />
                <HowItWorks />
                <RolesSection canRegisterPosko={canRegisterPosko} />
                <OfflineBand />
                <UrgentNeeds
                    urgent={urgent}
                    canClaim={canClaim}
                    activePledges={stats.active_pledges}
                    received={stats.received_last_24h}
                />
                <section
                    aria-labelledby="faq-title"
                    className="grid gap-10 lg:grid-cols-[1fr_1.4fr]"
                >
                    <SectionHeading
                        id="faq-title"
                        eyebrow="Pertanyaan umum"
                        title={
                            <>
                                Yang sering <Em>ditanyakan</Em>
                            </>
                        }
                        description={
                            <>
                                Penjelasan lengkap tentang cara hitung dan
                                sumber angka ada di{' '}
                                <Link
                                    href={about()}
                                    className="font-medium text-primary underline underline-offset-4"
                                >
                                    halaman Tentang
                                </Link>
                                .
                            </>
                        }
                    />
                    <Faq />
                </section>
            </div>

            <SiteFooter name={name} />
        </>
    );
}

function Hero() {
    return (
        <section
            aria-labelledby="hero-title"
            className="relative isolate mx-2 mt-2 overflow-hidden rounded-[1.75rem] sm:mx-4 sm:mt-3"
        >
            <img
                src={gampongPagi}
                alt="Lukisan gampong di Aceh pada pagi hari: sawah hijau, sungai yang tenang, dan rumah panggung di bawah pohon kelapa"
                width={1774}
                height={887}
                fetchPriority="high"
                className="absolute inset-0 -z-10 size-full object-cover object-[70%_center]"
            />
            {/* langit dibuat lebih terang agar judul navy tetap kontras */}
            <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-gradient-to-b from-[#fbf8ef]/90 via-[#fbf8ef]/65 via-55% to-transparent"
            />

            <div className="mx-auto flex min-h-[38rem] max-w-4xl flex-col items-center px-5 pt-16 pb-44 text-center text-[#10364a] sm:min-h-[44rem] sm:pt-24 sm:pb-56">
                <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#10364a]/15 bg-white/70 px-3.5 py-1.5 text-xs font-medium backdrop-blur">
                    <span
                        aria-hidden
                        className="size-1.5 rounded-full bg-[#0f766e]"
                    />
                    Koordinasi bantuan banjir · Aceh
                </p>
                <h1
                    id="hero-title"
                    className="font-display text-[2.9rem] leading-[0.98] tracking-tight text-balance sm:text-7xl lg:text-[5.4rem]"
                >
                    Setiap posko terlihat, setiap bantuan{' '}
                    <em className="text-[#0f766e] italic">sampai.</em>
                </h1>
                <p className="mt-6 max-w-2xl text-base text-pretty text-[#10364a]/80 sm:text-lg">
                    Rakan Posko menghubungkan petugas posko pengungsian,
                    relawan, dan koordinator dalam satu peta kebutuhan, dan
                    tetap bekerja saat sinyal putus.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link
                        href={map()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-6 py-3.5 font-semibold text-white shadow-lg shadow-[#0f766e]/25 transition-colors hover:bg-[#0c5f59]"
                    >
                        Lihat peta posko
                        <ArrowRight aria-hidden className="size-4" />
                    </Link>
                    <Link
                        href={needsIndex()}
                        className="inline-flex items-center justify-center rounded-xl border border-[#10364a]/15 bg-white/80 px-6 py-3.5 font-semibold backdrop-blur transition-colors hover:bg-white"
                    >
                        Bantu penuhi kebutuhan
                    </Link>
                </div>
            </div>
        </section>
    );
}

function ProblemSection() {
    return (
        <section
            aria-labelledby="problem-title"
            className="grid gap-12 lg:grid-cols-[1fr_1.3fr]"
        >
            <div className="lg:sticky lg:top-28 lg:self-start">
                <SectionHeading
                    id="problem-title"
                    eyebrow="Berangkat dari banjir Aceh 2025"
                    title={
                        <>
                            Bantuan ada. Yang sering hilang adalah{' '}
                            <Em>arahnya.</Em>
                        </>
                    }
                    description="Tiga masalah yang terlihat di lapangan, dan jawaban Rakan Posko untuk masing-masing."
                />
            </div>
            <ol className="flex flex-col">
                {PROBLEMS.map((p, i) => (
                    <li
                        key={p.title}
                        className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t py-8 first:border-t-0 first:pt-0"
                    >
                        <span className="row-span-2 w-14 font-display text-5xl leading-none text-primary/70 tabular-nums">
                            0{i + 1}
                        </span>
                        <h3 className="text-xl font-semibold text-balance">
                            {p.title}
                        </h3>
                        <p className="text-muted-foreground">{p.text}</p>
                    </li>
                ))}
            </ol>
        </section>
    );
}

function HowItWorks() {
    return (
        <section aria-labelledby="how-title" className="flex flex-col gap-12">
            <SectionHeading
                id="how-title"
                align="center"
                eyebrow="Cara kerja"
                title={
                    <>
                        Dari laporan pertama sampai <Em>bantuan tiba</Em>
                    </>
                }
                description="Empat langkah yang saling menyambung. Setiap langkah langsung mengubah peta."
            />
            <div className="relative">
                <img
                    src={garisPerjalanan}
                    alt=""
                    aria-hidden
                    width={1200}
                    height={160}
                    className="pointer-events-none absolute inset-x-0 top-2 hidden w-full opacity-80 lg:block"
                />
                <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                    {STEPS.map((step, i) => (
                        <li
                            key={step.title}
                            className="flex flex-col gap-3 rounded-2xl border bg-card p-5 lg:mt-16 lg:even:mt-24"
                        >
                            <span className="flex items-center justify-between">
                                <img
                                    src={step.icon}
                                    alt=""
                                    aria-hidden
                                    width={32}
                                    height={32}
                                    className="size-11 rounded-xl bg-[#e2f3f0] p-1.5"
                                />
                                <span className="font-display text-3xl text-muted-foreground/60">
                                    {i + 1}
                                </span>
                            </span>
                            <h3 className="text-lg font-semibold">
                                {step.title}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {step.text}
                            </p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

function RolesSection({ canRegisterPosko }: { canRegisterPosko: boolean }) {
    const roles = [
        {
            image: laporanTanpaSinyal,
            who: 'Petugas posko',
            text: 'Lapor jumlah pengungsi, catat stok, dan konfirmasi bantuan yang datang, dari satu aplikasi di HP.',
            cta: 'Buka aplikasi posko',
            href: poskoApp().url,
        },
        {
            image: serahTerima,
            who: 'Relawan & donatur',
            text: 'Lihat barang yang benar-benar kurang, klaim yang bisa Anda kirim, lalu pantau sampai posko menerimanya.',
            cta: 'Lihat kebutuhan',
            href: needsIndex().url,
        },
        {
            image: koordinasiPeta,
            who: 'Koordinator wilayah',
            text: 'Pantau posko kritis dan yang lama tidak melapor, hubungi petugasnya, dan verifikasi posko baru.',
            cta: 'Masuk sebagai koordinator',
            href: login().url,
        },
    ];

    return (
        <section aria-labelledby="roles-title" className="flex flex-col gap-12">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <SectionHeading
                    id="roles-title"
                    eyebrow="Untuk siapa"
                    title={
                        <>
                            Satu peta, <Em>tiga peran</Em>
                        </>
                    }
                />
                {canRegisterPosko && (
                    <Link
                        href={poskoCreate()}
                        className="inline-flex w-fit items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
                    >
                        <MapPinPlus aria-hidden className="size-4" />
                        Posko Anda belum ada? Daftarkan
                    </Link>
                )}
            </div>
            <ul className="grid gap-5 md:grid-cols-3">
                {roles.map((role) => (
                    <li
                        key={role.who}
                        className="group flex flex-col overflow-hidden rounded-2xl border bg-card"
                    >
                        <div className="bg-[#eef3e8] px-6 pt-6 dark:bg-[#17374a]">
                            <img
                                src={role.image}
                                alt=""
                                aria-hidden
                                width={960}
                                height={720}
                                loading="lazy"
                                className="mx-auto aspect-[4/3] w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-6">
                            <h3 className="font-display text-3xl">
                                {role.who}
                            </h3>
                            <p className="flex-1 text-muted-foreground">
                                {role.text}
                            </p>
                            <Link
                                href={role.href}
                                className="inline-flex w-fit items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
                            >
                                {role.cta}
                                <ArrowUpRight aria-hidden className="size-4" />
                            </Link>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function UrgentNeeds({
    urgent,
    canClaim,
    activePledges,
    received,
}: {
    urgent: NeedRow[];
    canClaim: boolean;
    activePledges: number;
    received: number;
}) {
    return (
        <section
            aria-labelledby="urgent-title"
            className="flex flex-col gap-10"
        >
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <SectionHeading
                    id="urgent-title"
                    eyebrow="Dibutuhkan sekarang"
                    title={
                        <>
                            Barang yang paling <Em>ditunggu</Em> posko
                        </>
                    }
                    description={`${formatNumber(activePledges)} kiriman relawan sedang berjalan · ${formatNumber(received)} bantuan diterima posko dalam 24 jam terakhir.`}
                />
                <Link
                    href={needsIndex()}
                    className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                    Semua kebutuhan
                    <ArrowRight aria-hidden className="size-4" />
                </Link>
            </div>

            {urgent.length === 0 ? (
                <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
                    Semua kebutuhan posko sedang tercukupi.
                </p>
            ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {urgent.map((need) => (
                        <li
                            key={need.id}
                            className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5"
                        >
                            <div className="flex items-start gap-3">
                                <ItemIcon
                                    code={need.item.code}
                                    className="size-12 rounded-xl"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">
                                        {need.item.name}
                                    </p>
                                    <Link
                                        href={poskoShow(need.posko.id)}
                                        className="block truncate text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                                    >
                                        {need.posko.name}
                                    </Link>
                                </div>
                                <StatusBadge
                                    status={need.posko.status}
                                    size="sm"
                                    className="shrink-0"
                                />
                            </div>
                            <div className="flex items-end justify-between gap-3">
                                <p>
                                    <span className="block text-xs text-muted-foreground">
                                        Masih kurang
                                    </span>
                                    <span className="font-display text-3xl leading-none text-red-800 dark:text-red-400">
                                        {formatQty(
                                            need.shortage_qty,
                                            need.item.unit,
                                        )}
                                    </span>
                                </p>
                                <ClaimDialog
                                    target={need}
                                    canClaim={canClaim}
                                    label="Bantu"
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
