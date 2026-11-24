"use client";

import Link from "next/link";
import {
    ArrowRight,
    Clock,
    DollarSign,
    Package,
    ShoppingCart,
    Store,
    Tag,
    Users,
} from "lucide-react";
import { useApiQuery } from "@/hooks/api/useApiQuery";

type Stats = {
    totalUsers: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
    totalGrossSales: number;
    totalNetRevenue: number;
    totalDiscount: number;
    totalMarketplaceFee: number;
    totalCogs: number;
    totalExpenses: number;
    grossProfit: number;
    netProfit: number;
    grossMargin: number;
    netMargin: number;
    expenseBreakdown: Array<{ category: string; amount: number }>;
    productProfit: Array<{
        productId: string;
        name: string;
        label: string | null;
        unitsSold: number;
        revenue: number;
        cogs: number;
        grossProfit: number;
    }>;
    pendingOrders: number;
    recentOrders: any[];
};

function formatCurrency(value: number) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}

function formatPercentage(value: number) {
    return `${Number(value || 0).toFixed(1)}%`;
}

function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function MetricCard({
    index,
    label,
    value,
    detail,
    icon: Icon,
    primary = false,
}: {
    index: number;
    label: string;
    value: string | number;
    detail?: string;
    icon: React.ComponentType<{ className?: string }>;
    primary?: boolean;
}) {
    return (
        <article className={`admin-stat-card ${primary ? "admin-stat-card--primary" : ""}`}>
            <div className="relative z-10 flex h-full flex-col justify-between gap-7">
                <div className="flex items-start justify-between gap-4">
                    <span className={`font-mono text-[0.62rem] tracking-[0.12em] ${primary ? "text-white/36" : "text-muted-foreground"}`}>
                        {String(index).padStart(2, "0")}
                    </span>
                    <Icon className={`h-4 w-4 ${primary ? "text-[#83a3ff]" : "text-muted-foreground"}`} />
                </div>
                <div>
                    <p className={`text-[0.66rem] font-semibold uppercase tracking-[0.14em] ${primary ? "text-white/48" : "text-muted-foreground"}`}>
                        {label}
                    </p>
                    <p className={`mt-2 text-[clamp(1.15rem,2vw,1.65rem)] font-semibold leading-tight tracking-[-0.045em] ${primary ? "text-white" : "text-foreground"}`}>
                        {value}
                    </p>
                    {detail && <p className={`mt-2 text-xs ${primary ? "text-white/40" : "text-muted-foreground"}`}>{detail}</p>}
                </div>
            </div>
        </article>
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        pending_review: "border-amber-500/20 bg-amber-500/10 text-amber-700",
        processing: "border-blue-500/20 bg-blue-500/10 text-blue-700",
        completed: "border-emerald-600/20 bg-emerald-500/10 text-emerald-700",
        cancelled: "border-red-500/20 bg-red-500/10 text-red-700",
    };

    return (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[0.66rem] font-medium ${styles[status] || styles.pending_review}`}>
            {status.replace(/_/g, " ").replace(/\b\w/g, (character) => character.toUpperCase())}
        </span>
    );
}

export default function AdminDashboardPage() {
    const { data: statsResponse, isLoading: loading } = useApiQuery<{
        success: boolean;
        data: Stats;
    }>(["admin-stats"], "/admin/stats", undefined, { staleTime: 60 * 1000 });
    const stats = statsResponse?.data || null;

    if (loading) {
        return (
            <div className="space-y-7" aria-label="Loading dashboard">
                <div className="h-44 animate-pulse rounded-2xl bg-black/[0.045]" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <div key={index} className="h-40 animate-pulse rounded-2xl bg-black/[0.045]" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 lg:space-y-10">
            <section className="grid gap-7 border-b border-black/10 pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.45fr)] lg:items-end lg:pb-10">
                <div>
                    <p className="admin-kicker mb-5 flex items-center gap-3">
                        <span className="admin-signal-dot" />
                        Business overview
                    </p>
                    <h2 className="admin-page-title text-foreground">Dashboard.</h2>
                </div>
                <div className="lg:pb-1">
                    <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                        A live view of revenue, product economics, and the operational signals that need attention today.
                    </p>
                    <Link href="/panel-xyz123/orders/new" className="mt-5 inline-flex min-h-11 items-center gap-3 rounded-full bg-[#1d1d21] px-5 text-xs font-medium text-white transition-transform hover:-translate-y-0.5">
                        Create new order
                        <ArrowRight className="h-3.5 w-3.5 text-[#83a3ff]" />
                    </Link>
                </div>
            </section>

            {(stats?.pendingOrders || 0) > 0 && (
                <section className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-700/15 bg-[#f4ead1] p-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-amber-800/15 bg-white/45 text-amber-800">
                            <Clock className="h-4 w-4" />
                        </span>
                        <div>
                            <p className="text-sm font-semibold text-amber-950">Review queue needs attention</p>
                            <p className="mt-0.5 text-xs text-amber-900/60">{stats?.pendingOrders} order(s) are waiting for review.</p>
                        </div>
                    </div>
                    <Link href="/panel-xyz123/orders" className="inline-flex items-center gap-2 text-xs font-semibold text-amber-950 hover:underline">
                        Open orders <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </section>
            )}

            <section className="space-y-4">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="admin-kicker">01 / Finance</p>
                        <h3 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-foreground">Financial pulse</h3>
                    </div>
                    <p className="hidden max-w-md text-right text-xs leading-relaxed text-muted-foreground md:block">
                        Net revenue minus order-level COGS and recorded operating expenses.
                    </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard index={1} label="Net revenue" value={formatCurrency(stats?.totalNetRevenue || 0)} icon={DollarSign} primary />
                    <MetricCard index={2} label="Net profit" value={formatCurrency(stats?.netProfit || 0)} detail={`${formatPercentage(stats?.netMargin || 0)} net margin`} icon={DollarSign} primary />
                    <MetricCard index={3} label="Gross sales" value={formatCurrency(stats?.totalGrossSales || 0)} icon={DollarSign} />
                    <MetricCard index={4} label="Gross profit" value={formatCurrency(stats?.grossProfit || 0)} detail={`${formatPercentage(stats?.grossMargin || 0)} gross margin`} icon={DollarSign} />
                    <MetricCard index={5} label="COGS" value={formatCurrency(stats?.totalCogs || 0)} icon={Package} />
                    <MetricCard index={6} label="Expenses" value={formatCurrency(stats?.totalExpenses || 0)} icon={Tag} />
                    <MetricCard index={7} label="Total discount" value={formatCurrency(stats?.totalDiscount || 0)} icon={Tag} />
                    <MetricCard index={8} label="Marketplace fee" value={formatCurrency(stats?.totalMarketplaceFee || 0)} icon={Store} />
                </div>
            </section>

            <section className="grid gap-4 xl:grid-cols-2">
                <div className="admin-panel">
                    <div className="admin-panel-header">
                        <div>
                            <p className="admin-kicker">02 / Product economics</p>
                            <h3 className="mt-2 text-lg font-semibold tracking-[-0.035em] text-foreground">Gross profit by product</h3>
                        </div>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border text-muted-foreground">
                                    <th className="px-5 py-3.5 text-left font-medium">Product</th>
                                    <th className="px-5 py-3.5 text-left font-medium">Units</th>
                                    <th className="px-5 py-3.5 text-left font-medium">COGS</th>
                                    <th className="px-5 py-3.5 text-left font-medium">Profit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(stats?.productProfit || []).slice(0, 7).map((product) => (
                                    <tr key={product.productId} className="border-b border-border/60 last:border-b-0">
                                        <td className="px-5 py-3.5">
                                            <p className="font-medium text-foreground">{product.name}</p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">{product.label || "Unlabelled"}</p>
                                        </td>
                                        <td className="px-5 py-3.5 text-muted-foreground">{product.unitsSold}</td>
                                        <td className="px-5 py-3.5 text-muted-foreground">{formatCurrency(product.cogs)}</td>
                                        <td className="px-5 py-3.5 font-medium text-foreground">{formatCurrency(product.grossProfit)}</td>
                                    </tr>
                                ))}
                                {(!stats?.productProfit || stats.productProfit.length === 0) && (
                                    <tr><td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">No product profit data yet</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="admin-panel">
                    <div className="admin-panel-header">
                        <div>
                            <p className="admin-kicker">03 / Cost structure</p>
                            <h3 className="mt-2 text-lg font-semibold tracking-[-0.035em] text-foreground">Expenses by category</h3>
                        </div>
                        <Tag className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border text-muted-foreground">
                                    <th className="px-5 py-3.5 text-left font-medium">Category</th>
                                    <th className="px-5 py-3.5 text-right font-medium">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(stats?.expenseBreakdown || []).map((expense) => (
                                    <tr key={expense.category} className="border-b border-border/60 last:border-b-0">
                                        <td className="px-5 py-4 text-foreground">{expense.category}</td>
                                        <td className="px-5 py-4 text-right font-medium text-foreground">{formatCurrency(expense.amount)}</td>
                                    </tr>
                                ))}
                                {(!stats?.expenseBreakdown || stats.expenseBreakdown.length === 0) && (
                                    <tr><td colSpan={2} className="px-5 py-12 text-center text-muted-foreground">No expenses recorded yet</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            <section className="space-y-4">
                <div>
                    <p className="admin-kicker">04 / Operations</p>
                    <h3 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-foreground">Workspace volume</h3>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <MetricCard index={9} label="Total orders" value={stats?.totalOrders || 0} icon={ShoppingCart} />
                    <MetricCard index={10} label="Total products" value={stats?.totalProducts || 0} icon={Package} />
                    <MetricCard index={11} label="Total users" value={stats?.totalUsers || 0} icon={Users} />
                </div>
            </section>

            <section className="admin-panel">
                <div className="admin-panel-header">
                    <div>
                        <p className="admin-kicker">05 / Live orders</p>
                        <h3 className="mt-2 text-lg font-semibold tracking-[-0.035em] text-foreground">Most recent activity</h3>
                    </div>
                    <Link href="/panel-xyz123/orders" className="inline-flex items-center gap-2 text-xs font-medium text-foreground hover:underline">
                        View all <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-border text-muted-foreground">
                                <th className="px-5 py-3.5 text-left font-medium">Order ID</th>
                                <th className="px-5 py-3.5 text-left font-medium">Customer</th>
                                <th className="px-5 py-3.5 text-left font-medium">Total</th>
                                <th className="px-5 py-3.5 text-left font-medium">Status</th>
                                <th className="px-5 py-3.5 text-left font-medium">Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats?.recentOrders || []).map((order: any) => (
                                <tr key={order.id} className="border-b border-border/60 last:border-b-0">
                                    <td className="px-5 py-4">
                                        <Link href={`/panel-xyz123/orders/${order.id}`} className="font-mono text-xs text-foreground hover:underline">
                                            {order.id.slice(0, 8)}…
                                        </Link>
                                    </td>
                                    <td className="px-5 py-4 text-foreground">{order.shipping_name || "Guest"}</td>
                                    <td className="px-5 py-4 font-medium text-foreground">{formatCurrency(order.total_price)}</td>
                                    <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                                    <td className="whitespace-nowrap px-5 py-4 text-xs text-muted-foreground">{formatDate(order.created_at)}</td>
                                </tr>
                            ))}
                            {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                                <tr><td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">No orders yet</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
