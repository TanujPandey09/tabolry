"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Building2,
  CheckCircle2,
  Clock,
  Ban,
  Users,
  ScanLine,
  ArrowRight,
} from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdminOverviewSkeleton, ErrorState } from "@/components/ui/states";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

const AdminRegistrationsChart = dynamic(
  () =>
    import("@/components/charts/admin-registrations-chart").then(
      (m) => m.AdminRegistrationsChart
    ),
  {
    ssr: false,
    loading: () => <div className="h-64 w-full animate-pulse rounded-xl bg-stone-100" />,
  }
);

interface AdminOverview {
  metrics: {
    totalRestaurants: number;
    activeRestaurants: number;
    trialRestaurants: number;
    suspendedRestaurants: number;
    inactiveRestaurants: number;
    totalUsers: number;
    totalScans: number;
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
    _count: { menuItems: number; tables: number; scanEvents: number };
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = React.useState<AdminOverview | null>(
    () => getCachedData<AdminOverview>("/api/admin/overview") ?? null
  );
  const [loading, setLoading] = React.useState(() => !getCachedData("/api/admin/overview"));
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const cached = getCachedData<AdminOverview>("/api/admin/overview");
    if (!cached) setLoading(true);
    setError(null);
    try {
      const json = await fetchCachedJson<AdminOverview>("/api/admin/overview", { force: true });
      setData(json);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  if (loading) return <AdminOverviewSkeleton />;
  if (error || !data) return <ErrorState message={error || "Failed"} onRetry={load} />;

  const { metrics } = data;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="hidden lg:block">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Super Admin Dashboard
          </h1>
          <p className="text-sm text-stone-500">
            Platform-wide restaurant onboarding, trials, and real QR scan volume.
          </p>
        </div>
        <Button size="sm" asChild className="w-full lg:w-auto rounded-xl">
          <Link href="/admin/restaurants">
            Manage Restaurants
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* Platform KPI Grid — 2-Col Mobile App Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        {[
          { label: "Restaurants", value: metrics.totalRestaurants, icon: Building2 },
          { label: "Active", value: metrics.activeRestaurants, icon: CheckCircle2 },
          { label: "In Trial", value: metrics.trialRestaurants, icon: Clock },
          { label: "Suspended", value: metrics.suspendedRestaurants, icon: Ban },
          { label: "Users", value: metrics.totalUsers, icon: Users },
          { label: "QR Scans", value: metrics.totalScans, icon: ScanLine },
        ].map((m) => (
          <Card key={m.label} className="border-stone-200/85 bg-white">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 truncate">
                  {m.label}
                </p>
                <m.icon className="h-4 w-4 text-stone-400 shrink-0" />
              </div>
              <p className="mt-1.5 sm:mt-2.5 text-2xl sm:text-3xl font-black text-stone-900 tabular-nums">
                {m.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Registration Trends */}
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Registration Trends (Last 30 Days)</CardTitle>
          <CardDescription>Daily new restaurant signups on Tablory</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <AdminRegistrationsChart data={data.registrationTrends} />
          </div>
        </CardContent>
      </Card>

      {/* Latest Registered Restaurants */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recently Registered Restaurants</CardTitle>
            <CardDescription>Latest pilot signups and status</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/restaurants">View All</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Items / Tables / Scans</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.latestRestaurants.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900">{r.name}</p>
                    <p className="font-mono text-xs text-slate-400">/menu/{r.slug}</p>
                  </TableCell>
                  <TableCell>{r.city || "—"}</TableCell>
                  <TableCell>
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
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-medium text-slate-700">
                      {r.subscription?.plan?.name || "None"} ({r.subscription?.status || "N/A"})
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-xs font-medium text-slate-600">
                    {r._count.menuItems} / {r._count.tables} / {r._count.scanEvents}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
