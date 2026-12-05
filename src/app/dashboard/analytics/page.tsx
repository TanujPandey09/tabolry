"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { BarChart3, QrCode, Receipt, ScanLine, ShoppingBag, TrendingUp } from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ResponsiveDataList } from "@/components/ui/responsive-data-list";
import { EmptyState, ErrorState, AnalyticsSkeleton } from "@/components/ui/states";
import { DishSalesTracker } from "@/components/dashboard/dish-sales-tracker";
import { formatCurrency } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

const ScanTrendsChart = dynamic(
  () => import("@/components/charts/scan-trends-chart").then((m) => m.ScanTrendsChart),
  {
    ssr: false,
    loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-stone-100" />,
  }
);

interface AnalyticsData {
  timezone?: string;
  menuMode?: string;
  summary: {
    totalScans: number;
    todayScans: number;
    last7DaysScans: number;
    periodScans: number;
    days: number;
  };
  sales?: {
    collectedSales: number;
    paidOrdersCount: number;
    digitalOrdersCount: number;
    averageOrderValue: number;
  };
  dailyTrends: Array<{ date: string; label: string; scans: number; collectedSales?: number; orders?: number }>;
  tableStats: Array<{
    tableId: string;
    tableNumber: string;
    label: string | null;
    scans: number;
  }>;
  mostScannedQRs: Array<{
    name: string;
    type: "GENERAL" | "TABLE";
    scans: number;
  }>;
  deviceBreakdown: Array<{ device: string; scans: number }>;
}

