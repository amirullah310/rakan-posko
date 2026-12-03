import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/** Layout halaman masuk/daftar: logo + nama aplikasi, kartu form, jalan pulang ke peta. */
export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="flex min-h-svh flex-col bg-muted/40">
            <div className="p-4">
                <Link
                    href={home()}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                    <ArrowLeft aria-hidden className="size-4" />
                    Kembali ke peta
                </Link>
            </div>

            <div className="flex flex-1 flex-col items-center px-4 pb-10 sm:justify-center">
                <div className="flex w-full max-w-sm flex-col gap-6">
                    <div className="flex flex-col items-center gap-3 text-center">
                        <Link
                            href={home()}
                            className="flex items-center gap-2 font-semibold"
                        >
                            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                <AppLogoIcon className="size-7 fill-current" />
                            </span>
                            <span className="text-lg">{name}</span>
                        </Link>
                        <div className="space-y-1">
                            <h1 className="text-xl font-semibold">{title}</h1>
                            {description && (
                                <p className="text-sm text-muted-foreground">
                                    {description}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-6 rounded-xl border bg-background p-5 shadow-xs sm:p-6">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
