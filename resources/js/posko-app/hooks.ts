import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { apiRequest, NetworkError } from './api';
import { db } from './db';
import { getSyncState, subscribeSync } from './sync';
import type { SyncState } from './sync';

const PING_INTERVAL_MS = 30_000;

/**
 * Status koneksi = navigator.onLine DAN server benar-benar menjawab /ping
 * (PRD F1.5 AC1). navigator.onLine bisa "true" walau sinyal tidak tembus.
 */
export function useConnection(): boolean {
    const [online, setOnline] = useState(navigator.onLine);

    useEffect(() => {
        let cancelled = false;

        const ping = async () => {
            if (!navigator.onLine) {
                setOnline(false);

                return;
            }

            try {
                await apiRequest('/ping', { auth: false, timeoutMs: 8_000 });

                if (!cancelled) {
                    setOnline(true);
                }
            } catch (error) {
                if (!cancelled) {
                    setOnline(!(error instanceof NetworkError));
                }
            }
        };

        const onOnline = () => void ping();
        const onOffline = () => setOnline(false);

        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
        const timer = window.setInterval(() => void ping(), PING_INTERVAL_MS);
        void ping();

        return () => {
            cancelled = true;
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
            window.clearInterval(timer);
        };
    }, []);

    return online;
}

/** Jumlah data menunggu sinyal (reaktif, PRD F1.5 AC2). */
export function usePendingCount(): number {
    return (
        useLiveQuery(async () => {
            const [r, s, c] = await Promise.all([
                db.reports.where('state').equals('pending').count(),
                db.stockMovements.where('state').equals('pending').count(),
                db.pledgeConfirmations.where('state').equals('pending').count(),
            ]);

            return r + s + c;
        }, []) ?? 0
    );
}

/** Jumlah data yang ditolak server dan perlu diperbaiki. */
export function useFailedCount(): number {
    return (
        useLiveQuery(async () => {
            const [r, s, c] = await Promise.all([
                db.reports.where('state').equals('failed').count(),
                db.stockMovements.where('state').equals('failed').count(),
                db.pledgeConfirmations.where('state').equals('failed').count(),
            ]);

            return r + s + c;
        }, []) ?? 0
    );
}

export function useSyncState(): SyncState {
    return useSyncExternalStore(subscribeSync, getSyncState);
}
