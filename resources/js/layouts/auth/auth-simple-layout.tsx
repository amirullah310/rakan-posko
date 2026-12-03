import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home, map } from '@/routes';
import type { AuthLayoutProps } from '@/types';
import bukitSeusaiHujan from '../../../images/gotong-royong/panorama/jalan-pulih.webp';
import kakiBukit from '../../../images/gotong-royong/pembatas/pematang.svg';

/**
 * Layout halaman masuk/daftar: logo + nama aplikasi, kartu form, jalan pulang
 * ke peta. Di layar lebar ada lukisan latar (paket aset visual tim); di HP
 * cukup ornamen kaki bukit agar halaman tetap ringan.
 */
export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="grid min-h-svh bg-muted/40 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div
                aria-hidden
                className="relative hidden overflow-hidden lg:block"
            >
                <img
                    src={bukitSeusaiHujan}
                    alt=""
                    width={800}
                    height={1200}
                    className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1c2650]/85 to-transparent p-8 pt-24 text-white">
                    <p className="max-w-sm text-xl leading-snug font-semibold">
                        Kawan posko pengungsian: lapor tanpa sinyal, bantuan
                        sampai ke yang paling membutuhkan.
                    </p>
                </div>
            </div>

            <div className="relative flex min-h-svh flex-col">
                <div className="p-4">
                    <Link
                        href={map()}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                        <ArrowLeft aria-hidden className="size-4" />
                        Kembali ke peta
                    </Link>
                </div>

                <div className="relative z-10 flex flex-1 flex-col items-center px-4 pb-24 sm:justify-center">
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
                                <h1 className="font-display text-4xl leading-tight">
                                    {title}
                                </h1>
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

                <img
                    src={kakiBukit}
                    alt=""
                    aria-hidden
                    width={1200}
                    height={160}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full object-cover object-bottom opacity-70 lg:hidden"
                />
            </div>
        </div>
    );
}
