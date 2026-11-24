"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    BadgePercent,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    FileText,
    Globe,
    LayoutDashboard,
    LogOut,
    Magnet,
    Menu,
    Package,
    ReceiptText,
    ShieldCheck,
    ShoppingCart,
    Ticket,
    Users,
    Warehouse,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { api as axios } from "@/lib/axios";
import { useApiQuery } from "@/hooks/api/useApiQuery";

type AdminRole = "root" | "admin";
type NavItem = {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
};

const ROOT_NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
    {
        label: "Overview",
        items: [{ label: "Dashboard", href: "/panel-xyz123", icon: LayoutDashboard }],
    },
    {
        label: "Commerce",
        items: [
            { label: "Orders", href: "/panel-xyz123/orders", icon: ShoppingCart },
            { label: "Products", href: "/panel-xyz123/products", icon: Package },
            { label: "Inventory", href: "/panel-xyz123/inventory", icon: Warehouse },
            { label: "Preorders", href: "/panel-xyz123/preorders", icon: Ticket },
            { label: "Vouchers", href: "/panel-xyz123/vouchers", icon: BadgePercent },
        ],
    },
    {
        label: "Intelligence",
        items: [
            { label: "Leads", href: "/panel-xyz123/leads", icon: Magnet },
            { label: "Customers", href: "/panel-xyz123/customers", icon: Users },
            { label: "Users", href: "/panel-xyz123/users", icon: Users },
            { label: "CS Supervision", href: "/panel-xyz123/cs-supervision", icon: ShieldCheck },
            { label: "Visitor Logs", href: "/panel-xyz123/visitor-logs", icon: Globe },
        ],
    },
    {
        label: "Governance",
        items: [
            { label: "Daily Report", href: "/panel-xyz123/daily-report", icon: FileText },
            { label: "Expenses", href: "/panel-xyz123/expenses", icon: ReceiptText },
            { label: "COAs", href: "/panel-xyz123/coas", icon: FileText },
        ],
    },
];

const STAFF_ALLOWED_PATHS = new Set([
    "/panel-xyz123/orders",
    "/panel-xyz123/daily-report",
    "/panel-xyz123/leads",
    "/panel-xyz123/customers",
    "/panel-xyz123/users",
    "/panel-xyz123/products",
    "/panel-xyz123/vouchers",
]);

const PAGE_TITLES: Array<[string, string]> = [
    ["/panel-xyz123/cs-supervision", "CS Supervision"],
    ["/panel-xyz123/visitor-logs", "Visitor Logs"],
    ["/panel-xyz123/daily-report", "Daily Report"],
    ["/panel-xyz123/inventory", "Inventory"],
    ["/panel-xyz123/customers", "Customers"],
    ["/panel-xyz123/preorders", "Preorders"],
    ["/panel-xyz123/products", "Products"],
    ["/panel-xyz123/expenses", "Expenses"],
    ["/panel-xyz123/vouchers", "Vouchers"],
    ["/panel-xyz123/orders", "Orders"],
    ["/panel-xyz123/leads", "Leads"],
    ["/panel-xyz123/users", "Users"],
    ["/panel-xyz123/coas", "COAs"],
];

function isActivePath(pathname: string, href: string) {
    return pathname === href || (href !== "/panel-xyz123" && pathname.startsWith(`${href}/`));
}

