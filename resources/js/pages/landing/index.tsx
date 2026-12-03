import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, MapPinPlus } from 'lucide-react';
import { ItemIcon } from '@/components/item-icon';
import { Faq } from '@/components/landing/faq';
import { LivePreview } from '@/components/landing/live-preview';
import type { LandingStats } from '@/components/landing/live-preview';
import { OfflineBand } from '@/components/landing/offline-band';
import { Em, SectionHeading } from '@/components/landing/section-heading';
import { JoinBand } from '@/components/landing/join-band';
import { SiteFooter } from '@/components/landing/site-footer';
import { ClaimDialog } from '@/components/pledge/claim-dialog';
import { StatusBadge } from '@/components/posko/status-badge';
import { formatNumber, formatQty } from '@/lib/format';
import { about, login, map, poskoApp } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate, show as poskoShow } from '@/routes/poskos';
import type { MapPosko, NeedRow } from '@/types/domain';
import { FieldIconsBand } from '@/components/landing/field-icons-band';
import { Sticker } from '@/components/landing/sticker';
import { fieldIcon } from '@/lib/gotong-royong';
import angkutGerobak from '../../../images/gotong-royong/adegan/angkut-gerobak.webp';
import pasangTenda from '../../../images/gotong-royong/adegan/pasang-tenda.webp';
import periksaBeras from '../../../images/gotong-royong/adegan/periksa-beras.webp';
import timbangPrioritas from '../../../images/gotong-royong/adegan/timbang-prioritas.webp';
import dermagaPagi from '../../../images/gotong-royong/panorama/dermaga-pagi.webp';
import termosNasi from '../../../images/gotong-royong/stiker/termos-nasi.webp';
import tikarTergulung from '../../../images/gotong-royong/stiker/tikar-tergulung.webp';
import menungguKabar from '../../../images/gotong-royong/vinyet/menunggu-kabar.webp';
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
        icon: fieldIcon('jalan-alternatif'),
        title: 'Bantuan menumpuk di tempat yang mudah dijangkau',
        text: 'Posko di tepi jalan besar kebanjiran kiriman, posko di ujung gampong kekurangan. Peta Rakan Posko menampilkan kekurangan setiap posko, dan barang yang sudah diklaim relawan langsung dikurangkan.',
    },
    {
        icon: fieldIcon('akses-ramp'),
        title: 'Kebutuhan kelompok rentan tidak terhitung',
        text: 'Pendataan per kepala keluarga tidak memperlihatkan berapa bayi, balita, ibu hamil, dan lansia. Di sini petugas melapor per kelompok, sehingga popok dan MPASI dihitung, bukan ditebak.',
    },
    {
        icon: fieldIcon('baterai-portabel'),
        title: 'Formulir online berhenti saat sinyal mati',
        text: 'Aplikasi petugas posko menyimpan laporan di HP dan mengirimnya otomatis begitu sinyal kembali, tanpa data ganda.',
    },
];

