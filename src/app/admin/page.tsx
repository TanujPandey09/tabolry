"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  ScanLine,
  Users,
} from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResponsiveDataList } from "@/components/ui/responsive-data-list";
import { AdminOverviewSkeleton, ErrorState } from "@/components/ui/states";
import { cn, formatCurrency } from "@/lib/utils";

const AdminRegistrationsChart = dynamic(
  () =>
    import("@/components/charts/admin-registrations-chart").then(
      (m) => m.AdminRegistrationsChart
    ),
  {
    ssr: false,
    loading: () => <div className="h-64 w-full animate-pulse rounded-[var(--radius-control)] bg-stone-100" />,
  }
);

type DateRangeKey = "7d" | "30d" | "90d" | "all";

interface AdminOverview {
  range: DateRangeKey;
  metrics: {
    totalRestaurants: number;
    activeRestaurants: number;
    trialRestaurants: number;
    payingRestaurants: number;
    suspendedRestaurants: number;
    inactiveRestaurants: number;
    newRestaurantsInRange: number;
    totalUsers: number;
    totalScans: number;
    mrrInr: number;
    arrInr: number;
    usageRevenueInr: number;
    subscriptionCollectionsInr: number;
    failedPaymentCount: number;
    failedPaymentAmountInr: number;
    merchantFoodGmvInr: number;
    completedOrdersInRange: number;
    trialToPaidRate: number | null;
    trialToPaidDenominator: number;
    activationRate: number | null;
    activationDenominator: number;
    upcomingTrialExpirationsCount: number;
  };
  funnel: Array<{ step: string; count: number }>;
  attention: {
    expiringTrials: Array<{
      restaurantId: string;
      restaurantName: string;
      slug: string;
      trialEndsAt: string | null;
    }>;
    zeroDishRestaurants: Array<{
      id: string;
      name: string;
      slug: string;
      isPublished: boolean;
      createdAt: string;
    }>;
    failedPayments: Array<{
      id: string;
      kind: "SUBSCRIPTION" | "PAY_PER_USE_OVERDUE";
      restaurantId: string;
      restaurantName: string;
      amountInr: number;
      timestamp: string | null;
    }>;
    suspendedRestaurants: Array<{
      id: string;
      name: string;
      slug: string;
      updatedAt: string;
    }>;
  };
  registrationTrends: Array<{ date: string; label: string; registrations: number }>;
  latestRestaurants: Array<{
    id: string;
    name: string;
    slug: string;
    city: string | null;
    status: string;
    isPublished: boolean;
    createdAt: string;
    subscription?: { status: string; plan: { name: string } } | null;
    _count: { menuItems: number; tables: number; scanEvents: number; orders: number };
  }>;
}

const RANGE_OPTIONS: Array<{ key: DateRangeKey; label: string }> = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "all", label: "All time" },
];

