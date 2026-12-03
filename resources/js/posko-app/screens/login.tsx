import { useState } from 'react';
import type { FormEvent } from 'react';
import { HttpError, NetworkError } from '../api';
import { login } from '../session';

interface Props {
    /** Email terakhir (sesi kedaluwarsa) agar petugas cukup mengisi kata sandi. */
    defaultEmail?: string;
    expired?: boolean;
    pendingCount: number;
    onLoggedIn: () => void;
}

/** Akun demo dari shell HTML (hanya ada bila DEMO_MODE=true). */
function demoAccount(): { email: string; password: string } | null {
    const read = (name: string): string | null =>
        document
            .querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
            ?.getAttribute('content') ?? null;
    const email = read('rakan-demo-email');
    const password = read('rakan-demo-password');

    return email && password ? { email, password } : null;
}

export function LoginScreen({
    defaultEmail = '',
    expired = false,
    pendingCount,
    onLoggedIn,
}: Props) {
    const [email, setEmail] = useState(defaultEmail);
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const demo = expired ? null : demoAccount();

    async function submit(event: FormEvent): Promise<void> {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            await login(email.trim(), password);
            onLoggedIn();
        } catch (e) {
            if (e instanceof NetworkError) {
                setError(
                    'Tidak ada sinyal. Masuk pertama kali membutuhkan internet.',
                );
            } else if (e instanceof HttpError && e.status === 403) {
                setError(
                    'Akun ini bukan akun petugas posko. Relawan masuk lewat web utama (tautan di bawah).',
                );
            } else if (e instanceof HttpError && e.status === 429) {
                setError('Terlalu banyak percobaan. Tunggu 1 menit.');
            } else {
                setError('Email atau kata sandi salah.');
            }
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
            <div className="flex flex-col items-center gap-3 text-center">
                <img src="/pwa/icon-192.png" alt="" className="size-20" />
                <h1 className="text-3xl font-bold">Rakan Posko</h1>
                <p className="text-gray-700">
                    Aplikasi petugas posko pengungsian
                </p>
            </div>

            {expired ? (
                <p className="rounded-xl border border-status-kuning bg-amber-50 p-3 text-amber-900">
                    Sesi Anda berakhir. Masuk lagi untuk melanjutkan.
                    {pendingCount > 0
                        ? ` ${pendingCount} data tetap tersimpan di HP dan akan dikirim setelah masuk.`
                        : ''}
                </p>
            ) : null}

            <form
                onSubmit={(e) => void submit(e)}
                className="flex flex-col gap-4"
            >
                <label className="flex flex-col gap-1">
                    <span className="font-semibold">Email</span>
                    <input
                        type="email"
                        autoComplete="username"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-12 rounded-xl border-2 border-gray-300 px-3 text-lg"
                    />
                </label>
                <label className="flex flex-col gap-1">
                    <span className="font-semibold">Kata sandi</span>
                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 rounded-xl border-2 border-gray-300 px-3 text-lg"
                    />
                </label>

                {error ? (
                    <p role="alert" className="font-medium text-red-700">
                        {error}
                    </p>
                ) : null}

                <button
                    type="submit"
                    disabled={busy}
                    className="h-14 rounded-xl bg-primary text-lg font-bold text-white disabled:opacity-60"
                >
                    {busy ? 'Masuk…' : 'Masuk'}
                </button>
            </form>
            {demo ? (
                <button
                    type="button"
                    onClick={() => {
                        setEmail(demo.email);
                        setPassword(demo.password);
                    }}
                    className="rounded-xl border-2 border-dashed border-gray-300 p-3 text-sm font-semibold text-gray-700"
                >
                    Isi akun petugas demo (data fiktif)
                </button>
            ) : null}
            <p className="text-center text-sm text-gray-600">
                Setelah masuk sekali, aplikasi tetap bisa dipakai tanpa sinyal.
            </p>
            {/* tautan biasa ke situs web (Inertia), bukan bagian SPA ini */}
            <p className="text-center text-sm text-gray-600">
                Koordinator atau relawan?{' '}
                <a
                    href="/login"
                    className="font-semibold text-primary underline underline-offset-2"
                >
                    Masuk lewat web utama
                </a>
            </p>
            <p className="text-center text-sm text-gray-600">
                Belum punya akun posko?{' '}
                <a
                    href="/poskos/create"
                    className="font-semibold text-primary underline underline-offset-2"
                >
                    Daftarkan posko
                </a>
            </p>
        </section>
    );
}
