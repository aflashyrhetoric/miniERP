import { Link, usePage } from '@inertiajs/react';
import { BookOpen, FolderGit2, History, LayoutGrid } from 'lucide-react';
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
import { patientStatuses } from '@/pages/patients/patient';
import { patientStatusLabels } from '@/pages/patients/patient-status-field';
import { readStatusesFromSearchParams } from '@/pages/patients/use-patient-list';
import { dashboard } from '@/routes';
import { index as auditableEventsIndex } from '@/routes/auditable-events';
import type { NavItem } from '@/types';

/**
 * The main nav. Dashboard shows every patient; its sub-links show one status
 * each, through the dashboard's `status[]` filter. Only the link matching the
 * current status filter is highlighted: Dashboard when there is none, a
 * status when it's the only one. Events lists the audit log.
 */
function useMainNavItems(): NavItem[] {
    const { url } = usePage();
    const currentUrl = new URL(url, 'http://localhost');
    const isOnDashboard = currentUrl.pathname === dashboard().url;
    const filteredStatuses = readStatusesFromSearchParams(
        currentUrl.searchParams,
    );

    return [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
            isActive: isOnDashboard && filteredStatuses.length === 0,
            items: patientStatuses.map((status) => ({
                title: patientStatusLabels[status],
                href: dashboard({ query: { status: [status] } }),
                isActive:
                    isOnDashboard &&
                    filteredStatuses.length === 1 &&
                    filteredStatuses[0] === status,
            })),
        },
        {
            title: 'Events',
            href: auditableEventsIndex(),
            icon: History,
        },
    ];
}

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    const mainNavItems = useMainNavItems();

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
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