export default function AdminOverviewPage() {
  const [range, setRange] = React.useState<DateRangeKey>("30d");
  const [data, setData] = React.useState<AdminOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async (selectedRange: DateRangeKey) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/overview?range=${selectedRange}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load platform overview");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load(range);
  }, [load, range]);

  if (loading && !data) return <AdminOverviewSkeleton />;
  if (error || !data) {
    return <ErrorState message={error || "Unable to load platform overview"} onRetry={() => load(range)} />;
  }

  const { metrics, funnel, attention } = data;
  const totalAttentionCount =
    attention.expiringTrials.length +
    attention.zeroDishRestaurants.length +
    attention.failedPayments.length +
    attention.suspendedRestaurants.length;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Platform Command Center
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Authoritative SaaS revenue, tenant activation funnel, and operational alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Reporting window"
            className="inline-flex rounded-[var(--radius-control)] border border-[var(--border)] bg-white p-0.5 text-xs font-semibold"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={cn(
                  "min-h-[36px] sm:min-h-[30px] rounded-[4px] px-2.5 transition-colors cursor-pointer",
                  range === opt.key
                    ? "bg-[#18181B] text-white"
                    : "text-[#57534E] hover:text-[#18181B]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button size="sm" asChild>
            <Link href="/admin/restaurants">
              Restaurants
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Section 1: SaaS Subscription & Usage Revenue (Strictly separated from Merchant Food GMV) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Normalized MRR
              </p>
              <IndianRupee className="h-4 w-4 text-[#E15A2B]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18181B] tabular-nums">
              {formatCurrency(metrics.mrrInr, "INR")}
            </p>
            <p className="mt-1 text-xs text-[#57534E] tabular-nums">
              ARR: {formatCurrency(metrics.arrInr, "INR")} · Active plans only
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Usage Revenue ({range})
              </p>
              <CreditCard className="h-4 w-4 text-[#78716C]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18181B] tabular-nums">
              {formatCurrency(metrics.usageRevenueInr, "INR")}
            </p>
            <p className="mt-1 text-xs text-[#57534E] tabular-nums">
              Sub collections: {formatCurrency(metrics.subscriptionCollectionsInr, "INR")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Paying vs. Trial
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18181B] tabular-nums">
              {metrics.payingRestaurants}{" "}
              <span className="text-sm font-medium text-[#78716C]">
                / {metrics.trialRestaurants} trial
              </span>
            </p>
            <p className="mt-1 text-xs text-[#57534E] tabular-nums">
              Conversion:{" "}
              {metrics.trialToPaidRate !== null
                ? `${metrics.trialToPaidRate}% (${metrics.payingRestaurants}/${metrics.trialToPaidDenominator})`
                : "No subscriptions yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Merchant Food GMV ({range})
              </p>
              <ScanLine className="h-4 w-4 text-[#78716C]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18181B] tabular-nums">
              {formatCurrency(metrics.merchantFoodGmvInr, "INR")}
            </p>
            <p className="mt-1 text-xs text-[#78716C] tabular-nums">
              {metrics.completedOrdersInRange} orders · Not Tablory revenue
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Section 2: Platform Tenants & Health Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          {
            label: "Total Restaurants",
            value: metrics.totalRestaurants,
            sub: `+${metrics.newRestaurantsInRange} in ${range}`,
            href: "/admin/restaurants",
            icon: Building2,
          },
          {
            label: "Active / Suspended",
            value: `${metrics.activeRestaurants} / ${metrics.suspendedRestaurants}`,
            sub: `${metrics.inactiveRestaurants} inactive`,
            href: "/admin/restaurants?status=SUSPENDED",
            icon: Ban,
          },
          {
            label: "Activation Rate",
            value: metrics.activationRate !== null ? `${metrics.activationRate}%` : "—",
            sub: "Usable published menus",
            href: "/admin/restaurants?onboarding=PUBLISHED",
            icon: CheckCircle2,
          },
          {
            label: "Expiring Trials (7d)",
            value: metrics.upcomingTrialExpirationsCount,
            sub: "Next 7 days",
            href: "/admin/restaurants?subscription=TRIALING",
            icon: Clock,
          },
          {
            label: "Registered Users",
            value: metrics.totalUsers,
            sub: `${metrics.totalScans.toLocaleString("en-IN")} QR scans`,
            href: "/admin/users",
            icon: Users,
          },
        ].map((item) => (
          <Link key={item.label} href={item.href} className="group block">
            <Card className="h-full transition-colors group-hover:border-[#B8AEA4]">
              <CardContent className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                    {item.label}
                  </p>
                  <item.icon className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                </div>
                <p className="mt-1.5 text-xl font-bold text-[#18181B] tabular-nums">{item.value}</p>
                <p className="mt-0.5 truncate text-[11px] text-[#78716C]">{item.sub}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Section 3: Requires Attention + Activation Funnel */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Requires Attention */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#E15A2B]" />
                Requires Attention
              </CardTitle>
              <CardDescription>
                Actionable expiring trials, incomplete menus, failed payments, and suspended tenants.
              </CardDescription>
            </div>
            <Badge variant={totalAttentionCount > 0 ? "warning" : "secondary"} className="tabular-nums">
              {totalAttentionCount} items
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {totalAttentionCount === 0 ? (
              <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] px-4 py-6 text-center text-sm text-[#57534E]">
                No immediate operational blockers detected.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] rounded-[var(--radius-control)] border border-[var(--border)]">
                {attention.failedPayments.map((fp) => (
                  <Link
                    key={`fp-${fp.id}`}
                    href={`/admin/restaurants/${fp.restaurantId}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-[#FAF8F5]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#18181B]">{fp.restaurantName}</p>
                      <p className="text-xs text-[#DC2626]">
                        {fp.kind === "PAY_PER_USE_OVERDUE" ? "Overdue Pay-Per-Use invoice" : "Failed subscription payment"} ·{" "}
                        {formatCurrency(fp.amountInr, "INR")}
                      </p>
                    </div>
                    <Badge variant="destructive" className="shrink-0">
                      Payment
                    </Badge>
                  </Link>
                ))}

                {attention.expiringTrials.map((tr) => (
                  <Link
                    key={`tr-${tr.restaurantId}`}
                    href={`/admin/restaurants/${tr.restaurantId}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-[#FAF8F5]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#18181B]">{tr.restaurantName}</p>
                      <p className="text-xs text-[#57534E]">
                        Trial ends{" "}
                        {tr.trialEndsAt
                          ? new Date(tr.trialEndsAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })
                          : "soon"}
                      </p>
                    </div>
                    <Badge variant="warning" className="shrink-0">
                      Trial Expiring
                    </Badge>
                  </Link>
                ))}

                {attention.zeroDishRestaurants.map((zd) => (
                  <Link
                    key={`zd-${zd.id}`}
                    href={`/admin/restaurants/${zd.id}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-[#FAF8F5]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#18181B]">{zd.name}</p>
                      <p className="text-xs text-[#57534E]">
                        0 menu items added · {zd.isPublished ? "Published empty" : "Draft"}
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      Incomplete
                    </Badge>
                  </Link>
                ))}

                {attention.suspendedRestaurants.map((sr) => (
                  <Link
                    key={`sr-${sr.id}`}
                    href={`/admin/restaurants/${sr.id}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-[#FAF8F5]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#18181B]">{sr.name}</p>
                      <p className="text-xs text-[#57534E]">Suspended restaurant account</p>
                    </div>
                    <Badge variant="destructive" className="shrink-0">
                      Suspended
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activation Funnel */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Trial &amp; Activation Funnel</CardTitle>
            <CardDescription>
              Cumulative progression from signup to paying subscription (zero-dish menus excluded from usable).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {funnel.map((stage, idx) => {
              const base = funnel[0]?.count || 1;
              const pct = Math.min(100, Math.round((stage.count / Math.max(1, base)) * 100));
              return (
                <div key={stage.step} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#18181B]">
                      {idx + 1}. {stage.step}
                    </span>
                    <span className="font-semibold text-[#57534E] tabular-nums">
                      {stage.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-[#E15A2B] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Section 4: Registration Trends */}
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Registration Trends</CardTitle>
          <CardDescription>Daily new restaurant signups ({range === "all" ? "last 30 days" : `last ${range}`})</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <AdminRegistrationsChart data={data.registrationTrends} />
          </div>
        </CardContent>
      </Card>

      {/* Section 5: Recently Registered Restaurants */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recently Registered Restaurants</CardTitle>
            <CardDescription>Click any restaurant to inspect billing, team, and operational activity.</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/restaurants">View All</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-4 pt-0 md:p-0">
          <ResponsiveDataList
            data={data.latestRestaurants}
            keyExtractor={(r) => r.id}
            tableWrapperClassName="rounded-none border-0"
            columns={[
              {
                id: "restaurant",
                header: "Restaurant",
                cell: (r) => (
                  <Link href={`/admin/restaurants/${r.id}`} className="group block">
                    <p className="font-semibold text-[#18181B] group-hover:text-[#E15A2B]">
                      {r.name}
                    </p>
                    <p className="font-mono text-xs text-[#78716C]">/menu/{r.slug}</p>
                  </Link>
                ),
              },
              {
                id: "city",
                header: "City",
                cell: (r) => r.city || "—",
              },
              {
                id: "status",
                header: "Status",
                cell: (r) => (
                  <Badge
                    variant={
                      r.status === "ACTIVE"
                        ? "success"
                        : r.status === "SUSPENDED"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {r.status}
                  </Badge>
                ),
              },
              {
                id: "plan",
                header: "Subscription",
                cell: (r) => (
                  <span className="text-xs font-medium text-[#57534E]">
                    {r.subscription?.plan?.name || "None"} ({r.subscription?.status || "N/A"})
                  </span>
                ),
              },
              {
                id: "stats",
                header: "Dishes / Tables / Orders",
                headerClassName: "text-right",
                cellClassName: "text-right text-xs font-medium text-[#57534E] tabular-nums",
                cell: (r) => `${r._count.menuItems} / ${r._count.tables} / ${r._count.orders}`,
              },
            ]}
            renderMobileCard={(r) => (
              <Link
                href={`/admin/restaurants/${r.id}`}
                className="block min-w-0 rounded-[var(--radius-card)] border border-[var(--border)] bg-[#FAF8F5]/60 p-3.5 space-y-2"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#18181B]">{r.name}</p>
                    <p className="truncate font-mono text-xs text-[#78716C]">/menu/{r.slug}</p>
                  </div>
                  <Badge
                    variant={
                      r.status === "ACTIVE"
                        ? "success"
                        : r.status === "SUSPENDED"
                          ? "destructive"
                          : "secondary"
                    }
                    className="shrink-0"
                  >
                    {r.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2 text-xs text-[#57534E]">
                  <span className="truncate">
                    {r.city || "—"} · {r.subscription?.plan?.name || "None"}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[#18181B]">
                    {r._count.menuItems} dishes · {r._count.tables} tables · {r._count.orders} orders
                  </span>
                </div>
              </Link>
            )}
          />
        </CardContent>
      </Card>
    </div>
  );
}
