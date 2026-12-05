"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Palette,
  Plus,
  QrCode,
  Receipt,
  ScanLine,
  ShoppingBag,
  Table2,
  UtensilsCrossed,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatusBadge } from "@/components/ui/status-badge";
import { DashboardSkeleton, ErrorState } from "@/components/ui/states";
import { DishSalesTracker } from "@/components/dashboard/dish-sales-tracker";
import { MobileDashboardView } from "@/components/dashboard/mobile-dashboard-view";
import { cn, formatCurrency } from "@/lib/utils";
import { fetchCachedJson, getCachedData, setCachedData } from "@/lib/client-cache";
import { resolveSubscriptionState } from "@/lib/subscription-state";

type PeriodKey = "today" | "yesterday" | "7d" | "30d";

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7d" },
  { key: "30d", label: "Last 30d" },
];

interface DashboardData {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
    isPublished: boolean;
    menuMode?: "VIEW_ONLY" | "ORDERING";
    billingModel?: "SUBSCRIPTION" | "PAY_PER_USE";
    currency: string;
    subscription?: {
      status: string;
      trialEndsAt: string | null;
      currentPeriodEnd?: string | null;
      billingCycle: string;
      plan: { name: string; code: string };
    } | null;
  };
  stats: {
    categoriesCount: number;
    menuItemsCount: number;
    tablesCount: number;
    totalScans: number;
    activeOrdersCount?: number;
  };
}

interface AnalyticsOverview {
  timezone: string;
  menuMode: string;
  summary: {
    totalScans: number;
    todayScans: number;
    periodScans: number;
  };
  sales: {
    collectedSales: number;
    paidOrdersCount: number;
    digitalOrdersCount: number;
    averageOrderValue: number;
  };
  operations: {
    occupiedTables: number;
    totalTables: number;
    paymentDue: number;
    unpaidOrdersCount: number;
    liveQueue: {
      PENDING: number;
      CONFIRMED: number;
      PREPARING: number;
      SERVED: number;
    };
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    orderType: string;
    totalAmount: number;
    tableNumber: string | null;
    createdAt: string;
  }>;
}

const DASHBOARD_CURRENT_URL = "/api/restaurants/current?include=stats";

function formatTimeInTz(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleTimeString();
  }
}

