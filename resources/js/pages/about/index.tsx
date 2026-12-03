import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { ItemIcon } from '@/components/item-icon';
import { MARKER_IMAGES } from '@/components/map/marker-icons';
import { StatusBadge } from '@/components/posko/status-badge';
import { formatNumber } from '@/lib/format';
import { POSKO_STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';
import { map } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate } from '@/routes/poskos';
import type { ItemPriority, PoskoStatus } from '@/types/domain';
import diklaim from '../../../images/ikon/operasional/diklaim.svg';
import diterima from '../../../images/ikon/operasional/diterima.svg';
import kebutuhan from '../../../images/ikon/operasional/kebutuhan.svg';
import laporanHarian from '../../../images/ikon/operasional/laporan-harian.svg';
import laporanTanpaSinyal from '../../../images/ilustrasi/laporan-tanpa-sinyal.webp';
import layananInklusif from '../../../images/ilustrasi/layanan-inklusif.webp';
import pengirimanRelawan from '../../../images/ilustrasi/pengiriman-relawan.webp';
import poskoTepiSungai from '../../../images/latar/posko-tepi-sungai.webp';
import kakiBukit from '../../../images/ornamen/kaki-bukit.svg';

interface ItemStandard {
    id: number;
    code: string;
    name: string;
    unit: string;
    rate: number;
    basis: string;
    daily: boolean;
    priority: ItemPriority;
    source_note: string | null;
    is_assumption: boolean;
}

const PROBLEMS: {
    code: string;
    problem: string;
    detail: string;
    solution: string;
    /** Ilustrasi dari paket aset visual tim. */
    image: string;
}[] = [
    {
        code: 'Masalah 1',
        problem: 'Bantuan ada, tetapi tidak sampai',
        detail: 'Bantuan menumpuk di titik yang mudah dijangkau, sementara posko lain kekurangan.',
        solution:
            'Peta publik menampilkan kekurangan setiap posko. Bantuan yang sudah diklaim relawan langsung dikurangkan, sehingga posko yang sama tidak dibanjiri kiriman.',
        image: pengirimanRelawan,
    },
    {
        code: 'Masalah 2',
        problem: 'Kebutuhan kelompok rentan tidak terhitung',
        detail: 'Pendataan per kepala keluarga tidak memperlihatkan berapa bayi, balita, ibu hamil, dan lansia di posko.',
        solution:
            'Petugas melaporkan jumlah pengungsi per kategori. Kebutuhan seperti popok dan makanan pendamping ASI dihitung dari jumlah bayi dan balita, bukan ditebak.',
        image: layananInklusif,
    },
    {
        code: 'Masalah 3',
        problem: 'Aplikasi mati saat sinyal mati',
        detail: 'Saat banjir, listrik dan jaringan seluler bisa putus berhari-hari. Formulir online tidak bisa dikirim.',
        solution:
            'Aplikasi posko tetap bisa dipakai tanpa sinyal. Laporan disimpan di HP dan terkirim otomatis begitu sinyal kembali, tanpa data ganda.',
        image: laporanTanpaSinyal,
    },
];

const STEPS: { title: string; text: string; icon: string }[] = [
    {
        title: 'Petugas melapor dari HP',
        text: 'Jumlah pengungsi dan stok barang, tetap bisa walau tanpa sinyal.',
        icon: laporanHarian,
    },
    {
        title: 'Server menghitung kekurangan',
        text: 'Kebutuhan 3 hari dikurangi stok dan bantuan yang sedang dikirim. Posko diberi status.',
        icon: kebutuhan,
    },
    {
        title: 'Relawan mengklaim barang',
        text: 'Relawan memilih barang yang kurang dan mencatat kirimannya. Kekurangan langsung berkurang.',
        icon: diklaim,
    },
    {
        title: 'Posko mengonfirmasi',
        text: 'Petugas menandai bantuan diterima. Stok bertambah dan status posko diperbarui.',
        icon: diterima,
    },
];

const STATUS_ORDER: PoskoStatus[] = [
    'merah',
    'kuning',
    'hijau',
    'tidak_melapor',
    'belum_terverifikasi',
];

const PRIORITY_LABEL: Record<ItemPriority, string> = {
    tinggi: 'Prioritas tinggi',
    sedang: 'Prioritas sedang',
    rendah: 'Prioritas rendah',
};

