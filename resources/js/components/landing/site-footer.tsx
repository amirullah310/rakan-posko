import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { about, map, poskoApp } from '@/routes';
import { index as needsIndex } from '@/routes/needs';
import { create as poskoCreate } from '@/routes/poskos';
import kanopiHutan from '../../../images/gotong-royong/pembatas/kanopi-hutan.svg';

const LINKS = [
    { label: 'Peta posko', href: map().url },
    { label: 'Kebutuhan', href: needsIndex().url },
    { label: 'Daftarkan posko', href: poskoCreate().url },
    { label: 'Aplikasi petugas', href: poskoApp().url },
    { label: 'Tentang & standar kebutuhan', href: about().url },
];

/** Penutup halaman: pembatas kanopi hutan (seri Gotong Royong) + tautan utama. */
export function SiteFooter({
    name,
    divider = kanopiHutan,
}: {
    name: string;
    /** Pembatas di atas footer (default kanopi hutan; halaman lain boleh beda). */
    divider?: string;
}) {
    return (
        <footer>
            <img
                src={divider}
                alt=""
                aria-hidden
                width={1200}
                height={160}
                loading="lazy"
                className="-mb-px h-20 w-full object-cover object-bottom sm:h-32"
            />
            <div className="relative isolate bg-[#19284f] text-white">
                <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr]">
                    <div className="flex flex-col gap-4">
                        <span className="flex items-center gap-2.5">
                            {/* Versi negatif (krem satu warna) di atas navy, sesuai paket logo */}
                            <span className="flex size-10 items-center justify-center text-[#fff7e2]">
                                <AppLogoIcon
                                    tone="satu-warna"
                                    className="size-10"
                                />
                            </span>
                            <span className="font-display text-3xl">
                                {name}
                            </span>
                        </span>
                        <p className="max-w-md text-white/80">
                            <em className="font-display text-xl not-italic">
                                Rakan
                            </em>{' '}
                            dalam bahasa Aceh berarti kawan. Kawan bagi posko
                            pengungsian, dari laporan pertama sampai bantuan
                            tiba.
                        </p>
                        <p className="text-sm text-white/70">
                            Karya Tim KomitPNL, Politeknik Negeri Lhokseumawe ·
                            IT Competition 2026, Web Development.
                        </p>
                    </div>
                    <nav aria-label="Tautan bawah">
                        <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
                            {LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        className="text-white/90 underline-offset-4 hover:text-white hover:underline"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
                <p className="border-t border-white/15 px-6 py-4 text-center text-xs text-white/70">
                    Semua posko, angka, dan akun di aplikasi ini adalah data
                    contoh fiktif. Peta © kontributor OpenStreetMap.
                </p>
            </div>
        </footer>
    );
}
