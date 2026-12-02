import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { dashboard, home, login } from '@/routes';
import { index as pledgesIndex } from '@/routes/pledges';

interface NavItem {
    label: string;
    href: string;
}

/**
 * Layout halaman publik (peta, detail posko, kebutuhan, tentang).
 * Header ringkas 56 px agar peta tetap luas di layar 360 px.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
    const { auth, name } = usePage().props;
    const { isCurrentUrl } = useCurrentUrl();

    const items: NavItem[] = [
        { label: 'Peta', href: home().url },
        ...(auth.user
            ? [{ label: 'Klaim saya', href: pledgesIndex().url }]
            : []),
    ];

    return (
        <div className="flex min-h-svh flex-col bg-background text-foreground">
            <header className="sticky top-0 z-[1100] h-14 border-b bg-background/95 backdrop-blur">
                <div className="mx-auto flex h-full max-w-7xl items-center gap-4 px-4">
                    <Link
                        href={home()}
                        className="flex items-center gap-2 font-semibold"
                    >
                        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-5 fill-current" />
                        </span>
                        <span className="hidden sm:inline">{name}</span>
                    </Link>

                    <nav className="flex flex-1 items-center gap-1 text-sm">
                        {items.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'rounded-md px-3 py-2 font-medium hover:bg-accent',
                                    isCurrentUrl(item.href) &&
                                        'bg-accent text-accent-foreground',
                                )}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {auth.user ? (
                        <Link
                            href={dashboard()}
                            className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent"
                        >
                            Dasbor
                        </Link>
                    ) : (
                        <Link
                            href={login()}
                            className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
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
