import { Head, useForm } from '@inertiajs/react';
import poskoKeliling from '../../../images/gotong-royong/vinyet/daftar-posko.webp';
import { Info } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import InputError from '@/components/input-error';
import { LocationPicker } from '@/components/map/location-picker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { formatNumber } from '@/lib/format';
import { REFUGEE_FIELDS } from '@/lib/refugees';
import type { RefugeeKey } from '@/lib/refugees';
import { store } from '@/routes/poskos';

interface Props {
    /** Akun belum punya nomor HP → wajib diisi agar koordinator bisa menghubungi. */
    needsPhone: boolean;
}

type CountKey = RefugeeKey | 'disabilitas';

type FormData = {
    name: string;
    kabupaten: string;
    kecamatan: string;
    gampong: string;
    address_note: string;
    lat: number | null;
    lng: number | null;
    phone: string;
} & Record<CountKey, string>;

const EMPTY_COUNTS = Object.fromEntries(
    [...REFUGEE_FIELDS.map((f) => f.key), 'disabilitas'].map((k) => [k, '']),
) as Record<CountKey, string>;

/** Daftarkan Posko (PRD §5 F0). Setelah dikirim, akun menjadi petugas posko ini. */
export default function PoskoCreate({ needsPhone }: Props) {
    const form = useForm<FormData>({
        name: '',
        kabupaten: '',
        kecamatan: '',
        gampong: '',
        address_note: '',
        lat: null,
        lng: null,
        phone: '',
        ...EMPTY_COUNTS,
    });
    const { data, errors } = form;

    /** Ubah satu isian dan hilangkan pesan galatnya, agar yang tersisa hanya yang belum diperbaiki. */
    const set = (
        key: Exclude<keyof FormData, 'lat' | 'lng'>,
        value: string,
    ): void => {
        form.setData(key, value);
        form.clearErrors(key);
    };

    const total = REFUGEE_FIELDS.reduce(
        (sum, f) => sum + (Number(data[f.key]) || 0),
        0,
    );

    const submit = (event: FormEvent): void => {
        event.preventDefault();
        // kolom jumlah yang dikosongkan dianggap 0
        form.transform((d) => {
            const counts = Object.fromEntries(
                Object.keys(EMPTY_COUNTS).map((k) => [
                    k,
                    d[k as CountKey] === '' ? 0 : d[k as CountKey],
                ]),
            );

            return { ...d, ...counts };
        });
        form.post(store().url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Daftarkan posko" />

            <form
                onSubmit={submit}
                className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6"
                noValidate
            >
                <header className="flex flex-col gap-2">
                    <img
                        src={poskoKeliling}
                        alt=""
                        aria-hidden
                        width={720}
                        height={480}
                        className="mx-auto w-56 sm:w-64"
                    />
                    <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                        Daftarkan posko
                    </h1>
                    <p className="text-muted-foreground">
                        Untuk posko pengungsian yang belum ada di peta. Setelah
                        dikirim, akun Anda menjadi petugas posko ini dan bisa
                        memakai aplikasi posko.
                    </p>
                    <p className="flex items-start gap-2 rounded-md border bg-muted/50 p-3 text-sm">
                        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                        Posko baru tampil di peta setelah diperiksa koordinator.
                        Koordinator mungkin menghubungi Anda lewat nomor HP.
                    </p>
                </header>

                <Section title="Identitas posko">
                    <Field
                        id="name"
                        label="Nama posko"
                        error={errors.name}
                        className="sm:col-span-2"
                    >
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => set('name', e.target.value)}
                            placeholder="mis. Posko Meunasah Baro"
                            required
                            autoFocus
                        />
                    </Field>
                    <Field
                        id="kabupaten"
                        label="Kabupaten/Kota"
                        error={errors.kabupaten}
                    >
                        <Input
                            id="kabupaten"
                            value={data.kabupaten}
                            onChange={(e) => set('kabupaten', e.target.value)}
                            placeholder="mis. Aceh Utara"
                            required
                        />
                    </Field>
                    <Field
                        id="kecamatan"
                        label="Kecamatan"
                        error={errors.kecamatan}
                    >
                        <Input
                            id="kecamatan"
                            value={data.kecamatan}
                            onChange={(e) => set('kecamatan', e.target.value)}
                            required
                        />
                    </Field>
                    <Field
                        id="gampong"
                        label="Gampong/desa"
                        error={errors.gampong}
                    >
                        <Input
                            id="gampong"
                            value={data.gampong}
                            onChange={(e) => set('gampong', e.target.value)}
                            required
                        />
                    </Field>
                    <Field
                        id="address_note"
                        label="Patokan lokasi (opsional)"
                        error={errors.address_note}
                    >
                        <Input
                            id="address_note"
                            value={data.address_note}
                            onChange={(e) =>
                                set('address_note', e.target.value)
                            }
                            placeholder="mis. Meunasah dekat sekolah"
                        />
                    </Field>
                </Section>

                <Section
                    title="Titik lokasi"
                    description="Ketuk lokasi posko di peta, atau pakai GPS HP bila Anda sedang di posko."
                    single
                >
                    <LocationPicker
                        value={
                            data.lat !== null && data.lng !== null
                                ? { lat: data.lat, lng: data.lng }
                                : null
                        }
                        onChange={(point) => {
                            form.setData((d) => ({ ...d, ...point }));
                            form.clearErrors('lat', 'lng');
                        }}
                    />
                    <InputError message={errors.lat ?? errors.lng} />
                </Section>

                <Section
                    title="Jumlah pengungsi saat ini"
                    description="Perkiraan juga boleh; bisa diperbarui nanti dari aplikasi posko. Jangan menulis nama pengungsi."
                >
                    {REFUGEE_FIELDS.map((f) => (
                        <CountField
                            key={f.key}
                            id={f.key}
                            label={f.label}
                            hint={f.hint}
                            value={data[f.key]}
                            error={errors[f.key]}
                            onChange={(v) => set(f.key, v)}
                        />
                    ))}
                    <CountField
                        id="disabilitas"
                        label="Penyandang disabilitas"
                        hint="sudah termasuk di atas"
                        value={data.disabilitas}
                        error={errors.disabilitas}
                        onChange={(v) => set('disabilitas', v)}
                    />
                    <p className="self-end text-sm font-medium sm:col-span-2">
                        Total: {formatNumber(total)} jiwa
                    </p>
                </Section>

                {needsPhone && (
                    <Section title="Kontak Anda">
                        <Field
                            id="phone"
                            label="Nomor HP/WhatsApp"
                            error={errors.phone}
                        >
                            <Input
                                id="phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                value={data.phone}
                                onChange={(e) => set('phone', e.target.value)}
                                placeholder="081234567890"
                                required
                            />
                        </Field>
                    </Section>
                )}

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Button
                        type="submit"
                        size="lg"
                        disabled={form.processing}
                        className="w-full sm:w-auto"
                    >
                        {form.processing && <Spinner />}
                        Kirim pendaftaran
                    </Button>
                    {Object.keys(errors).length > 0 && (
                        <p role="alert" className="text-sm text-destructive">
                            Periksa kembali isian yang ditandai.
                        </p>
                    )}
                </div>
            </form>
        </>
    );
}

function Section({
    title,
    description,
    single = false,
    children,
}: {
    title: string;
    description?: string;
    /** Satu kolom penuh (mis. peta) alih-alih kisi 2 kolom. */
    single?: boolean;
    children: ReactNode;
}) {
    return (
        <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-lg font-semibold">{title}</legend>
            {description && (
                <p className="-mt-3 text-sm text-muted-foreground">
                    {description}
                </p>
            )}
            <div
                className={
                    single ? 'flex flex-col gap-2' : 'grid gap-4 sm:grid-cols-2'
                }
            >
                {children}
            </div>
        </fieldset>
    );
}

function Field({
    id,
    label,
    error,
    className,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={`grid gap-2 ${className ?? ''}`}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

function CountField({
    id,
    label,
    hint,
    value,
    error,
    onChange,
}: {
    id: string;
    label: string;
    hint: string;
    value: string;
    error?: string;
    onChange: (value: string) => void;
}) {
    return (
        <Field
            id={id}
            label={hint ? `${label} (${hint})` : label}
            error={error}
        >
            <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="0"
            />
        </Field>
    );
}
