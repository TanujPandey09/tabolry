"use client";

import * as React from "react";
import { RefreshCw, ShieldCheck, AlertTriangle } from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminOverviewSkeleton, ErrorState } from "@/components/ui/states";

interface SystemHealthPayload {
  overallStatus: "healthy" | "degraded" | "unconfigured" | "unknown";
  checkedAt: string;
  services: Array<{
    id: string;
    name: string;
    status: "healthy" | "degraded" | "unconfigured" | "unknown";
    detail: string;
  }>;
  operationalTelemetry: {
    activeDiningSessions: number | null;
    overdueInvoices: number | null;
    failedPayments: number | null;
    ordersLast24h: number | null;
  };
}

export default function AdminSystemHealthPage() {
  const [data, setData] = React.useState<SystemHealthPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/system/health", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to probe system health");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load system health");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <AdminOverviewSkeleton />;
  if (error || !data) return <ErrorState message={error || "Health check failed"} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
              System Health
            </h1>
            <Badge variant={data.overallStatus === "healthy" ? "success" : "warning"}>
              {data.overallStatus.toUpperCase()}
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Live infrastructure and provider telemetry. Last checked{" "}
            {new Date(data.checkedAt).toLocaleTimeString("en-IN")}.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
          Re-check Now
        </Button>
      </div>

      {/* Live Operational Counters */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active Dining Sessions", value: data.operationalTelemetry.activeDiningSessions ?? "Unknown" },
          { label: "Orders (Last 24h)", value: data.operationalTelemetry.ordersLast24h ?? "Unknown" },
          { label: "Failed Sub Payments", value: data.operationalTelemetry.failedPayments ?? "Unknown" },
          { label: "Overdue Invoices", value: data.operationalTelemetry.overdueInvoices ?? "Unknown" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                {item.label}
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#18181B] tabular-nums">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Services & Integrations Table */}
      <Card>
        <CardHeader>
          <CardTitle>Core Services &amp; Provider Configuration</CardTitle>
          <CardDescription>
            Real runtime probes and environment presence checks (never exposes secret values).
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--border)]">
          {data.services.map((svc) => (
            <div key={svc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {svc.status === "healthy" ? (
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#18181B]">{svc.name}</p>
                  <p className="text-xs text-[#57534E]">{svc.detail}</p>
                </div>
              </div>
              <Badge
                variant={
                  svc.status === "healthy"
                    ? "success"
                    : svc.status === "degraded"
                      ? "destructive"
                      : "secondary"
                }
              >
                {svc.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
