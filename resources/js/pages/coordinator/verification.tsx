import { Head, router } from '@inertiajs/react';
import verifikasiIcon from '../../../images/gotong-royong/ikon/koordinasi/cap-verifikasi.svg';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatNumber, formatRelative } from '@/lib/format';
import { verification } from '@/routes/coordinator';
import { reject, verify } from '@/routes/coordinator/poskos';

interface PendingPosko {
    id: number;
    name: string;
    kabupaten: string;
    kecamatan: string;
    gampong: string;
    address_note: string | null;
    lat: number;
    lng: number;
    total_refugees: number;
    created_at: string | null;
    petugas: { name: string; phone: string | null; email: string } | null;
}

/** Verifikasi posko baru (PRD F5.2). Posko yang belum diverifikasi tidak tampil publik. */
export default function Verification({ pending }: { pending: PendingPosko[] }) {
    return (
        <>
            <Head title="Verifikasi posko" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <header>
                    <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                        Verifikasi posko
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Periksa data dan hubungi pengaju bila perlu. Posko baru
                        tampil di peta publik setelah diverifikasi.
                    </p>
                </header>

                {pending.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center">
                        <img
                            src={verifikasiIcon}
                            alt=""
                            aria-hidden
                            width={32}
                            height={32}
                            className="size-12"
                        />
                        <p className="font-medium">
                            Tidak ada posko yang menunggu verifikasi.
                        </p>
                    </div>
                ) : (
                    <ul className="grid gap-3 lg:grid-cols-2">
                        {pending.map((posko) => (
                            <PendingCard key={posko.id} posko={posko} />
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

Verification.layout = {
    breadcrumbs: [{ title: 'Verifikasi posko', href: verification() }],
};

function PendingCard({ posko }: { posko: PendingPosko }) {
    const [busy, setBusy] = useState(false);
    const options = {
        preserveScroll: true,
        onStart: () => setBusy(true),
        onFinish: () => setBusy(false),
    };
    const osmUrl = `https://www.openstreetmap.org/?mlat=${posko.lat}&mlon=${posko.lng}#map=16/${posko.lat}/${posko.lng}`;

    return (
        <li className="flex flex-col gap-3 rounded-lg border p-4">
            <div>
                <p className="text-lg font-semibold">{posko.name}</p>
                <p
                    className="text-xs text-muted-foreground"
                    title={formatDateTime(posko.created_at)}
                >
                    Diajukan {formatRelative(posko.created_at)}
                </p>
            </div>

            <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                    <dt className="text-muted-foreground">Lokasi</dt>
                    <dd className="flex items-start gap-1">
                        <MapPin
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0"
                        />
                        <span>
                            {posko.gampong}, Kec. {posko.kecamatan},{' '}
                            {posko.kabupaten}
                            {posko.address_note && (
                                <>
                                    <br />
                                    {posko.address_note}
                                </>
                            )}
                        </span>
                    </dd>
                    <a
                        href={osmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
                    >
                        Lihat titik di peta
                        <ExternalLink aria-hidden className="size-3.5" />
                    </a>
                </div>
                <div>
                    <dt className="text-muted-foreground">Pengaju</dt>
                    <dd>
                        {posko.petugas ? (
                            <>
                                {posko.petugas.name}
                                <br />
                                <span className="text-muted-foreground">
                                    {posko.petugas.email}
                                </span>
                                {posko.petugas.phone && (
                                    <a
                                        href={`tel:${posko.petugas.phone}`}
                                        className="mt-1 flex w-fit items-center gap-1 font-medium text-primary"
                                    >
                                        <Phone
                                            aria-hidden
                                            className="size-3.5"
                                        />
                                        {posko.petugas.phone}
                                    </a>
                                )}
                            </>
                        ) : (
                            '-'
                        )}
                    </dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">
                        Jumlah pengungsi awal
                    </dt>
                    <dd>{formatNumber(posko.total_refugees)} jiwa</dd>
                </div>
            </dl>

            <div className="flex flex-wrap gap-2">
                <Button
                    disabled={busy}
                    onClick={() =>
                        router.patch(verify(posko.id).url, {}, options)
                    }
                >
                    Verifikasi
                </Button>
                <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                        if (
                            window.confirm(
                                `Tolak ${posko.name}? Posko tidak akan tampil di peta.`,
                            )
                        ) {
                            router.patch(reject(posko.id).url, {}, options);
                        }
                    }}
                >
                    Tolak
                </Button>
            </div>
        </li>
    );
}
