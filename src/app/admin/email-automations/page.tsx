"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import {
  DataTablePagination,
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
  type PaginationMeta,
} from "@/components/ui/data-table";

interface AutomationRule {
  id: string;
  key: string;
  name: string;
  category: string;
  trigger: string;
  eligibilitySummary: string;
  delayLabel: string;
  templateKey: string;
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  successCount: number;
  failureCount: number;
}

interface AutomationRun {
  id: string;
  ruleKey: string;
  restaurantId: string | null;
  status: string;
  reason: string | null;
  executedAt: string;
}

export default function AdminEmailAutomationsPage() {
  const [rules, setRules] = React.useState<AutomationRule[]>([]);
  const [runs, setRuns] = React.useState<AutomationRun[]>([]);
  const [cronConfigured, setCronConfigured] = React.useState(false);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [togglingKey, setTogglingKey] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      const res = await fetch(`/api/admin/email-automations?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load email automations");
      setRules(json.rules || []);
      setRuns(json.runs || []);
      setCronConfigured(Boolean(json.cronConfigured));
      if (json.pagination) setPagination(json.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load automations");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function toggleRule(rule: AutomationRule) {
    setTogglingKey(rule.key);
    try {
      const res = await fetch("/api/admin/email-automations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: rule.key, enabled: !rule.enabled }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update automation");
      toast.success(`${rule.name} ${!rule.enabled ? "enabled" : "paused"}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setTogglingKey(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Email Automations
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Configure onboarding and trial lifecycle rules with live eligibility checks before sending.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={cronConfigured ? "success" : "warning"}>
            {cronConfigured ? "Scheduler Secret Configured" : "CRON_SECRET Not Configured"}
          </Badge>
          <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        </div>
      </div>

      {!cronConfigured && (
        <div className="rounded-[var(--radius-card)] border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <strong>Scheduler setup required:</strong> Configure <code className="font-mono">CRON_SECRET</code> and schedule periodic authenticated calls to <code className="font-mono">POST /api/cron/email-automations</code> to run these rules automatically.
        </div>
      )}

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : (
        <>
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Lifecycle Rules ({rules.length})</CardTitle>
              <CardDescription>
                Every rule re-checks live restaurant and subscription state before dispatch and enforces per-restaurant idempotency.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAF8F5]">
                    <TableHead>Rule</TableHead>
                    <TableHead>Trigger &amp; Eligibility</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Sent / Failed</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <p className="font-semibold text-[#18181B]">{r.name}</p>
                        <p className="text-xs text-[#78716C]">{r.category} · {r.delayLabel}</p>
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <p className="text-xs font-medium text-[#18181B]">{r.trigger}</p>
                        <p className="text-xs text-[#78716C]">{r.eligibilitySummary}</p>
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/admin/email-templates/${encodeURIComponent(r.templateKey)}`}
                          className="font-mono text-xs text-[#E15A2B] hover:underline"
                        >
                          {r.templateKey}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        <span className="font-semibold text-[#18181B]">{r.successCount}</span>
                        {" / "}
                        <span className={r.failureCount > 0 ? "text-red-600 font-semibold" : "text-[#78716C]"}>
                          {r.failureCount}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.enabled ? "success" : "secondary"}>
                          {r.enabled ? "Active" : "Paused"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={togglingKey === r.key}
                          onClick={() => void toggleRule(r)}
                        >
                          {r.enabled ? "Pause" : "Enable"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Execution History</CardTitle>
              <CardDescription>Recent automated dispatch records with idempotency tracking.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {runs.length === 0 ? (
                <div className="p-6">
                  <DataTableEmptyState
                    title="No automation executions recorded yet"
                    description="Executions appear here once the scheduled automation worker runs."
                  />
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-[#FAF8F5]">
                        <TableHead>Rule</TableHead>
                        <TableHead>Restaurant ID</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead className="text-right">Executed At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {runs.map((run) => (
                        <TableRow key={run.id}>
                          <TableCell className="font-mono text-xs font-semibold text-[#18181B]">
                            {run.ruleKey}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-[#57534E]">
                            {run.restaurantId || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                run.status === "SENT"
                                  ? "success"
                                  : run.status === "FAILED"
                                    ? "destructive"
                                    : "secondary"
                              }
                            >
                              {run.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-[#78716C] max-w-[260px] truncate">
                            {run.reason || "—"}
                          </TableCell>
                          <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                            {new Date(run.executedAt).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <DataTablePagination
                    page={pagination.page}
                    pageSize={pageSize}
                    totalCount={pagination.totalCount}
                    totalPages={pagination.totalPages}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