export default function DashboardOverviewPage() {
  const [period, setPeriod] = React.useState<PeriodKey>("today");
  const [data, setData] = React.useState<DashboardData | null>(
    () => getCachedData<DashboardData>(DASHBOARD_CURRENT_URL) ?? null
  );
  const analyticsUrl = `/api/analytics?period=${period}`;
  const [analytics, setAnalytics] = React.useState<AnalyticsOverview | null>(
    () => getCachedData<AnalyticsOverview>(analyticsUrl) ?? null
  );
  const [loading, setLoading] = React.useState(() => !getCachedData(DASHBOARD_CURRENT_URL));
  const [refreshing, setRefreshing] = React.useState(false);
  const [isOnline, setIsOnline] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [toggling, setToggling] = React.useState(false);

  const loadData = React.useCallback(async () => {
    const cachedRest = getCachedData<DashboardData>(DASHBOARD_CURRENT_URL);
    if (!cachedRest) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const [restJson, analyticsJson] = await Promise.all([
        fetchCachedJson<DashboardData>(DASHBOARD_CURRENT_URL, { force: true }),
        fetchCachedJson<AnalyticsOverview>(analyticsUrl, { force: true }),
      ]);
      setData(restJson);
      setAnalytics(analyticsJson);
    } catch (err) {
      if (!cachedRest) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [analyticsUrl]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // PWA standalone resume & online reconnection freshness
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onOnline = () => {
      setIsOnline(true);
      void loadData();
    };
    const onOffline = () => setIsOnline(false);
    const onVisible = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void loadData();
      }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadData]);

  async function togglePublish(next: boolean) {
    setToggling(true);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update publish status");
      setData((prev) => {
        const nextData = prev ? { ...prev, restaurant: json.restaurant } : prev;
        if (nextData) setCachedData(DASHBOARD_CURRENT_URL, nextData);
        return nextData;
      });
      toast.success(next ? "Public digital menu is now live" : "Menu set to draft");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setToggling(false);
    }
  }

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return <ErrorState message={error || "Unable to load dashboard"} onRetry={loadData} />;
  }

  const { restaurant, stats } = data;
  const isViewOnly = (analytics?.menuMode || restaurant.menuMode) === "VIEW_ONLY";
  const timeZone = analytics?.timezone || "Asia/Kolkata";
  const subState = resolveSubscriptionState({
    billingModel: restaurant.billingModel,
    subscription: restaurant.subscription,
  });
  const trialDaysLeft = subState.trialDaysRemaining;
  const isTrial = subState.isTrial;

  const pendingCount = analytics?.operations.liveQueue.PENDING ?? 0;
  const paymentDue = analytics?.operations.paymentDue ?? 0;
  const needsSetup = stats.menuItemsCount === 0 || !restaurant.isPublished;

  const attentionItems: Array<{ id: string; title: string; detail: string; href: string; cta: string }> = [];
  if (!isViewOnly && pendingCount > 0) {
    attentionItems.push({
      id: "pending-orders",
      title: `${pendingCount} new ${pendingCount === 1 ? "order" : "orders"} awaiting acceptance`,
      detail: "Review and send to kitchen from Live Orders.",
      href: "/dashboard/orders",
      cta: "Open Live Orders",
    });
  }
  if (!isViewOnly && paymentDue > 0) {
    attentionItems.push({
      id: "payment-due",
      title: `${formatCurrency(paymentDue)} in unsettled table bills`,
      detail: `${analytics?.operations.unpaidOrdersCount ?? 0} unpaid orders currently open.`,
      href: "/dashboard/orders",
      cta: "Review Bills",
    });
  }
  if (!restaurant.isPublished) {
    attentionItems.push({
      id: "draft-menu",
      title: "Your digital menu is currently a draft",
      detail: "Guests scanning QR codes cannot see your menu until you publish.",
      href: stats.menuItemsCount === 0 ? "/dashboard/menu" : "/dashboard/appearance",
      cta: stats.menuItemsCount === 0 ? "Add Menu Items" : "Preview & Publish",
    });
  }
  if (isTrial && trialDaysLeft <= 5) {
    attentionItems.push({
      id: "trial-expiring",
      title: `Free trial ends in ${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"}`,
      detail: "Choose Standard or Pay Per Use in Billing to keep your menu uninterrupted.",
      href: "/dashboard/billing",
      cta: "Manage Billing",
    });
  }

  const periodLabel = PERIOD_OPTIONS.find((p) => p.key === period)?.label ?? "Today";

  return (
    <>
      {/* Stage C.0: Native Mobile & Tablet PWA Dashboard (< 1024px) */}
      <MobileDashboardView
        restaurant={restaurant}
        stats={stats}
        analytics={analytics}
        period={period}
        onPeriodChange={setPeriod}
        togglingPublish={toggling}
        onTogglePublish={togglePublish}
        isRefreshing={refreshing}
        onRefresh={() => void loadData()}
        isOnline={isOnline}
        attentionItems={attentionItems}
        needsSetup={needsSetup}
      />

      {/* Approved Desktop Dashboard (1024px+ Preserved) */}
      <div className="hidden lg:block space-y-6">
      {/* 1. Shared PageHeader + Reporting Period + Publish Control */}
      <PageHeader
        title="Restaurant overview"
        description="Monitor your restaurant's performance and daily service."
        status={
          <StatusBadge
            status={restaurant.isPublished ? "PUBLISHED" : "DRAFT"}
            label={restaurant.isPublished ? "Menu published" : "Draft menu"}
          />
        }
        secondaryActions={
          <SegmentedControl
            ariaLabel="Reporting period"
            value={period}
            onChange={(val) => setPeriod(val)}
            options={PERIOD_OPTIONS.map((opt) => ({
              value: opt.key,
              label: opt.label,
            }))}
            className="bg-white"
          />
        }
        primaryAction={
          <div className="flex min-h-[var(--touch-target-min)] sm:min-h-[36px] items-center gap-2.5 rounded-[var(--radius-control)] border border-[#E7E2DD] bg-white px-3 py-1.5">
            <span className="text-xs font-medium text-[#57534E]">Live</span>
            <Switch
              checked={restaurant.isPublished}
              disabled={toggling}
              onCheckedChange={togglePublish}
              aria-label="Toggle public menu status"
            />
          </div>
        }
      />

      {/* 2. Primary KPI Strip (Operating-Mode-Aware) */}
      {isViewOnly ? (
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span>QR scans ({periodLabel})</span>
                <ScanLine className="h-4 w-4 text-[#E15A2B]" />
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#18181B] tabular-nums">
                {(analytics?.summary.periodScans ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                {stats.totalScans.toLocaleString("en-IN")} all-time scans
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span>Menu items</span>
                <UtensilsCrossed className="h-4 w-4 text-[#78716C]" />
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#18181B] tabular-nums">
                {stats.menuItemsCount}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">In {stats.categoriesCount} categories</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span>Table QR codes</span>
                <Table2 className="h-4 w-4 text-[#78716C]" />
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#18181B] tabular-nums">
                {stats.tablesCount}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">Plus 1 general menu QR</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span>Operating mode</span>
                <QrCode className="h-4 w-4 text-[#78716C]" />
              </div>
              <p className="mt-2 text-lg font-bold text-[#18181B]">View-Only Menu</p>
              <p className="mt-1 text-xs text-[#78716C]">Cart &amp; ordering hidden</p>
            </CardContent>
          </Card>
        </section>
      ) : (
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Card className="col-span-2 lg:col-span-1 border-[#E15A2B]/25 bg-white">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span>Collected sales · {periodLabel}</span>
                <Receipt className="h-4 w-4 text-[#059669]" />
              </div>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#18181B] tabular-nums sm:mt-2 sm:text-3xl">
                {formatCurrency(analytics?.sales.collectedSales ?? 0)}
              </p>
              <p className="mt-0.5 text-xs text-[#78716C] sm:mt-1">
                {analytics?.sales.paidOrdersCount ?? 0} confirmed paid orders
              </p>
            </CardContent>
          </Card>

          <Card title="Non-cancelled orders in selected period">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span className="truncate">Orders · {periodLabel}</span>
                <ShoppingBag className="h-4 w-4 shrink-0 text-[#E15A2B]" />
              </div>
              <p className="mt-1.5 text-xl font-bold tracking-tight text-[#18181B] tabular-nums sm:mt-2 sm:text-3xl">
                {analytics?.sales.digitalOrdersCount ?? 0}
              </p>
              <p className="mt-1 hidden text-xs text-[#78716C] sm:block">Excludes cancelled orders</p>
            </CardContent>
          </Card>

          <Card title="Tables with an active dining session right now">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                <span className="truncate">Occupied · Live</span>
                <Table2 className="h-4 w-4 shrink-0 text-[#78716C]" />
              </div>
              <p className="mt-1.5 text-xl font-bold tracking-tight text-[#18181B] tabular-nums sm:mt-2 sm:text-3xl">
                {analytics?.operations.occupiedTables ?? 0}
                <span className="text-sm font-medium text-[#78716C] sm:text-base">
                  {" "}
                  / {analytics?.operations.totalTables ?? stats.tablesCount}
                </span>
              </p>
              <p className="mt-1 hidden text-xs text-[#78716C] sm:block">
                Active open sessions right now
              </p>
            </CardContent>
          </Card>

          <Card className="col-span-2 lg:col-span-1" title="Unpaid open orders right now">
            <CardContent className="flex items-center justify-between p-3.5 sm:block sm:p-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#78716C] sm:justify-between">
                  <span>Payment due · Live</span>
                  <Clock className="hidden h-4 w-4 text-[#D97706] sm:inline" />
                </div>
                <p className="mt-1 text-xl font-bold tracking-tight text-[#18181B] tabular-nums sm:mt-2 sm:text-3xl">
                  {formatCurrency(paymentDue)}
                </p>
              </div>
              <p className="text-xs font-medium text-[#78716C] sm:mt-1 sm:font-normal">
                {analytics?.operations.unpaidOrdersCount ?? 0} unpaid open
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      {/* 3. Operational Attention Items (Only when relevant) */}
      {attentionItems.length > 0 && (
        <section className="space-y-2.5">
          {attentionItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                <div>
                  <p className="text-sm font-semibold text-[#18181B]">{item.title}</p>
                  <p className="text-xs text-[#57534E]">{item.detail}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild className="shrink-0 bg-white">
                <Link href={item.href}>
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ))}
        </section>
      )}

      {/* 4. First-Time Setup Guidance (Hidden once published with menu items) */}
      {needsSetup && (
        <Card>
          <CardHeader>
            <CardTitle>Finish setting up your restaurant</CardTitle>
            <CardDescription>
              Complete these steps to launch your live QR menu for guests.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {[
              {
                done: stats.menuItemsCount > 0,
                label: "Add or import menu items",
                href: "/dashboard/menu",
              },
              {
                done: stats.tablesCount > 0,
                label: "Create table QR codes",
                href: "/dashboard/tables",
              },
              {
                done: restaurant.isPublished,
                label: "Publish your digital menu",
                href: "/dashboard/appearance",
              },
            ].map((step) => (
              <Link
                key={step.label}
                href={step.href}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#E7E2DD] bg-[#FAF8F5] px-4 py-3 text-sm font-medium text-[#18181B] transition-colors hover:border-stone-300 hover:bg-white"
              >
                <span className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={cn(
                      "h-4 w-4 shrink-0",
                      step.done ? "text-[#059669]" : "text-stone-300"
                    )}
                  />
                  <span className={step.done ? "line-through text-[#78716C]" : ""}>
                    {step.label}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#78716C]" />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 5. Main 65:35 Operational & Performance Workspace (Mobile prioritizes Live Service & Recent Orders) */}
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Left (~65%): Recent Orders + Top-Selling Dishes */}
        <div className="order-2 space-y-5 lg:order-1 lg:col-span-8 lg:space-y-6">
          {!isViewOnly && (
            <DishSalesTracker
              compactMobile
              defaultPeriod={period === "30d" ? "month" : period === "7d" ? "week" : "today"}
            />
          )}

          {!isViewOnly && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 sm:pb-4">
                <div>
                  <CardTitle>Recent orders</CardTitle>
                  <CardDescription>Latest non-cancelled orders</CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild className="min-h-[36px]">
                  <Link href="/dashboard/orders">View all</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {!analytics || analytics.recentOrders.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#78716C]">
                    No orders yet. Once guests scan and order, recent activity appears here.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E7E2DD]">
                    {analytics.recentOrders.slice(0, 6).map((order) => (
                      <Link
                        key={order.id}
                        href="/dashboard/orders"
                        className="flex flex-col gap-1.5 py-3 transition-colors hover:bg-[#FAF8F5]/60 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex items-baseline justify-between gap-2 sm:block sm:min-w-0">
                          <p className="truncate text-sm font-semibold text-[#18181B]">
                            {order.tableNumber
                              ? `Table ${order.tableNumber}`
                              : order.orderType === "TAKEAWAY"
                                ? "Takeaway"
                                : "Delivery"}
                            <span className="ml-1.5 font-normal text-[#78716C]">
                              #{order.orderNumber}
                            </span>
                          </p>
                          <span className="shrink-0 text-sm font-bold text-[#18181B] tabular-nums sm:hidden">
                            {formatCurrency(order.totalAmount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:gap-2.5">
                          <span className="text-xs text-[#78716C] sm:hidden">
                            {formatTimeInTz(order.createdAt, timeZone)}
                          </span>
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <span className="hidden text-xs text-[#78716C] sm:inline">
                              {formatTimeInTz(order.createdAt, timeZone)}
                            </span>
                            <StatusBadge status={order.status} />
                            <StatusBadge status={order.paymentStatus} />
                            <span className="hidden min-w-[68px] text-right text-sm font-bold text-[#18181B] tabular-nums sm:inline">
                              {formatCurrency(order.totalAmount)}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right (~35%): Live Service Queue + Quick Actions (Shown first on mobile for operations) */}
        <div className="order-1 space-y-5 lg:order-2 lg:col-span-4 lg:space-y-6">
          {!isViewOnly && (
            <Card>
              <CardHeader className="pb-4">
                <CardTitle>Live service queue</CardTitle>
                <CardDescription>Current active orders across your floor</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(
                  [
                    { key: "PENDING", label: "New orders", count: analytics?.operations.liveQueue.PENDING ?? 0 },
                    { key: "CONFIRMED", label: "Confirmed", count: analytics?.operations.liveQueue.CONFIRMED ?? 0 },
                    { key: "PREPARING", label: "Preparing", count: analytics?.operations.liveQueue.PREPARING ?? 0 },
                    { key: "SERVED", label: "Served", count: analytics?.operations.liveQueue.SERVED ?? 0 },
                  ] as const
                ).map((row) => (
                  <Link
                    key={row.key}
                    href="/dashboard/orders"
                    className="flex items-center justify-between rounded-lg border border-[#E7E2DD] bg-[#FAF8F5] px-3.5 py-2.5 transition-colors hover:border-stone-300 hover:bg-white"
                  >
                    <StatusBadge status={row.key} label={row.label} />
                    <span className="text-base font-bold text-[#18181B] tabular-nums">
                      {row.count}
                    </span>
                  </Link>
                ))}
                <Button asChild className="mt-2 w-full">
                  <Link href="/dashboard/orders">
                    Open Live Orders
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-4">
              <CardTitle>Quick actions</CardTitle>
              <CardDescription>Jump straight to daily tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: "Add or import menu items", href: "/dashboard/menu", icon: Plus },
                { label: "Manage tables & QR codes", href: "/dashboard/tables", icon: QrCode },
                { label: "Customize menu appearance", href: "/dashboard/appearance", icon: Palette },
                { label: "View full analytics", href: "/dashboard/analytics", icon: ScanLine },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center justify-between rounded-lg border border-[#E7E2DD] px-3.5 py-2.5 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#FAF8F5]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[#E15A2B]" />
                      {action.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#78716C]" />
                  </Link>
                );
              })}
              <Link
                href={`/menu/${restaurant.slug}`}
                target="_blank"
                className="flex items-center justify-between rounded-lg border border-[#E7E2DD] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-semibold text-[#C94A1E] transition-colors hover:bg-[#FDF0E9]"
              >
                <span>Preview live guest menu</span>
                <ExternalLink className="h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </>
  );
}
