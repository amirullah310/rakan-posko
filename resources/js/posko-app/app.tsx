import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from './db';

/**
 * SPIKE T0.7 — bukti bahwa shell PWA terbuka offline dan data tersimpan di
 * IndexedDB. Layar sebenarnya (login, home, lapor, stok) dibuat di T1.6–T1.8.
 */
export default function App() {
    const [online, setOnline] = useState(navigator.onLine);
    const [dewasa, setDewasa] = useState(0);
    const pendingCount = useLiveQuery(
        () => db.reports.where('state').equals('pending').count(),
        [],
        0,
    );

    useEffect(() => {
        const update = () => setOnline(navigator.onLine);
        window.addEventListener('online', update);
        window.addEventListener('offline', update);

        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);

    async function save(): Promise<void> {
        await db.reports.add({
            uuid: crypto.randomUUID(),
            posko_id: 0,
            dewasa,
            anak: 0,
            balita: 0,
            bayi: 0,
            ibu_hamil: 0,
            lansia: 0,
            disabilitas: 0,
            recorded_at: new Date().toISOString(),
            state: 'pending',
            attempts: 0,
        });
    }

    return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4">
            <p
                className={`rounded-lg p-3 text-center font-semibold text-white ${online ? 'bg-teal-700' : 'bg-gray-600'}`}
            >
                {online ? 'Online' : 'Offline — data disimpan di HP'}
            </p>
            <h1 className="text-2xl font-bold">Rakan Posko</h1>
            <label className="flex flex-col gap-2">
                <span>Jumlah dewasa</span>
                <input
                    type="number"
                    min={0}
                    value={dewasa}
                    onChange={(e) => setDewasa(Number(e.target.value))}
                    className="h-12 rounded-lg border px-3 text-lg"
                />
            </label>
            <button
                type="button"
                onClick={() => void save()}
                className="h-12 rounded-lg bg-teal-700 font-semibold text-white"
            >
                Simpan
            </button>
            <p>{pendingCount} data menunggu sinyal</p>
        </main>
    );
}
