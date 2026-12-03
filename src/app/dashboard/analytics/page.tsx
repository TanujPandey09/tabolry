"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { BarChart3, ScanLine, Calendar, TrendingUp, QrCode } from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState, ErrorState, AnalyticsSkeleton } from "@/components/ui/states";
import { DishSalesTracker } from "@/components/dashboard/dish-sales-tracker";
import { cn } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

const ScanTrendsChart = dynamic(
  () => import("@/components/charts/scan-trends-chart").then((m) => m.ScanTrendsChart),
  {
    ssr: false,
    loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-stone-100" />,
  }
);

interface AnalyticsData {
  summary: {
    totalScans: number;
    todayScans: number;
    last7DaysScans: number;
    periodScans: number;
    days: number;
  };
  dailyTrends: Array<{ date: string; label: string; scans: number }>;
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
  const initialData = getCachedData<AnalyticsData>(`/api/analytics?days=${days}`) ?? null;
  const [data, setData] = React.useState<AnalyticsData | null>(initialData);
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const url = `/api/analytics?days=${days}`;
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
  }, [days]);

  React.useEffect(() => {
    load();
  }, [load]);

  if (loading) return <AnalyticsSkeleton />;
  if (error || !data) return <ErrorState message={error || "Failed"} onRetry={load} />;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="hidden lg:block">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">QR Scan Analytics</h1>
          <p className="text-sm text-stone-500">
            Real tracked customer menu scans across your general and table QR codes.
          </p>
        </div>

        {/* Sticky Mobile Period Selector */}
        <div className="sticky top-[var(--dashboard-mobile-header-height)] lg:static z-20 -mx-4 px-4 py-2 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80 lg:mx-0 lg:px-0 lg:py-0 lg:bg-transparent lg:border-0">
          <div className="grid grid-cols-3 lg:inline-flex rounded-xl border border-stone-200 bg-white p-1 text-xs font-bold">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={cn(
                  "rounded-lg px-3 py-2 lg:py-1.5 transition-all active:scale-95 cursor-pointer",
                  days === d ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"
                )}
              >
                Last {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Single Unified Scan KPI Bar (Zero 4-Card Clutter) */}
      <section className="-mx-4 bg-white border-y border-stone-200/80 grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-stone-100 sm:mx-0 sm:rounded-2xl sm:border sm:shadow-2xs overflow-hidden">
        {[
          { label: "Total Scans", value: data.summary.totalScans, icon: ScanLine },
          { label: "Scans Today", value: data.summary.todayScans, icon: Calendar },
          { label: "Last 7 Days", value: data.summary.last7DaysScans, icon: TrendingUp },
          {
            label: `Last ${data.summary.days} Days`,
            value: data.summary.periodScans,
            icon: BarChart3,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="p-4 lg:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 truncate">
                {kpi.label}
              </p>
              <kpi.icon className="h-4 w-4 text-stone-400 shrink-0" />
            </div>
            <p className="mt-1.5 text-2xl lg:text-3xl font-black text-stone-900 tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </section>

      {/* Daily Scan Trends Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Daily QR Scan Trend</CardTitle>
          <CardDescription>
            Number of menu scans recorded per day over the last {days} days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ScanTrendsChart data={data.dailyTrends} />
          </div>
        </CardContent>
      </Card>

      {/* Individual Dish Sales Breakdown */}
      <DishSalesTracker defaultPeriod="today" />

      {/* Most Scanned QRs + Table-wise Stats */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Most Scanned Menu QR Codes</CardTitle>
            <CardDescription>Top performing QR codes across your restaurant</CardDescription>
          </CardHeader>
          <CardContent>
            {data.summary.totalScans === 0 ? (
              <EmptyState
                className="py-8"
                icon={<QrCode className="h-5 w-5" />}
                title="No scans recorded yet"
                description="Once guests scan your general or table QR codes, real scan counts appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.mostScannedQRs.map((qr) => (
                  <li
                    key={qr.name}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">{qr.name}</span>
                      <Badge variant={qr.type === "GENERAL" ? "default" : "secondary"}>
                        {qr.type === "GENERAL" ? "General" : "Table"}
                      </Badge>
                    </div>
                    <span className="font-bold text-slate-900">{qr.scans}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Table-Wise Scan Statistics</CardTitle>
            <CardDescription>Total tracked scans for every dining table</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {data.tableStats.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No tables created yet. Add tables under Tables &amp; QR Codes.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Table</TableHead>
                    <TableHead>Label</TableHead>
                    <TableHead className="text-right">Scans</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.tableStats.map((t) => (
                    <TableRow key={t.tableId}>
                      <TableCell className="font-semibold text-slate-900">
                        Table {t.tableNumber}
                      </TableCell>
                      <TableCell className="text-slate-500">{t.label || "—"}</TableCell>
                      <TableCell className="text-right font-bold text-slate-900">
                        {t.scans}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
