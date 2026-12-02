import { useLiveQuery } from 'dexie-react-hooks';
import { Screen } from '../components/screen';
import { db } from '../db';
import type { OutboxReport, OutboxStockMovement } from '../db';

interface Props {
    onBack: () => void;
    onFixReport: (report: OutboxReport) => void;
    onFixStock: (movement: OutboxStockMovement) => void;
}

/**
 * Daftar "Perlu diperbaiki": data yang ditolak server (PRD F1.6 AC4).
 * Petugas bisa memperbaiki (membuat data baru) atau membuangnya.
 */
export function FailedItemsScreen({ onBack, onFixReport, onFixStock }: Props) {
    const reports =
        useLiveQuery(
            () => db.reports.where('state').equals('failed').toArray(),
            [],
        ) ?? [];
    const stock =
        useLiveQuery(
            () => db.stockMovements.where('state').equals('failed').toArray(),
            [],
        ) ?? [];
    const confirmations =
        useLiveQuery(
            () =>
                db.pledgeConfirmations
                    .where('state')
                    .equals('failed')
                    .toArray(),
            [],
        ) ?? [];
    const items = useLiveQuery(() => db.items.toArray(), []) ?? [];

    const itemName = (id: number) =>
        items.find((item) => item.id === id)?.name ?? `Barang #${id}`;
    const empty = reports.length + stock.length + confirmations.length === 0;

    return (
        <Screen title="Perlu Diperbaiki" onBack={onBack}>
            {empty ? (
                <p className="text-gray-700">
                    Tidak ada data yang perlu diperbaiki.
                </p>
            ) : null}

            {reports.map((report) => (
                <FailedCard
                    key={report.uuid}
                    title={`Laporan pengungsi — ${report.dewasa + report.anak + report.balita + report.bayi + report.ibu_hamil + report.lansia} orang`}
                    when={report.recorded_at}
                    error={report.error}
                    onFix={() => onFixReport(report)}
                    onDiscard={() => void db.reports.delete(report.uuid)}
                />
            ))}

            {stock.map((movement) => (
                <FailedCard
                    key={movement.uuid}
                    title={`Stok ${movement.type} — ${itemName(movement.item_id)} ${movement.qty}`}
                    when={movement.recorded_at}
                    error={movement.error}
                    onFix={() => onFixStock(movement)}
                    onDiscard={() =>
                        void db.stockMovements.delete(movement.uuid)
                    }
                />
            ))}

            {confirmations.map((confirmation) => (
                <FailedCard
                    key={confirmation.uuid}
                    title={`Konfirmasi bantuan — ${confirmation.received_qty}`}
                    when={confirmation.recorded_at}
                    error={confirmation.error}
                    onDiscard={() =>
                        void db.pledgeConfirmations.delete(confirmation.uuid)
                    }
                />
            ))}
        </Screen>
    );
}

interface CardProps {
    title: string;
    when: string;
    error?: string;
    onFix?: () => void;
    onDiscard: () => void;
}

function FailedCard({ title, when, error, onFix, onDiscard }: CardProps) {
    return (
        <article className="flex flex-col gap-2 rounded-2xl border-2 border-status-merah bg-red-50 p-4">
            <h2 className="font-bold text-red-900">{title}</h2>
            <p className="text-sm text-gray-700">
                Dicatat {new Date(when).toLocaleString('id-ID')}
            </p>
            <p className="font-medium text-red-800">
                {error ?? 'Ditolak server'}
            </p>
            <div className="flex gap-2">
                {onFix ? (
                    <button
                        type="button"
                        onClick={onFix}
                        className="h-12 flex-1 rounded-xl bg-primary font-semibold text-white"
                    >
                        Perbaiki
                    </button>
                ) : null}
                <button
                    type="button"
                    onClick={() => {
                        if (
                            window.confirm(
                                'Buang data ini? Data tidak akan dikirim.',
                            )
                        ) {
                            onDiscard();
                        }
                    }}
                    className="h-12 flex-1 rounded-xl border-2 border-gray-400 font-semibold text-gray-800"
                >
                    Buang
                </button>
            </div>
        </article>
    );
}