export default function AnalyticsPage() {
  const [days, setDays] = React.useState<7 | 14 | 30>(14);
  const url = `/api/analytics?days=${days}`;
  const [data, setData] = React.useState<AnalyticsData | null>(
    () => getCachedData<AnalyticsData>(url) ?? null
  );
  const [loading, setLoading] = React.useState(() => !getCachedData(url));
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const cached = getCachedData<AnalyticsData>(url);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const json = await fetchCachedJson<AnalyticsData>(url, { force: true });
      setData(json);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load analytics");
      }
    } finally {
      setLoading(false);
    }
  }, [url]);

  React.useEffect(() => {
    load();
  }, [load]);

  if (loading) return <AnalyticsSkeleton />;
  if (error || !data) return <ErrorState message={error || "Failed to load analytics"} onRetry={load} />;

  const isViewOnly = data.menuMode === "VIEW_ONLY";
  const timeZone = data.timezone || "Asia/Kolkata";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurant analytics"
        description={`Confirmed sales, digital order volume, and QR menu engagement (${timeZone}).`}
        primaryAction={
          <SegmentedControl
            ariaLabel="Analytics reporting window"
            value={String(days)}
            onChange={(val) => setDays(Number(val) as 7 | 14 | 30)}
            options={[
              { value: "7", label: "Last 7d" },
              { value: "14", label: "Last 14d" },
              { value: "30", label: "Last 30d" },
            ]}
            className="bg-white"
          />
        }
      />

      {/* Sales & Order Performance (Ordering mode only) */}
      {!isViewOnly && data.sales && (
        <section className="space-y-4">
          <h2 className="hidden lg:block text-base font-semibold text-[#18181B]">
            Sales &amp; order performance (Last {days} days)
          </h2>

          {/* Mobile & Tablet Obsidian Financial Anchor (< lg, matches Stage C.0 native visual language) */}
          <div className="space-y-3 lg:hidden">
            <div className="min-w-0 rounded-2xl bg-[#18181B] p-4 min-[360px]:p-5 text-white">
              <p className="text-xs font-medium text-stone-400">
                Collected sales · Last {days}d
              </p>
              <p className="mt-1.5 text-[clamp(1.875rem,7vw,2.25rem)] font-bold leading-[1.1] tracking-tight text-white tabular-nums break-words">
                {formatCurrency(data.sales.collectedSales)}
              </p>
              <p className="mt-1 text-xs text-stone-400 tabular-nums">
                {data.sales.paidOrdersCount.toLocaleString("en-IN")} confirmed paid{" "}
                {data.sales.paidOrdersCount === 1 ? "order" : "orders"}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-stone-400">Digital orders</p>
                  <p className="mt-0.5 text-xl font-bold text-white tabular-nums">
                    {data.sales.digitalOrdersCount.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-stone-400">Avg. paid order</p>
                  <p className="mt-0.5 text-xl font-bold text-white tabular-nums break-words">
                    {data.sales.paidOrdersCount > 0
                      ? formatCurrency(data.sales.averageOrderValue)
                      : "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E2DD] bg-white px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#57534E]">QR scans · Last {days}d</p>
                <p className="mt-0.5 text-xs text-[#78716C] tabular-nums">
                  {data.summary.totalScans.toLocaleString("en-IN")} all-time scans
                </p>
              </div>
              <p className="shrink-0 text-2xl font-bold text-[#18181B] tabular-nums">
                {data.summary.periodScans.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Desktop 4-Card KPI Strip (lg+, Preserved) */}
          <div className="hidden lg:grid grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                  <span>Collected sales</span>
                  <Receipt className="h-4 w-4 text-[#059669]" />
                </div>
                <p className="mt-2 text-3xl font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(data.sales.collectedSales)}
                </p>
                <p className="mt-1 text-xs text-[#78716C]">
                  Confirmed paid orders
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                  <span>Digital orders</span>
                  <ShoppingBag className="h-4 w-4 text-[#E15A2B]" />
                </div>
                <p className="mt-2 text-3xl font-bold text-[#18181B] tabular-nums">
                  {data.sales.digitalOrdersCount.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-[#78716C]">
                  {data.sales.paidOrdersCount} paid
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                  <span>Avg. paid order</span>
                  <TrendingUp className="h-4 w-4 text-[#78716C]" />
                </div>
                <p className="mt-2 text-3xl font-bold text-[#18181B] tabular-nums">
                  {data.sales.paidOrdersCount > 0
                    ? formatCurrency(data.sales.averageOrderValue)
                    : "—"}
                </p>
                <p className="mt-1 text-xs text-[#78716C]">
                  Sales ÷ paid orders
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#78716C]">
                  <span>QR scans ({days}d)</span>
                  <ScanLine className="h-4 w-4 text-[#78716C]" />
                </div>
                <p className="mt-2 text-3xl font-bold text-[#18181B] tabular-nums">
                  {data.summary.periodScans.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-[#78716C]">
                  {data.summary.totalScans.toLocaleString("en-IN")} all-time
                </p>
              </CardContent>
            </Card>
          </div>

          <DishSalesTracker
            key={`dish-sales-${days}`}
            defaultPeriod={days === 30 ? "month" : "week"}
          />
        </section>
      )}

      {/* Menu Engagement & QR Scan Trends */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[#18181B]">Menu engagement &amp; QR scans</h2>

        <Card>
          <CardHeader>
            <CardTitle>Daily QR scan trend</CardTitle>
            <CardDescription>
              Total menu scans per day across general and table QR codes (last {days} days).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.summary.periodScans === 0 ? (
              <EmptyState
                icon={<BarChart3 className="h-8 w-8 text-[#78716C]" />}
                title="No QR scans in this period"
                description="Once guests scan your printed table or counter QR codes, daily scan trends will appear here."
              />
            ) : (
              <ScanTrendsChart data={data.dailyTrends} />
            )}
          </CardContent>
        </Card>

        <div className="grid min-w-0 gap-6 lg:grid-cols-12">
          <Card className="min-w-0 lg:col-span-7">
            <CardHeader>
              <CardTitle>Table &amp; QR breakdown</CardTitle>
              <CardDescription>Most scanned QR codes across your restaurant.</CardDescription>
            </CardHeader>
            <CardContent>
              {data.mostScannedQRs.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#78716C]">No QR scan data yet.</p>
              ) : (
                <ResponsiveDataList
                  data={data.mostScannedQRs}
                  keyExtractor={(qr) => `${qr.type}-${qr.name}`}
                  columns={[
                    {
                      id: "name",
                      header: "QR Code",
                      cell: (qr) => <span className="font-medium text-[#18181B]">{qr.name}</span>,
                    },
                    {
                      id: "type",
                      header: "Type",
                      cell: (qr) => (
                        <span className="text-xs text-[#78716C]">
                          {qr.type === "GENERAL" ? "General menu" : "Table QR"}
                        </span>
                      ),
                    },
                    {
                      id: "scans",
                      header: "Scans",
                      headerClassName: "text-right",
                      cellClassName: "text-right font-semibold tabular-nums text-[#18181B]",
                      cell: (qr) => qr.scans.toLocaleString("en-IN"),
                    },
                  ]}
                  renderMobileCard={(qr) => (
                    <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5]/60 px-3.5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#18181B]">{qr.name}</p>
                        <p className="text-xs text-[#78716C]">
                          {qr.type === "GENERAL" ? "General menu" : "Table QR"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#E7E2DD] bg-white px-2.5 py-1 text-xs font-bold tabular-nums text-[#18181B]">
                        {qr.scans.toLocaleString("en-IN")} {qr.scans === 1 ? "scan" : "scans"}
                      </span>
                    </div>
                  )}
                />
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0 lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-[#E15A2B]" />
                Guest devices
              </CardTitle>
              <CardDescription>All-time scans by device type.</CardDescription>
            </CardHeader>
            <CardContent>
              {data.deviceBreakdown.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#78716C]">No device data yet.</p>
              ) : (
                <div className="divide-y divide-[#E7E2DD]">
                  {data.deviceBreakdown.map((item) => (
                    <div
                      key={item.device}
                      className="flex items-center justify-between py-3 text-sm"
                    >
                      <span className="font-medium text-[#18181B]">{item.device}</span>
                      <span className="font-semibold tabular-nums text-[#57534E]">
                        {item.scans.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