/** Halaman Tentang (PRD §5 F0): masalah, solusi, arti nama, standar kebutuhan. */
export default function About({ items }: { items: ItemStandard[] }) {
    return (
        <>
            <Head title="Tentang" />

            <div className="mx-auto flex w-full max-w-4xl flex-col gap-12 px-4 py-8">
                <header className="flex flex-col gap-4">
                    <img
                        src={poskoTepiSungai}
                        alt="Ilustrasi posko bantuan di tepi sungai: relawan menerima kardus bantuan di depan tenda, dengan rumah panggung Aceh di belakangnya"
                        width={1600}
                        height={800}
                        className="aspect-[2/1] w-full rounded-xl object-cover object-right sm:aspect-[5/2]"
                    />
                    <p className="text-sm font-medium text-primary">
                        Tentang aplikasi
                    </p>
                    <h1 className="font-display text-5xl leading-none sm:text-6xl">
                        Rakan Posko
                    </h1>
                    <p className="text-lg">
                        <strong>Rakan</strong> dalam bahasa Aceh berarti{' '}
                        <strong>kawan</strong>. Rakan Posko adalah kawan bagi
                        posko pengungsian: membantu petugas melaporkan kebutuhan
                        walau tanpa sinyal, dan membantu relawan mengirim
                        bantuan ke posko yang paling membutuhkan.
                    </p>
                    <p className="text-muted-foreground">
                        Dibuat untuk koordinasi kebutuhan posko saat bencana,
                        berangkat dari pengalaman banjir Aceh akhir 2025.
                    </p>

                    <DemoDataNotice />
                </header>

                <Section title="Masalah yang ingin diselesaikan">
                    <ol className="grid gap-4 md:grid-cols-3">
                        {PROBLEMS.map((p) => (
                            <li
                                key={p.code}
                                className="flex flex-col gap-3 overflow-hidden rounded-lg border p-4 pt-0"
                            >
                                <img
                                    src={p.image}
                                    alt=""
                                    aria-hidden
                                    width={960}
                                    height={640}
                                    loading="lazy"
                                    className="-mx-4 aspect-[3/2] w-[calc(100%+2rem)] max-w-none bg-[#eef3e8] object-contain"
                                />
                                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    {p.code}
                                </p>
                                <h3 className="font-semibold">{p.problem}</h3>
                                <p className="text-sm text-muted-foreground">
                                    {p.detail}
                                </p>
                                <div className="mt-auto border-t pt-3 text-sm">
                                    <p>
                                        <span className="font-semibold">
                                            Solusi:{' '}
                                        </span>
                                        {p.solution}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </Section>

                <Section title="Cara kerja">
                    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {STEPS.map((step, i) => (
                            <li
                                key={step.title}
                                className="flex flex-col gap-2 rounded-lg bg-muted/50 p-4"
                            >
                                <span className="flex items-center gap-2 text-sm font-semibold">
                                    <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                        {i + 1}
                                    </span>
                                    <img
                                        src={step.icon}
                                        alt=""
                                        aria-hidden
                                        width={32}
                                        height={32}
                                        className="size-8"
                                    />
                                </span>
                                <h3 className="font-semibold">{step.title}</h3>
                                <p className="text-sm text-muted-foreground">
                                    {step.text}
                                </p>
                            </li>
                        ))}
                    </ol>
                </Section>

                <Section title="Arti status posko">
                    <ul className="flex flex-col divide-y rounded-lg border">
                        {STATUS_ORDER.map((status) => (
                            <li
                                key={status}
                                className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:gap-4"
                            >
                                <span className="flex items-center gap-2 sm:w-56 sm:shrink-0">
                                    <img
                                        src={MARKER_IMAGES[status]}
                                        alt=""
                                        aria-hidden
                                        width={24}
                                        height={30}
                                        className="h-[30px] w-6"
                                    />
                                    <StatusBadge status={status} />
                                </span>
                                <span className="text-sm">
                                    {POSKO_STATUS[status].description}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <p className="text-sm text-muted-foreground">
                        &quot;Kebutuhan utama&quot; adalah barang berprioritas
                        tinggi yang dipakai setiap hari (air, beras, makanan
                        pendamping ASI, popok). Bantuan yang sedang dikirim ikut
                        dihitung, agar posko yang bantuannya dalam perjalanan
                        tidak terus tampil kritis.
                    </p>
                </Section>

                <Section
                    title="Standar kebutuhan yang dipakai"
                    description="Kebutuhan = jumlah orang × standar per orang. Barang harian dihitung untuk 3 hari ke depan."
                >
                    <ItemStandards items={items} />
                    <p className="flex gap-2 text-sm text-muted-foreground">
                        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                        Susu formula sengaja tidak dimasukkan: pedoman pemberian
                        makan bayi saat darurat menganjurkan perlindungan ASI
                        dan tidak membagikan susu formula tanpa penilaian tenaga
                        kesehatan.
                    </p>
                </Section>

                <Section title="Tim pembuat">
                    <p>
                        Tim <strong>KomitPNL</strong>, Politeknik Negeri
                        Lhokseumawe. Karya untuk IT Competition 2026 cabang Web
                        Development, subtema Pelayanan Publik.
                    </p>
                </Section>

                <nav
                    aria-label="Mulai"
                    className="flex flex-col gap-2 border-t pt-6 sm:flex-row"
                >
                    <CtaLink href={map().url} primary>
                        Lihat peta posko
                    </CtaLink>
                    <CtaLink href={needsIndex().url}>Lihat kebutuhan</CtaLink>
                    <CtaLink href={poskoCreate().url}>Daftarkan posko</CtaLink>
                </nav>
            </div>
            <img
                src={kakiBukit}
                alt=""
                aria-hidden
                width={1200}
                height={160}
                className="mt-4 h-16 w-full object-cover object-bottom sm:h-24"
            />
        </>
    );
}

/** Wajib tampil: posko, angka, dan nama di aplikasi ini adalah contoh, bukan data nyata. */
function DemoDataNotice() {
    return (
        <aside
            aria-label="Catatan data contoh"
            className="flex gap-3 rounded-lg border border-status-kuning bg-amber-50 p-4 text-amber-950"
        >
            <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div className="flex flex-col gap-1 text-sm">
                <p className="font-semibold">
                    Data di aplikasi ini adalah contoh
                </p>
                <p>
                    Nama posko dan gampong (mis. &quot;Gampong Contoh 1&quot;),
                    titik di peta, jumlah pengungsi, stok, klaim, dan akun yang
                    tampil adalah data fiktif untuk demonstrasi, bukan kondisi
                    posko sungguhan. Nama kabupaten dan kecamatan memakai
                    wilayah sebenarnya di sekitar Lhokseumawe dan Aceh Utara
                    agar mudah dibayangkan; titiknya hanya perkiraan kasar.
                </p>
            </div>
        </aside>
    );
}

function ItemStandards({ items }: { items: ItemStandard[] }) {
    return (
        <ul className="grid gap-2 sm:grid-cols-2">
            {items.map((item) => (
                <li
                    key={item.id}
                    className="flex flex-col gap-1 rounded-lg border p-3"
                >
                    <div className="flex items-start justify-between gap-2">
                        <span className="flex items-center gap-2 font-semibold">
                            <ItemIcon code={item.code} className="size-8" />
                            {item.name}
                        </span>
                        <span className="text-xs whitespace-nowrap text-muted-foreground">
                            {PRIORITY_LABEL[item.priority]}
                        </span>
                    </div>
                    <p className="text-sm">{describeRate(item)}</p>
                    <p
                        className={cn(
                            'text-xs',
                            item.is_assumption
                                ? 'text-amber-900'
                                : 'text-muted-foreground',
                        )}
                    >
                        {item.is_assumption && (
                            <span className="mr-1 rounded border border-status-kuning bg-amber-50 px-1 font-semibold">
                                Perkiraan
                            </span>
                        )}
                        {sourceText(item)}
                    </p>
                </li>
            ))}
        </ul>
    );
}

/** "15 liter per orang per hari" / "1 lembar per 5 orang". */
function describeRate(item: ItemStandard): string {
    const who = item.basis === 'semua pengungsi' ? 'orang' : item.basis;
    // "1 per N orang" hanya jika N bulat (0,2 → per 5), selain itu tulis apa adanya (0,4 kg)
    const perPeople = 1 / item.rate;
    const per =
        item.rate < 1 && Number.isInteger(Math.round(perPeople * 1e6) / 1e6)
            ? `1 ${item.unit} per ${formatNumber(Math.round(perPeople))} ${who}`
            : `${formatNumber(item.rate)} ${item.unit} per ${who}`;

    return item.daily ? `${per} per hari` : `${per} (sekali bagi)`;
}

/** Label "Perkiraan" sudah tampil, jadi awalan "ASUMSI —" dari katalog tidak diulang. */
function sourceText(item: ItemStandard): string {
    const note = (item.source_note ?? '')
        .replace(/^ASUMSI\s*(—\s*)?/, '')
        .replace(/^\((.*)\)$/, '$1')
        .trim();

    if (note !== '') {
        return note.charAt(0).toUpperCase() + note.slice(1);
    }

    return item.is_assumption
        ? 'Belum ada rujukan resmi; perlu divalidasi tim.'
        : 'Sumber belum dicatat.';
}

function Section({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <section className="flex flex-col gap-4">
            <div>
                <h2 className="font-display text-3xl sm:text-4xl">{title}</h2>
                {description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </section>
    );
}

function CtaLink({
    href,
    primary = false,
    children,
}: {
    href: string;
    primary?: boolean;
    children: ReactNode;
}) {
    return (
        <Link
            href={href}
            className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-md px-4 py-2.5 text-sm font-medium',
                primary
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border hover:bg-accent',
            )}
        >
            {children}
            {primary && <ArrowRight aria-hidden className="size-4" />}
        </Link>
    );
}
