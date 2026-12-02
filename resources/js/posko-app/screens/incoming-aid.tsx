import { useLiveQuery } from 'dexie-react-hooks';
import { Screen } from '../components/screen';
import { db } from '../db';

interface Props {
    onBack: () => void;
}

/**
 * Bantuan yang sedang menuju posko (dari bootstrap terakhir).
 * Tombol "Konfirmasi Diterima" ditambahkan di T2.4 (PRD F1.7).
 */
export function IncomingAidScreen({ onBack }: Props) {
    const pledges = useLiveQuery(() => db.incomingPledges.toArray(), []) ?? [];
    const items = useLiveQuery(() => db.items.toArray(), []) ?? [];

    return (
        <Screen title="Bantuan Masuk" onBack={onBack}>
            {pledges.length === 0 ? (
                <p className="text-gray-700">
                    Belum ada bantuan dalam perjalanan.
                </p>
            ) : null}

            {pledges.map((pledge) => {
                const item = items.find((i) => i.id === pledge.item_id);

                return (
                    <article
                        key={pledge.uuid}
                        className="flex flex-col gap-1 rounded-2xl border-2 border-gray-200 p-4"
                    >
                        <h2 className="text-lg font-bold">
                            {pledge.qty.toLocaleString('id-ID')} {item?.unit}{' '}
                            {item?.name}
                        </h2>
                        <p className="text-gray-700">
                            Dari {pledge.volunteer_name}
                        </p>
                        <p className="text-sm text-gray-700">
                            {pledge.status === 'dikirim'
                                ? 'Sedang dikirim'
                                : 'Dijanjikan, belum dikirim'}
                            {pledge.eta
                                ? ` · perkiraan tiba ${new Date(pledge.eta).toLocaleString('id-ID')}`
                                : ''}
                        </p>
                    </article>
                );
            })}
        </Screen>
    );
}
