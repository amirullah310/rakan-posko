import { Link, usePage } from '@inertiajs/react';
import {
    ClipboardCheck,
    HandHeart,
    Info,
    LayoutGrid,
    ListChecks,
    Map,
    MapPinPlus,
    Smartphone,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { about, home, map, poskoApp } from '@/routes';
import {
    dashboard as coordinatorDashboard,
    verification,
} from '@/routes/coordinator';
import { index as needsIndex } from '@/routes/needs';
import { index as pledgesIndex } from '@/routes/pledges';
import { create as poskoCreate } from '@/routes/poskos';
import type { NavItem } from '@/types';

/**
 * Menu samping untuk pengguna yang login. Item muncul sesuai hak akses dari
 * server (`auth.can`), bukan dengan memeriksa role di frontend.
 */
export function AppSidebar() {
    const { can } = usePage().props.auth;

    const mainNavItems: NavItem[] = [
        ...(can.coordinate
            ? [
                  {
                      title: 'Dasbor koordinator',
                      href: coordinatorDashboard(),
                      icon: LayoutGrid,
                  },
                  {
                      title: 'Verifikasi posko',
                      href: verification(),
                      icon: ClipboardCheck,
                  },
              ]
            : []),
        { title: 'Peta posko', href: map(), icon: Map },
        { title: 'Kebutuhan', href: needsIndex(), icon: ListChecks },
        ...(can.claim
            ? [{ title: 'Klaim saya', href: pledgesIndex(), icon: HandHeart }]
            : []),
        ...(can.registerPosko
            ? [
                  {
                      title: 'Daftarkan posko',
                      href: poskoCreate(),
                      icon: MapPinPlus,
                  },
              ]
            : []),
        { title: 'Tentang', href: about(), icon: Info },
    ];

    // PWA bukan halaman Inertia → tautan biasa (NavFooter memakai <a>)
    const footerNavItems: NavItem[] = can.usePoskoApp
        ? [{ title: 'Aplikasi posko', href: poskoApp(), icon: Smartphone }]
        : [];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={home()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
