import type { ReactNode } from 'react';

interface Props {
    title: string;
    onBack?: () => void;
    children: ReactNode;
}

/** Kerangka layar PWA: judul + tombol kembali yang besar. */
export function Screen({ title, onBack, children }: Props) {
    return (
        <section className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4 pb-28">
            <header className="flex items-center gap-2">
                {onBack ? (
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label="Kembali"
                        className="-ml-2 flex size-12 items-center justify-center rounded-xl text-2xl active:bg-gray-100"
                    >
                        ←
                    </button>
                ) : null}
                <h1 className="text-2xl font-bold">{title}</h1>
            </header>
            {children}
        </section>
    );
}

/** Tombol aksi utama penuh lebar, lengket di bawah layar. */
export function StickyAction({ children }: { children: ReactNode }) {
    return (
        <div className="fixed inset-x-0 bottom-0 border-t bg-white p-4">
            <div className="mx-auto max-w-md">{children}</div>
        </div>
    );
}
