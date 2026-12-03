import { useLiveQuery } from 'dexie-react-hooks';
import { ICONS } from '../icons';
import { itemIcon } from '@/lib/item-icons';
import { useState } from 'react';
import { Screen, StickyAction } from '../components/screen';
import { useToast } from '../components/toast';
import { db } from '../db';
import { localStock } from '../local-data';
import { fieldErrors, makeStockSchema } from '../schemas';
import type { StockInput } from '../schemas';
import { syncNow } from '../sync';

interface Props {
    poskoId: number;
    initial?: Partial<StockInput>;
    replaces?: string;
    onDone: () => void;
}

function formatQty(value: number): string {
    return value.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

/**
 * Catat stok masuk / keluar (PRD F1.4). "Keluar" tidak boleh membuat stok
 * lokal negatif (AC2).
 */
export function StockFormScreen({ poskoId, initial, replaces, onDone }: Props) {
    const items =
        useLiveQuery(() => db.items.orderBy('id').toArray(), []) ?? [];
    const stock =
        useLiveQuery(() => localStock(), []) ?? new Map<number, number>();
    const [itemId, setItemId] = useState<number>(initial?.item_id ?? 0);
    const [type, setType] = useState<'masuk' | 'keluar'>(
        initial?.type ?? 'masuk',
    );
    const [qty, setQty] = useState<string>(
        initial?.qty ? String(initial.qty) : '',
    );
    const [note, setNote] = useState(initial?.note ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const toast = useToast();

    const sorted = [...items].sort((a, b) => a.sort_order - b.sort_order);
    const selected = sorted.find((item) => item.id === itemId);
    const selectedIcon = itemIcon(selected?.code);
    const current = Math.max(0, stock.get(itemId) ?? 0);

    async function save(): Promise<void> {
        const parsed = makeStockSchema(current).safeParse({
            item_id: itemId,
            type,
            qty: qty === '' ? Number.NaN : Number(qty.replace(',', '.')),
            note,
        });

        if (!parsed.success) {
            setErrors(fieldErrors(parsed.error));

            return;
        }

        await db.transaction('rw', db.stockMovements, async () => {
            await db.stockMovements.add({
                uuid: crypto.randomUUID(),
                posko_id: poskoId,
                item_id: parsed.data.item_id,
                type: parsed.data.type,
                qty: parsed.data.qty,
                note:
                    parsed.data.note.trim() === ''
                        ? null
                        : parsed.data.note.trim(),
                recorded_at: new Date().toISOString(),
                state: 'pending',
                attempts: 0,
            });

            if (replaces) {
                await db.stockMovements.delete(replaces);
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
        <Screen title="Catat Stok" onBack={onDone}>
            <fieldset className="grid grid-cols-2 gap-2">
                <legend className="mb-2 font-semibold">Jenis</legend>
                {(['masuk', 'keluar'] as const).map((option) => (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={type === option}
                        onClick={() => setType(option)}
                        className={`flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-lg font-bold ${
                            type === option
                                ? 'border-primary bg-primary text-white'
                                : 'border-gray-300 text-gray-800'
                        }`}
                    >
                        <img
                            src={
                                option === 'masuk'
                                    ? ICONS.stokMasuk
                                    : ICONS.stokKeluar
                            }
                            alt=""
                            aria-hidden
                            width={32}
                            height={32}
                            className="size-8 rounded-lg bg-white p-0.5"
                        />
                        {option === 'masuk' ? 'Masuk' : 'Keluar'}
                    </button>
                ))}
            </fieldset>

            <label className="flex flex-col gap-1">
                <span className="font-semibold">Barang</span>
                <select
                    value={itemId}
                    onChange={(e) => setItemId(Number(e.target.value))}
                    className="h-14 rounded-xl border-2 border-gray-300 bg-white px-3 text-lg"
                >
                    <option value={0}>— Pilih barang —</option>
                    {sorted.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.name} ({item.unit})
                        </option>
                    ))}
                </select>
                {errors.item_id ? (
                    <span className="text-sm text-red-700">
                        {errors.item_id}
                    </span>
                ) : null}
                {selected ? (
                    <span className="flex items-center gap-2 text-sm text-gray-700">
                        {selectedIcon ? (
                            <img
                                src={selectedIcon}
                                alt=""
                                aria-hidden
                                width={32}
                                height={32}
                                className="size-8"
                            />
                        ) : null}
                        Stok di HP saat ini:{' '}
                        <strong>
                            {formatQty(current)} {selected.unit}
                        </strong>
                    </span>
                ) : null}
            </label>

            <label className="flex flex-col gap-1">
                <span className="font-semibold">
                    Jumlah{selected ? ` (${selected.unit})` : ''}
                </span>
                <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="h-14 rounded-xl border-2 border-gray-300 px-3 text-xl font-bold"
                />
                {errors.qty ? (
                    <span className="text-sm font-medium text-red-700">
                        {errors.qty}
                    </span>
                ) : null}
            </label>

            <label className="flex flex-col gap-1">
                <span className="font-semibold">Catatan (opsional)</span>
                <input
                    type="text"
                    maxLength={255}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                        type === 'masuk'
                            ? 'Mis. dari BPBD'
                            : 'Mis. dibagikan pagi'
                    }
                    className="h-12 rounded-xl border-2 border-gray-300 px-3"
                />
            </label>

            <StickyAction>
                <button
                    type="button"
                    onClick={() => void save()}
                    className="h-14 w-full rounded-xl bg-primary text-lg font-bold text-white"
                >
                    Simpan
                </button>
            </StickyAction>
        </Screen>
    );
}
