import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { dashboard, home, login, logout } from '@/routes';

type Props = {
    /** true bila halaman ini tampil karena akses ditolak (HTTP 403). */
    forbidden: boolean;
    account: { name: string; email: string; role: string } | null;
};

/**
 * Akun yang sedang aktif. Muncul saat pengguna yang sudah masuk membuka
 * halaman masuk lagi, atau saat halaman yang dibuka khusus peran lain (403).
 * Selalu ada jalan keluar: keluar lalu masuk dengan akun lain.
 */
export default function CurrentAccount({ forbidden, account }: Props) {
    const [leaving, setLeaving] = useState(false);

    const switchAccount = (): void => {
        setLeaving(true);
        // Setelah keluar, Fortify mengarahkan ke beranda; lanjutkan ke halaman masuk.
        router.post(
            logout(),
            {},
            {
                onSuccess: () => router.visit(login()),
                onFinish: () => setLeaving(false),
            },
        );
    };

    return (
        <>
            <Head
                title={forbidden ? 'Halaman khusus peran lain' : 'Akun aktif'}
            />

            <div className="flex flex-col gap-5">
                {forbidden && (
                    <p
                        role="alert"
                        className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
                    >
                        {account
                            ? 'Halaman yang Anda buka tidak bisa dipakai dengan akun ini. Masuk dengan akun yang sesuai, misalnya akun koordinator untuk dasbor.'
                            : 'Halaman yang Anda buka memerlukan akun dengan peran tertentu.'}
                    </p>
                )}

                {account ? (
                    <>
                        <div className="rounded-lg border bg-muted/40 p-4">
                            <p className="text-sm text-muted-foreground">
                                Anda sedang masuk sebagai
                            </p>
                            <p className="mt-1 text-lg font-semibold">
                                {account.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {account.role} · {account.email}
                            </p>
                        </div>

                        <div className="flex flex-col gap-2">
                            <Button
                                type="button"
                                onClick={switchAccount}
                                disabled={leaving}
                                data-test="switch-account-button"
                            >
                                {leaving && <Spinner />}
                                Keluar dan masuk dengan akun lain
                            </Button>
                            {/* Kunjungan penuh: petugas diarahkan ke aplikasi posko (bukan Inertia) */}
                            <Button variant="outline" asChild>
                                <a href={dashboard().url}>
                                    Lanjut sebagai {account.name}
                                </a>
                            </Button>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col gap-2">
                        <Button asChild>
                            <Link href={login()}>Masuk</Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href={home()}>Ke beranda</Link>
                        </Button>
                    </div>
                )}
            </div>
        </>
    );
}

CurrentAccount.layout = {
    title: 'Akun yang sedang aktif',
    description: 'Satu browser hanya bisa masuk dengan satu akun sekaligus.',
};
