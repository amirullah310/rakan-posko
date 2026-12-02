import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Screen } from '../components/screen';
import { useToast } from '../components/toast';
import { db } from '../db';
import type { IncomingPledge, LocalItem } from '../db';
import { fieldErrors, makeConfirmSchema } from '../schemas';
import { syncNow } from '../sync';

interface Props {
    onBack: () => void;
}

function formatQty(value: number): string {
    return value.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

/**
 * Bantuan yang sedang menuju posko (dari bootstrap terakhir) + konfirmasi
 * diterima yang bisa dilakukan tanpa sinyal (PRD F1.7).
 */
export function IncomingAidScreen({ onBack }: Props) {
    const pledges = useLiveQuery(() => db.incomingPledges.toArray(), []);
    const items = useLiveQuery(() => db.items.toArray(), []) ?? [];
    const confirmations =
        useLiveQuery(() => db.pledgeConfirmations.toArray(), []) ?? [];

    if (pledges === undefined) {
        return (
            <Screen title="Bantuan Masuk" onBack={onBack}>
                <p className="text-gray-700">Memuat…</p>
            </Screen>
        );
    }

    return (
        <Screen title="Bantuan Masuk" onBack={onBack}>
            <p className="text-gray-700">
                Bantuan yang dijanjikan relawan untuk posko ini. Konfirmasi saat
                barang sudah sampai — bisa tanpa sinyal.
            </p>

            {pledges.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed border-gray-300 p-4 text-gray-700">
                    Belum ada bantuan dalam perjalanan.
                </p>
            ) : null}

            {pledges.map((pledge) => (
                <PledgeCard
                    key={pledge.uuid}
                    pledge={pledge}
                    item={items.find((i) => i.id === pledge.item_id)}
                    confirmation={confirmations.find(
                        (c) =>
                            c.pledge_uuid === pledge.uuid &&
                            c.state !== 'failed',
                    )}
                />
            ))}
        </Screen>
    );
}

function PledgeCard({
    pledge,
    item,
    confirmation,
}: {
    pledge: IncomingPledge;
    item: LocalItem | undefined;
    confirmation: { received_qty: number; state: string } | undefined;
}) {
    const [open, setOpen] = useState(false);
    const unit = item?.unit ?? '';

    return (
        <article className="flex flex-col gap-2 rounded-2xl border-2 border-gray-200 p-4">
            <h2 className="text-lg font-bold">
                {formatQty(pledge.qty)} {unit} {item?.name}
            </h2>
            <p className="text-gray-700">Dari {pledge.volunteer_name}</p>
            <p className="text-sm text-gray-700">
                {pledge.status === 'dikirim'
                    ? 'Sedang dikirim'
                    : 'Dijanjikan, belum dikirim'}
                {pledge.eta
                    ? ` · perkiraan tiba ${new Date(pledge.eta).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}`
                    : ''}
            </p>

            {confirmation ? (
                <p
                    className="rounded-xl bg-green-50 px-3 py-2 font-semibold text-green-800"
                    role="status"
                >
                    ✓ Diterima {formatQty(confirmation.received_qty)} {unit}
                    {confirmation.state === 'pending'
                        ? ' — menunggu sinyal'
                        : ' — terkirim'}
                </p>
            ) : open ? (
                <ConfirmForm
                    pledge={pledge}
                    unit={unit}
                    onCancel={() => setOpen(false)}
                />
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="h-14 rounded-xl bg-primary text-lg font-bold text-white active:opacity-80"
                >
                    Konfirmasi Diterima
                </button>
            )}
        </article>
    );
}

function ConfirmForm({
    pledge,
    unit,
    onCancel,
}: {
    pledge: IncomingPledge;
    unit: string;
    onCancel: () => void;
}) {
    const [qty, setQty] = useState(String(pledge.qty));
    const [error, setError] = useState<string | null>(null);
    const toast = useToast();

    async function save(): Promise<void> {
        const parsed = makeConfirmSchema(pledge.qty).safeParse({
            received_qty:
                qty === '' ? Number.NaN : Number(qty.replace(',', '.')),
        });

        if (!parsed.success) {
            setError(fieldErrors(parsed.error).received_qty ?? null);

            return;
        }

        await db.pledgeConfirmations.add({
            uuid: crypto.randomUUID(),
            pledge_uuid: pledge.uuid,
            received_qty: parsed.data.received_qty,
            recorded_at: new Date().toISOString(),
            state: 'pending',
            attempts: 0,
        });

        toast(
            'Tersimpan di HP. Akan dikirim otomatis saat ada sinyal.',
            'success',
        );
        void syncNow(true);
    }

    const inputId = `received-${pledge.uuid}`;

    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={inputId} className="font-semibold">
                Jumlah yang diterima ({unit})
            </label>
            <input
                id={inputId}
                type="number"
                inputMode="decimal"
                min={0}
                max={pledge.qty}
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                className={`h-14 rounded-xl border-2 px-3 text-xl font-bold ${
                    error ? 'border-status-merah' : 'border-gray-300'
                }`}
            />
            {error ? (
                <span
                    id={`${inputId}-error`}
                    className="text-sm font-medium text-red-700"
                >
                    {error}
                </span>
            ) : (
                <span className="text-sm text-gray-600">
                    Ubah jika yang datang lebih sedikit dari yang dijanjikan.
                </span>
            )}
            <div className="grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="h-14 rounded-xl border-2 border-gray-300 text-lg font-bold text-gray-800"
                >
                    Batal
                </button>
                <button
                    type="button"
                    onClick={() => void save()}
                    className="h-14 rounded-xl bg-primary text-lg font-bold text-white active:opacity-80"
                >
                    Simpan
                </button>
            </div>
        </div>
    );
}
