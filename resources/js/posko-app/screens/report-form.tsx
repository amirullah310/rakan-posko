import { useEffect, useState } from 'react';
import { BigNumberInput } from '../components/big-number-input';
import { Screen, StickyAction } from '../components/screen';
import { useToast } from '../components/toast';
import { db } from '../db';
import { latestReport } from '../local-data';
import { DISABILITY_ICON } from '@/lib/refugees';
import { fieldErrors, REFUGEE_FIELDS, reportSchema } from '../schemas';
import type { ReportInput } from '../schemas';
import { syncNow } from '../sync';

interface Props {
    poskoId: number;
    /** Nilai awal saat memperbaiki laporan yang ditolak server. */
    initial?: ReportInput;
    /** uuid laporan gagal yang diganti oleh laporan baru ini. */
    replaces?: string;
    onDone: () => void;
}

const EMPTY: ReportInput = {
    dewasa: 0,
    anak: 0,
    balita: 0,
    bayi: 0,
    ibu_hamil: 0,
    lansia: 0,
    disabilitas: 0,
    note: '',
};

/**
 * Lapor komposisi pengungsi (PRD F1.3). Bekerja offline: data disimpan ke
 * IndexedDB sebagai "pending" lalu dikirim otomatis saat ada sinyal.
 */
export function ReportFormScreen({
    poskoId,
    initial,
    replaces,
    onDone,
}: Props) {
    const [values, setValues] = useState<ReportInput>(initial ?? EMPTY);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [prefilledFrom, setPrefilledFrom] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const toast = useToast();

    // Isi dengan laporan terakhir agar petugas cukup mengubah angka yang berubah (AC4)
    useEffect(() => {
        if (initial) {
            return;
        }

        void latestReport().then((last) => {
            if (last) {
                setValues({
                    dewasa: last.dewasa,
                    anak: last.anak,
                    balita: last.balita,
                    bayi: last.bayi,
                    ibu_hamil: last.ibu_hamil,
                    lansia: last.lansia,
                    disabilitas: last.disabilitas,
                    note: '',
                });
                setPrefilledFrom(last.recorded_at);
            }
        });
    }, [initial]);

    const total =
        values.dewasa +
        values.anak +
        values.balita +
        values.bayi +
        values.ibu_hamil +
        values.lansia;

    const set = (key: keyof ReportInput) => (value: number) =>
        setValues((v) => ({ ...v, [key]: value }));

    async function save(): Promise<void> {
        const parsed = reportSchema.safeParse(values);

        if (!parsed.success) {
            setErrors(fieldErrors(parsed.error));

            return;
        }

        setSaving(true);
        setErrors({});

        await db.transaction('rw', db.reports, async () => {
            await db.reports.add({
                uuid: crypto.randomUUID(),
                posko_id: poskoId,
                ...parsed.data,
                note:
                    parsed.data.note.trim() === ''
                        ? null
                        : parsed.data.note.trim(),
                recorded_at: new Date().toISOString(),
                state: 'pending',
                attempts: 0,
            });

            if (replaces) {
                await db.reports.delete(replaces);
            }
        });

        toast(
            'Tersimpan di HP. Akan dikirim otomatis saat ada sinyal.',
            'success',
        );
        void syncNow(true);
        onDone();
    }

    return (
        <Screen title="Lapor Pengungsi" onBack={onDone}>
            {prefilledFrom ? (
                <p className="rounded-xl bg-gray-100 p-3 text-sm text-gray-800">
                    Angka diisi dari laporan terakhir. Ubah yang berubah saja.
                </p>
            ) : null}

            <div className="flex flex-col gap-4">
                {REFUGEE_FIELDS.map((field) => (
                    <BigNumberInput
                        key={field.key}
                        id={`report-${field.key}`}
                        label={field.label}
                        hint={field.hint}
                        icon={field.icon}
                        value={values[field.key]}
                        onChange={set(field.key)}
                        error={errors[field.key]}
                    />
                ))}

                <hr />

                <BigNumberInput
                    id="report-disabilitas"
                    label="Penyandang disabilitas"
                    hint="Sudah termasuk di kategori di atas"
                    icon={DISABILITY_ICON}
                    value={values.disabilitas}
                    onChange={set('disabilitas')}
                    error={errors.disabilitas}
                />

                <label className="flex flex-col gap-1">
                    <span className="font-semibold">Catatan (opsional)</span>
                    <textarea
                        rows={3}
                        maxLength={500}
                        value={values.note}
                        onChange={(e) =>
                            setValues((v) => ({ ...v, note: e.target.value }))
                        }
                        className="rounded-xl border-2 border-gray-300 p-3"
                        placeholder="Mis. ada 2 lansia sakit"
                    />
                    {errors.note ? (
                        <span className="text-sm text-red-700">
                            {errors.note}
                        </span>
                    ) : null}
                </label>
            </div>

            <StickyAction>
                <p className="mb-2 text-center text-lg">
                    Total pengungsi:{' '}
                    <strong data-testid="report-total">
                        {total.toLocaleString('id-ID')}
                    </strong>
                </p>
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => void save()}
                    className="h-14 w-full rounded-xl bg-primary text-lg font-bold text-white disabled:opacity-60"
                >
                    Simpan
                </button>
            </StickyAction>
        </Screen>
    );
}
