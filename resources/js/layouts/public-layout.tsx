import { Link, usePage } from '@inertiajs/react';
import { LayoutDashboard, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { about, dashboard, home, login } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { index as pledgesIndex } from '@/routes/pledges';
import { edit as profileEdit } from '@/routes/profile';

interface NavItem {
    label: string;
    /** Label pendek untuk layar sempit (360 px). */
    short?: string;
    href: string;
    /** Disembunyikan di layar sempit (tetap bisa dibuka dari bawah daftar posko di peta). */
    wideOnly?: boolean;
}

/**
 * Layout halaman publik & relawan (peta, detail posko, kebutuhan, klaim).
 * Header ringkas 56 px agar peta tetap luas; di layar 360 px label dipendekkan
 * dan tombol dasbor hanya ikon (tetap punya teks untuk pembaca layar).
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
    const { auth, name } = usePage().props;
    const { isCurrentUrl } = useCurrentUrl();

    const items: NavItem[] = [
        { label: 'Peta', href: home().url },
        { label: 'Kebutuhan', href: needsIndex().url },
        ...(auth.can.claim
            ? [
                  {
                      label: 'Klaim saya',
                      short: 'Klaim',
                      href: pledgesIndex().url,
                  },
              ]
            : []),
        { label: 'Tentang', href: about().url, wideOnly: true },
    ];

    return (
        <div className="flex min-h-svh flex-col bg-background text-foreground">
            <header className="sticky top-0 z-40 h-14 border-b bg-background/95 backdrop-blur">
                <div className="mx-auto flex h-full max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-4">
                    <Link
                        href={home()}
                        className="flex shrink-0 items-center gap-2 font-semibold"
                        aria-label={`${name} — beranda`}
                    >
                        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-5 fill-current" />
                        </span>
                        <span className="hidden sm:inline">{name}</span>
                    </Link>

                    <nav className="flex min-w-0 flex-1 items-center gap-0.5 text-sm sm:gap-1">
                        {items.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={
                                    isCurrentUrl(item.href) ? 'page' : undefined
                                }
                                className={cn(
                                    'rounded-md px-2 py-2 font-medium whitespace-nowrap hover:bg-accent sm:px-3',
                                    isCurrentUrl(item.href) &&
                                        'bg-accent text-accent-foreground',
                                    item.wideOnly && 'hidden md:inline-block',
                                )}
                            >
                                {item.short ? (
                                    <>
                                        <span className="sm:hidden">
                                            {item.short}
                                        </span>
                                        <span className="hidden sm:inline">
                                            {item.label}
                                        </span>
                                    </>
                                ) : (
                                    item.label
                                )}
                            </Link>
                        ))}
                    </nav>

                    {auth.user ? (
                        <AccountLink
                            // relawan tidak punya dasbor sendiri → ke pengaturan akun (ada tombol keluar)
                            hasDashboard={
                                auth.can.coordinate || auth.can.usePoskoApp
                            }
                        />
                    ) : (
                        <Link
                            href={login()}
                            className="shrink-0 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                        >
                            Masuk
                        </Link>
                    )}
                </div>
            </header>

            <main className="flex flex-1 flex-col">{children}</main>
        </div>
    );
}

function AccountLink({ hasDashboard }: { hasDashboard: boolean }) {
    const Icon = hasDashboard ? LayoutDashboard : UserRound;
    const label = hasDashboard ? 'Dasbor' : 'Akun';

    return (
        <Link
            href={hasDashboard ? dashboard() : profileEdit()}
            className="flex shrink-0 items-center gap-1.5 rounded-md border p-2 text-sm font-medium hover:bg-accent sm:px-3"
        >
            <Icon aria-hidden className="size-4" />
            <span className="sr-only sm:not-sr-only">{label}</span>
        </Link>
    );
}
