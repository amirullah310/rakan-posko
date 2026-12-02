import { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectionBanner } from './components/connection-banner';
import { ToastProvider, useToast } from './components/toast';
import type { OutboxReport, OutboxStockMovement } from './db';
import { getMeta } from './db';
import { useConnection, usePendingCount, useSyncState } from './hooks';
import type { ReportInput, StockInput } from './schemas';
import { FailedItemsScreen } from './screens/failed-items';
import { HomeScreen } from './screens/home';
import { IncomingAidScreen } from './screens/incoming-aid';
import { LoginScreen } from './screens/login';
import { ReportFormScreen } from './screens/report-form';
import { StockFormScreen } from './screens/stock-form';
import { bootstrap, loadSession, logout } from './session';
import type { Session } from './session';
import { startAutoSync } from './sync';

/**
 * PWA petugas posko. Navigasi memakai state sederhana (tanpa router) karena
 * hanya ada beberapa layar dan semuanya harus bisa dibuka offline.
 */
export type Route = 'home' | 'report' | 'stock' | 'incoming' | 'failed';

interface Fix {
    report?: { initial: ReportInput; replaces: string };
    stock?: { initial: Partial<StockInput>; replaces: string };
}

export default function App() {
    return (
        <ToastProvider>
            <PoskoApp />
        </ToastProvider>
    );
}

function PoskoApp() {
    const [session, setSession] = useState<Session | null | undefined>(
        undefined,
    );
    const [route, setRoute] = useState<Route>('home');
    const [fix, setFix] = useState<Fix>({});
    const [lastEmail, setLastEmail] = useState('');
    const online = useConnection();
    const pendingCount = usePendingCount();
    const sync = useSyncState();
    const toast = useToast();

    const refreshSession = useCallback(async () => {
        setSession(await loadSession());
        setLastEmail((await getMeta<string>('last_email')) ?? '');
    }, []);

    useEffect(() => {
        void refreshSession();
    }, [refreshSession]);

    // Mulai sinkron otomatis setelah ada sesi yang berlaku
    useEffect(() => {
        if (session && !session.expired) {
            return startAutoSync();
        }

        return undefined;
    }, [session]);

    // Segarkan data server saat aplikasi dibuka dan sedang online
    useEffect(() => {
        if (session && !session.expired && online) {
            void bootstrap().catch(() => undefined);
        }
    }, [session, online]);

    // Umpan balik hasil sinkron (PRD F1.5 AC3, §15.4)
    const previousOutcome = useRef(sync.lastOutcome);
    useEffect(() => {
        if (previousOutcome.current === sync.lastOutcome) {
            return;
        }

        previousOutcome.current = sync.lastOutcome;
        const outcome = sync.lastOutcome;

        if (outcome.kind === 'success') {
            if (outcome.failed > 0) {
                toast(`${outcome.failed} data perlu diperbaiki`, 'error');
            } else if (pendingCount === 0) {
                toast('Semua data terkirim.', 'success');
            }
        } else if (outcome.kind === 'auth') {
            void refreshSession();
        }
    }, [sync.lastOutcome, pendingCount, toast, refreshSession]);

    if (session === undefined) {
        return (
            <main className="flex min-h-dvh items-center justify-center text-gray-600">
                Memuat…
            </main>
        );
    }

    const goHome = () => {
        setFix({});
        setRoute('home');
    };

    let content;

    if (!session || session.expired) {
        content = (
            <LoginScreen
                defaultEmail={lastEmail}
                expired={session?.expired ?? false}
                pendingCount={pendingCount}
                onLoggedIn={() => void refreshSession()}
            />
        );
    } else if (!session.posko) {
        content = (
            <section className="mx-auto flex max-w-md flex-col gap-4 p-6">
                <h1 className="text-2xl font-bold">Belum ada posko</h1>
                <p>
                    Akun ini belum terhubung ke posko. Daftarkan posko lewat
                    situs Rakan Posko, lalu masuk lagi.
                </p>
                <button
                    type="button"
                    onClick={() => void logout().then(refreshSession)}
                    className="h-12 rounded-xl border-2 border-gray-300 font-semibold"
                >
                    Keluar
                </button>
            </section>
        );
    } else {
        const poskoId = session.posko.id;

        switch (route) {
            case 'report':
                content = (
                    <ReportFormScreen
                        poskoId={poskoId}
                        initial={fix.report?.initial}
                        replaces={fix.report?.replaces}
                        onDone={goHome}
                    />
                );
                break;
            case 'stock':
                content = (
                    <StockFormScreen
                        poskoId={poskoId}
                        initial={fix.stock?.initial}
                        replaces={fix.stock?.replaces}
                        onDone={goHome}
                    />
                );
                break;
            case 'incoming':
                content = <IncomingAidScreen onBack={goHome} />;
                break;
            case 'failed':
                content = (
                    <FailedItemsScreen
                        onBack={goHome}
                        onFixReport={(report: OutboxReport) => {
                            setFix({
                                report: {
                                    initial: {
                                        dewasa: report.dewasa,
                                        anak: report.anak,
                                        balita: report.balita,
                                        bayi: report.bayi,
                                        ibu_hamil: report.ibu_hamil,
                                        lansia: report.lansia,
                                        disabilitas: report.disabilitas,
                                        note: report.note ?? '',
                                    },
                                    replaces: report.uuid,
                                },
                            });
                            setRoute('report');
                        }}
                        onFixStock={(movement: OutboxStockMovement) => {
                            setFix({
                                stock: {
                                    initial: {
                                        item_id: movement.item_id,
                                        type:
                                            movement.type === 'keluar'
                                                ? 'keluar'
                                                : 'masuk',
                                        qty: Math.abs(movement.qty),
                                        note: movement.note ?? '',
                                    },
                                    replaces: movement.uuid,
                                },
                            });
                            setRoute('stock');
                        }}
                    />
                );
                break;
            default:
                content = (
                    <HomeScreen
                        user={session.user}
                        online={online}
                        pendingCount={pendingCount}
                        navigate={setRoute}
                        onLogout={() => {
                            const message =
                                pendingCount > 0
                                    ? `Masih ada ${pendingCount} data belum terkirim. Data tetap disimpan di HP. Keluar?`
                                    : 'Keluar dari aplikasi?';

                            if (window.confirm(message)) {
                                void logout().then(refreshSession);
                            }
                        }}
                    />
                );
        }
    }

    return (
        <main className="flex min-h-dvh flex-col">
            <ConnectionBanner online={online} />
            {content}
        </main>
    );
}
