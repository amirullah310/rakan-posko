import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';

type Tone = 'success' | 'info' | 'error';

interface Toast {
    id: number;
    message: string;
    tone: Tone;
}

const ToastContext = createContext<(message: string, tone?: Tone) => void>(
    () => undefined,
);

/** Toast ringan buatan sendiri agar bundle PWA tetap kecil. */
export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const show = useCallback((message: string, tone: Tone = 'info') => {
        const id = Date.now() + Math.random();
        setToasts((current) => [...current, { id, message, tone }]);
        window.setTimeout(
            () => setToasts((current) => current.filter((t) => t.id !== id)),
            4000,
        );
    }, []);

    return (
        <ToastContext.Provider value={show}>
            {children}
            <div
                aria-live="assertive"
                className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
            >
                {toasts.map((toast) => (
                    <p
                        key={toast.id}
                        className={`w-full max-w-md rounded-xl px-4 py-3 text-center font-semibold text-white shadow-lg ${
                            toast.tone === 'success'
                                ? 'bg-green-700'
                                : toast.tone === 'error'
                                  ? 'bg-red-700'
                                  : 'bg-gray-800'
                        }`}
                    >
                        {toast.message}
                    </p>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): (message: string, tone?: Tone) => void {
    return useContext(ToastContext);
}
