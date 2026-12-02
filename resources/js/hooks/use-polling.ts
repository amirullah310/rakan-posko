import { useEffect, useRef, useState } from 'react';

interface PollingState<T> {
    data: T | null;
    /** true jika permintaan terakhir gagal (data lama tetap ditampilkan). */
    failed: boolean;
    lastUpdatedAt: Date | null;
}

/**
 * Ambil JSON dari `url` setiap `intervalMs` (PRD F3.2 AC1).
 * - Permintaan yang masih berjalan dibatalkan (AbortController) sebelum yang baru.
 * - Berhenti saat tab tidak terlihat; langsung mengambil ulang saat tab kembali.
 */
export function usePolling<T>(
    url: string,
    intervalMs: number,
): PollingState<T> {
    const [state, setState] = useState<PollingState<T>>({
        data: null,
        failed: false,
        lastUpdatedAt: null,
    });
    const controllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        let timer: number | undefined;

        const load = async (): Promise<void> => {
            controllerRef.current?.abort();
            const controller = new AbortController();
            controllerRef.current = controller;

            try {
                const response = await fetch(url, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const data = (await response.json()) as T;
                setState({ data, failed: false, lastUpdatedAt: new Date() });
            } catch (error) {
                if (controller.signal.aborted) {
                    return;
                }

                console.warn('Gagal memuat data peta', error);
                setState((previous) => ({ ...previous, failed: true }));
            }
        };

        const start = (): void => {
            void load();
            timer = window.setInterval(() => void load(), intervalMs);
        };

        const stop = (): void => {
            window.clearInterval(timer);
            controllerRef.current?.abort();
        };

        const onVisibilityChange = (): void => {
            if (document.visibilityState === 'visible') {
                start();
            } else {
                stop();
            }
        };

        if (document.visibilityState === 'visible') {
            start();
        }

        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange,
            );
            stop();
        };
    }, [url, intervalMs]);

    return state;
}