function AdminSidebar({
    desktopCollapsed,
    mobileOpen,
    isDesktop,
    onDesktopToggle,
    onMobileClose,
    role,
}: {
    desktopCollapsed: boolean;
    mobileOpen: boolean;
    isDesktop: boolean;
    onDesktopToggle: () => void;
    onMobileClose: () => void;
    role: AdminRole | null;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const groups = useMemo(() => {
        if (role === "root") return ROOT_NAV_GROUPS;
        if (role === "admin") {
            return ROOT_NAV_GROUPS
                .map((group) => ({
                    ...group,
                    items: group.items.filter((item) => STAFF_ALLOWED_PATHS.has(item.href)),
                }))
                .filter((group) => group.items.length > 0);
        }
        return [];
    }, [role]);

    const handleLogout = async () => {
        try {
            await axios.post("/admin/auth/logout");
            toast.success("Logged out");
            router.push("/login-panel");
            router.refresh();
        } catch {
            toast.error("Logout failed");
        }
    };

    let navigationIndex = 0;

    return (
        <aside
            id="admin-operations-navigation"
            className={`admin-sidebar fixed inset-y-0 left-0 z-50 flex w-[18.5rem] flex-col text-white transition-[transform,width] duration-300 ease-out lg:relative lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"} ${desktopCollapsed ? "lg:w-[5.5rem]" : "lg:w-[18.5rem]"}`}
            aria-label="Operations navigation"
            aria-hidden={!isDesktop && !mobileOpen}
            inert={!isDesktop && !mobileOpen}
        >
            <div className={`flex min-h-[6.25rem] items-center border-b border-white/10 ${desktopCollapsed ? "lg:justify-center lg:px-3" : "justify-between px-5"}`}>
                <Link href="/panel-xyz123" className="flex min-w-0 items-center gap-2.5" onClick={onMobileClose} aria-label="MetaWellness operations home">
                    <Image src="/logo.webp" alt="" width={537} height={390} className="h-8 w-9 shrink-0 object-contain brightness-0 invert" priority />
                    <span className={`min-w-0 ${desktopCollapsed ? "lg:hidden" : ""}`}>
                        <Image src="/title-nav.png" alt="MetaWellness" width={2000} height={334} className="h-4 w-auto brightness-0 invert" priority />
                        <span className="mt-1.5 block text-[0.57rem] font-medium uppercase tracking-[0.2em] text-white/40">Operations</span>
                    </span>
                </Link>
                <button type="button" onClick={onMobileClose} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/70 transition-colors hover:border-white/30 hover:text-white lg:hidden" aria-label="Close navigation">
                    <X className="h-4 w-4" />
                </button>
                <button type="button" onClick={onDesktopToggle} className="hidden h-10 w-10 place-items-center rounded-full border border-white/10 text-white/70 transition-colors hover:border-white/30 hover:text-white lg:grid" aria-label={desktopCollapsed ? "Expand navigation" : "Collapse navigation"} title={desktopCollapsed ? "Expand navigation" : "Collapse navigation"}>
                    {desktopCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-5">
                {groups.map((group) => (
                    <div key={group.label} className="mb-6 last:mb-0">
                        <p className={`mb-2 px-3 text-[0.59rem] font-semibold uppercase tracking-[0.22em] text-white/30 ${desktopCollapsed ? "lg:text-center lg:text-[0]" : ""}`}>
                            {desktopCollapsed ? <span className="hidden lg:inline">•••</span> : group.label}
                        </p>
                        <div className="space-y-0.5">
                            {group.items.map((item) => {
                                navigationIndex += 1;
                                const itemIndex = navigationIndex;
                                const isActive = isActivePath(pathname, item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        aria-current={isActive ? "page" : undefined}
                                        onClick={onMobileClose}
                                        title={desktopCollapsed ? item.label : undefined}
                                        className={`admin-nav-link group flex min-h-11 items-center rounded-xl px-3 text-[0.82rem] transition-colors ${isActive ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.045] hover:text-white"} ${desktopCollapsed ? "lg:justify-center lg:px-2" : "gap-3"}`}
                                    >
                                        <span className={`w-5 shrink-0 font-mono text-[0.57rem] tracking-wider ${isActive ? "text-[#83a3ff]" : "text-white/25"} ${desktopCollapsed ? "lg:hidden" : ""}`}>
                                            {String(itemIndex).padStart(2, "0")}
                                        </span>
                                        <item.icon className={`h-[1.05rem] w-[1.05rem] shrink-0 ${isActive ? "text-[#83a3ff]" : "text-white/40 group-hover:text-white/80"}`} />
                                        <span className={`min-w-0 flex-1 truncate font-medium ${desktopCollapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                                        {isActive && !desktopCollapsed && <span className="admin-signal-dot h-1.5 w-1.5" />}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="border-t border-white/10 p-3">
                <button type="button" onClick={handleLogout} title={desktopCollapsed ? "Logout" : undefined} className={`flex min-h-11 w-full items-center rounded-xl px-3 text-[0.8rem] text-white/50 transition-colors hover:bg-red-500/10 hover:text-red-300 ${desktopCollapsed ? "lg:justify-center lg:px-2" : "gap-3"}`}>
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span className={desktopCollapsed ? "lg:hidden" : ""}>Logout</span>
                </button>
            </div>
        </aside>
    );
}

function getPageTitle(pathname: string) {
    if (pathname === "/panel-xyz123") return "Dashboard";
    return PAGE_TITLES.find(([path]) => pathname.startsWith(path))?.[1] || "Operations";
}

function AdminHeader({ mobileOpen, onOpenNavigation }: { mobileOpen: boolean; onOpenNavigation: () => void }) {
    const pathname = usePathname();
    const pageTitle = getPageTitle(pathname);
    const isDetailPage = pathname.split("/").filter(Boolean).length > 2;

    return (
        <header className="admin-topbar sticky top-0 z-30 flex min-h-[5.25rem] items-center justify-between gap-4 border-b px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
                <button type="button" onClick={onOpenNavigation} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-black/10 text-foreground transition-colors hover:border-black/30 lg:hidden" aria-label="Open navigation" aria-controls="admin-operations-navigation" aria-expanded={mobileOpen}>
                    <Menu className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                    <p className="admin-kicker hidden sm:block">Operations / Live workspace</p>
                    <div className="mt-0.5 flex items-center gap-2">
                        {isDetailPage && (
                            <Link href={`/${pathname.split("/").filter(Boolean).slice(0, 2).join("/")}`} className="text-muted-foreground hover:text-foreground" aria-label={`Back to ${pageTitle}`}>
                                <ChevronLeft className="h-4 w-4" />
                            </Link>
                        )}
                        <h1 className="truncate text-[1.05rem] font-semibold tracking-[-0.035em] text-foreground">{pageTitle}</h1>
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden items-center gap-2 text-[0.7rem] font-medium text-muted-foreground sm:flex">
                    <span className="admin-signal-dot" />
                    System online
                </div>
                <Link href="/" target="_blank" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-black/10 px-3.5 text-[0.72rem] font-medium text-foreground transition-colors hover:border-black/30 hover:bg-white/60">
                    <span className="hidden sm:inline">View website</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                </Link>
            </div>
        </header>
    );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [desktopCollapsed, setDesktopCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isDesktop, setIsDesktop] = useState(false);
    const { data: authResponse } = useApiQuery<any>(["admin-auth-me"], "/admin/auth/me", undefined, { staleTime: 5 * 60 * 1000 });
    const role: AdminRole | null = authResponse?.data?.role || null;

    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    useEffect(() => {
        const query = window.matchMedia("(min-width: 1024px)");
        const updateDesktopState = () => setIsDesktop(query.matches);
        updateDesktopState();
        query.addEventListener("change", updateDesktopState);
        return () => query.removeEventListener("change", updateDesktopState);
    }, []);

    useEffect(() => {
        document.body.style.overflow = mobileOpen ? "hidden" : "";
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMobileOpen(false);
        };
        if (mobileOpen) window.addEventListener("keydown", closeOnEscape);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", closeOnEscape);
        };
    }, [mobileOpen]);

    return (
        <div className="meta-admin admin-workspace flex h-dvh overflow-hidden">
            {mobileOpen && <button type="button" className="fixed inset-0 z-40 bg-[#111116]/55 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation overlay" />}
            <AdminSidebar
                desktopCollapsed={desktopCollapsed}
                mobileOpen={mobileOpen}
                isDesktop={isDesktop}
                onDesktopToggle={() => setDesktopCollapsed((value) => !value)}
                onMobileClose={() => setMobileOpen(false)}
                role={role}
            />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <AdminHeader mobileOpen={mobileOpen} onOpenNavigation={() => setMobileOpen(true)} />
                <main className="admin-main flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    <div className="admin-content-shell">{children}</div>
                </main>
            </div>
        </div>
    );
}