const STEPS = [
    {
        icon: fieldIcon('catat-waktu'),
        title: 'Petugas melapor',
        text: 'Jumlah pengungsi per kelompok & stok barang, dari HP.',
    },
    {
        icon: fieldIcon('rekap-per-posko'),
        title: 'Kekurangan dihitung',
        text: 'Kebutuhan 3 hari dikurangi stok dan kiriman di jalan.',
    },
    {
        icon: fieldIcon('label-muatan'),
        title: 'Relawan mengklaim',
        text: 'Pilih barang yang kurang; kekurangan langsung berkurang.',
    },
    {
        icon: fieldIcon('buku-serah-terima'),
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

            <div className="mx-auto w-full max-w-6xl px-4 py-28 sm:px-6">
                <ProblemSection />
            </div>

            <div className="bg-[#fff7e2] dark:bg-[#1a2450]">
                <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
                    <HowItWorks />
                </div>
            </div>

            <div className="mx-auto w-full max-w-6xl px-4 py-28 sm:px-6">
                <RolesSection canRegisterPosko={canRegisterPosko} />
            </div>

            <FieldIconsBand />

            <OfflineBand />

            <div className="mx-auto w-full max-w-6xl px-4 py-28 sm:px-6">
                <UrgentNeeds
                    urgent={urgent}
                    canClaim={canClaim}
                    activePledges={stats.active_pledges}
                    received={stats.received_last_24h}
                />
            </div>

            <JoinBand canRegisterPosko={canRegisterPosko} />

            <div className="mx-auto w-full max-w-6xl px-4 py-28 sm:px-6">
                <section
                    aria-labelledby="faq-title"
                    className="grid gap-10 lg:grid-cols-[1fr_1.4fr]"
                >
                    <div className="flex flex-col gap-8">
                        <SectionHeading
                            id="faq-title"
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
                        <img
                            src={menungguKabar}
                            alt=""
                            aria-hidden
                            width={609}
                            height={600}
                            loading="lazy"
                            className="hidden w-full max-w-64 lg:block"
                        />
                    </div>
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
            className="relative isolate -mt-16 min-h-[46rem] overflow-hidden bg-[#1e53e5] sm:-mt-[4.25rem] sm:min-h-[52rem] lg:min-h-[calc(50vw+12rem)] lg:bg-[linear-gradient(to_right,#1e53e5_0%,#1b52e8_50%,#1851ed_75%,#0d5ffc_90%,#0a70fd_100%)]"
        >
            {/* Langit kobalt polos (warna langit lukisan) menampung teks; lukisan
                ditambatkan di bawah sehingga teks tidak pernah menimpa bukit atau
                orang. Di layar lebar lukisan tampil utuh (rasio 2:1, tanpa
                terpotong); gradasi tipis berwarna langit hanya menghaluskan
                tepi atasnya lewat mask (memudar ke langit), bukan lapisan putih. */}
            <div className="absolute inset-x-0 bottom-0 -z-10 h-[25rem] sm:h-[31rem] lg:aspect-[2/1] lg:h-auto">
                <img
                    src={dermagaPagi}
                    alt="Lukisan relawan berompi pelampung menyerahkan kardus bantuan dari perahu ke warga di dermaga kayu sebuah gampong di tepi sungai"
                    width={1774}
                    height={887}
                    fetchPriority="high"
                    className="size-full [mask-image:linear-gradient(to_bottom,transparent,#000_4rem)] object-cover object-[70%_bottom] lg:object-bottom"
                />
            </div>

            <div className="mx-auto flex max-w-6xl flex-col items-start px-5 pt-24 text-white sm:px-6 sm:pt-32 lg:pt-28">
                <h1
                    id="hero-title"
                    className="max-w-3xl font-display text-[2.6rem] leading-[0.98] tracking-tight text-balance sm:text-6xl lg:text-[4.5rem]"
                >
                    Setiap posko terlihat, setiap bantuan{' '}
                    <em className="text-[#ffd049] italic">sampai.</em>
                </h1>
                <p className="mt-4 max-w-xl text-base font-medium text-pretty text-white/90 sm:mt-5 sm:text-lg">
                    Rakan Posko menghubungkan petugas posko pengungsian,
                    relawan, dan koordinator dalam satu peta kebutuhan, dan
                    tetap bekerja saat sinyal putus.
                </p>
                <div className="mt-6 flex flex-wrap gap-3 sm:mt-7">
                    <Link
                        href={map()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ffd049] px-5 py-3 font-semibold text-[#19284f] shadow-lg shadow-[#0d1a5c]/30 transition-colors hover:bg-[#ffc21a] sm:px-6 sm:py-3.5"
                    >
                        Lihat peta posko
                        <ArrowRight aria-hidden className="size-4" />
                    </Link>
                    <Link
                        href={needsIndex()}
                        className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 font-semibold text-[#19284f] transition-colors hover:bg-[#fff7e2] sm:px-6 sm:py-3.5"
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
                    title={
                        <>
                            Bantuan ada. Yang sering hilang adalah{' '}
                            <Em>arahnya.</Em>
                        </>
                    }
                    description="Tiga masalah yang terlihat di lapangan, dan jawaban Rakan Posko untuk masing-masing."
                />
                <img
                    src={periksaBeras}
                    alt="Relawan menimbang karung beras di gudang posko"
                    width={960}
                    height={720}
                    loading="lazy"
                    className="mt-8 hidden aspect-[4/3] w-full max-w-md rounded-2xl object-cover lg:block"
                />
            </div>
            <ol className="flex flex-col">
                {PROBLEMS.map((p) => (
                    <li
                        key={p.title}
                        className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t py-8 first:border-t-0 first:pt-0"
                    >
                        <img
                            src={p.icon}
                            alt=""
                            aria-hidden
                            width={56}
                            height={56}
                            className="row-span-2 size-14 rounded-2xl bg-[#fff7e2] p-2"
                        />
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
                                    className="size-11 rounded-xl bg-[#fff7e2] p-1.5"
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
            image: pasangTenda,
            alt: 'Tiga warga mendirikan tenda posko bersama',
            icon: fieldIcon('kanopi'),
            who: 'Petugas posko',
            text: 'Lapor jumlah pengungsi, catat stok, dan konfirmasi bantuan yang datang, dari satu aplikasi di HP.',
            cta: 'Buka aplikasi posko',
            href: poskoApp().url,
        },
        {
            image: angkutGerobak,
            alt: 'Relawan mendorong gerobak berisi bantuan melewati jembatan kayu',
            icon: fieldIcon('rompi-relawan'),
            who: 'Relawan & donatur',
            text: 'Lihat barang yang benar-benar kurang, klaim yang bisa Anda kirim, lalu pantau sampai posko menerimanya.',
            cta: 'Lihat kebutuhan',
            href: needsIndex().url,
        },
        {
            image: timbangPrioritas,
            alt: 'Perwakilan warga membahas prioritas kebutuhan di balai pada malam hari',
            icon: fieldIcon('radius-layanan'),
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
                        <div className="overflow-hidden">
                            <img
                                src={role.image}
                                alt={role.alt}
                                width={960}
                                height={720}
                                loading="lazy"
                                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-6">
                            <h3 className="flex items-center gap-3 font-display text-3xl">
                                <img
                                    src={role.icon}
                                    alt=""
                                    aria-hidden
                                    width={40}
                                    height={40}
                                    className="size-10 rounded-xl bg-[#fff7e2] p-1.5"
                                />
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
            className="relative isolate flex flex-col gap-10"
        >
            <Sticker
                src={termosNasi}
                width={420}
                height={398}
                className="-top-16 right-[34%] w-28 rotate-6"
            />
            <Sticker
                src={tikarTergulung}
                width={420}
                height={280}
                className="-bottom-14 -left-12 w-40 -rotate-6"
            />
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <SectionHeading
                    id="urgent-title"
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
