import { Link, usePage } from '@inertiajs/react';
import { LayoutDashboard, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { SiteFooter } from '@/components/landing/site-footer';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { about, dashboard, home, login, map } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { index as pledgesIndex } from '@/routes/pledges';
import { edit as profileEdit } from '@/routes/profile';

interface NavItem {
    label: string;
    /** Label pendek untuk layar sempit (360 px). */
    short?: string;
    href: string;
    /**
     * Lebar layar minimum agar tampil. Di HP, "Beranda" diwakili logo dan
     * "Tentang" ada di footer halaman depan & bawah daftar posko.
     */
    from?: 'sm' | 'md';
}

/**
 * Layout halaman publik & relawan (beranda, peta, detail posko, kebutuhan,
 * klaim). Header mengambang berbentuk kapsul; di 360 px label dipendekkan dan
 * tombol akun hanya ikon (tetap punya teks untuk pembaca layar).
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
    const { auth, name } = usePage().props;
    const { isCurrentUrl } = useCurrentUrl();

    const items: NavItem[] = [
        { label: 'Beranda', href: home().url, from: 'sm' },
        { label: 'Peta', href: map().url },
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
        { label: 'Tentang', href: about().url, from: 'md' },
    ];

    return (
        <div className="flex min-h-svh flex-col bg-background text-foreground">
            <header className="sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
                <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-2xl border border-border/70 bg-card/90 px-2 shadow-[0_8px_30px_-12px_rgb(16_54_74/0.25)] backdrop-blur-md sm:gap-4 sm:px-3">
                    <Link
                        href={home()}
                        className="flex shrink-0 items-center gap-2 rounded-xl py-1 pr-1"
                        aria-label={`${name}: beranda`}
                    >
                        <span className="flex size-9 items-center justify-center">
                            <AppLogoIcon className="size-9" />
                        </span>
                        <span className="hidden font-display text-[1.35rem] leading-none sm:inline">
                            {name}
                        </span>
                    </Link>

                    <nav
                        aria-label="Menu utama"
                        className="flex min-w-0 flex-1 items-center gap-0.5 text-sm sm:gap-1 md:justify-center"
                    >
                        {items.map((item) => {
                            const current = isCurrentUrl(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={current ? 'page' : undefined}
                                    className={cn(
                                        'rounded-full px-2.5 py-2 font-medium whitespace-nowrap text-foreground/80 transition-colors hover:bg-accent hover:text-foreground sm:px-3.5',
                                        current && 'bg-accent text-foreground',
                                        item.from === 'sm' &&
                                            'hidden sm:inline-block',
                                        item.from === 'md' &&
                                            'hidden md:inline-block',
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
                            );
                        })}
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
                            className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            Masuk
                        </Link>
                    )}
                </div>
            </header>

            <main className="flex flex-1 flex-col">{children}</main>

            {/* Footer yang sama di semua halaman publik */}
            <SiteFooter name={name} />
        </div>
    );
}

function AccountLink({ hasDashboard }: { hasDashboard: boolean }) {
    const Icon = hasDashboard ? LayoutDashboard : UserRound;
    const label = hasDashboard ? 'Dasbor' : 'Akun';

    return (
        <Link
            href={hasDashboard ? dashboard() : profileEdit()}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background/60 p-2.5 text-sm font-medium transition-colors hover:bg-accent sm:px-3.5"
        >
            <Icon aria-hidden className="size-4" />
            <span className="sr-only sm:not-sr-only">{label}</span>
        </Link>
    );
}
