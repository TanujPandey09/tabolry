"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, RefreshCw } from "@/components/ui/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
  type PaginationMeta,
} from "@/components/ui/data-table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface EmailLogRow {
  id: string;
  templateKey: string;
  recipientMasked: string;
  subject: string;
  status: string;
  providerMessageId: string | null;
  errorCategory: string | null;
  attemptCount: number;
  lastEventAt: string | null;
  canRetry: boolean;
  createdAt: string;
}

interface EmailTimelineEntry {
  event: string;
  status: string;
  at: string;
  detail?: string;
}

interface EmailLogDetail extends EmailLogRow {
  timelineJson: EmailTimelineEntry[] | null;
}

export default function AdminEmailsPage() {
  const [logs, setLogs] = React.useState<EmailLogRow[]>([]);
  const [summary, setSummary] = React.useState({
    queuedCount: 0,
    acceptedCount: 0,
    deliveredCount: 0,
    failedCount: 0,
    bouncedCount: 0,
    complainedCount: 0,
  });
  const [templateKeys, setTemplateKeys] = React.useState<string[]>([]);
  const [webhookConfigured, setWebhookConfigured] = React.useState(false);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [templateFilter, setTemplateFilter] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [detail, setDetail] = React.useState<EmailLogDetail | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [retrying, setRetrying] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (debouncedSearch) qs.set("search", debouncedSearch);
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (templateFilter !== "ALL") qs.set("templateKey", templateFilter);
      const res = await fetch(`/api/admin/emails?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load email logs");
      setLogs(json.logs || []);
      if (json.summary) setSummary(json.summary);
      if (Array.isArray(json.templateKeys)) setTemplateKeys(json.templateKeys);
      setWebhookConfigured(Boolean(json.webhookConfigured));
      if (json.pagination) setPagination(json.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load logs");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, statusFilter, templateFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function inspectLog(id: string) {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/emails/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load log details");
      setDetail(json.log);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load details");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleRetry(id: string) {
    setRetrying(true);
    try {
      const res = await fetch(`/api/admin/emails/${id}`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Retry failed");
      toast.success(json.message || "Email re-dispatched");
      await inspectLog(id);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Retry failed");
    } finally {
      setRetrying(false);
    }
  }

  const exportHref = React.useMemo(() => {
    const qs = new URLSearchParams();
    if (debouncedSearch) qs.set("search", debouncedSearch);
    if (statusFilter !== "ALL") qs.set("status", statusFilter);
    if (templateFilter !== "ALL") qs.set("templateKey", templateFilter);
    const query = qs.toString();
    return query ? `/api/admin/emails/export?${query}` : "/api/admin/emails/export";
  }, [debouncedSearch, statusFilter, templateFilter]);

  const statCards = [
    { label: "Queued", value: summary.queuedCount, tone: "text-[#57534E]" },
    { label: "Provider Accepted", value: summary.acceptedCount, tone: "text-[#18181B]" },
    { label: "Delivered", value: summary.deliveredCount, tone: "text-emerald-700" },
    { label: "Failed", value: summary.failedCount, tone: summary.failedCount > 0 ? "text-red-600" : "text-[#57534E]" },
    { label: "Bounced", value: summary.bouncedCount, tone: summary.bouncedCount > 0 ? "text-amber-700" : "text-[#57534E]" },
    { label: "Complained", value: summary.complainedCount, tone: summary.complainedCount > 0 ? "text-red-700" : "text-[#57534E]" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Email Logs
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Monitor email delivery, failures and communication history.
          </p>
        </div>
        <Badge variant={webhookConfigured ? "success" : "secondary"}>
          {webhookConfigured
            ? "Delivery Webhooks Connected"
            : "Delivery Webhooks Pending (Provider Accepted Only)"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#78716C]">
                {s.label}
              </p>
              <p className={`mt-1 text-xl font-bold tabular-nums ${s.tone}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTableToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search template, subject, recipient, or message ID..."
        onRefresh={() => void load()}
        refreshing={loading}
        exportHref={exportHref}
        filters={
          <>
            <select
              aria-label="Filter email status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-xs font-medium"
            >
              <option value="ALL">All statuses</option>
              <option value="QUEUED">Queued</option>
              <option value="ACCEPTED">Provider Accepted</option>
              <option value="DELIVERED">Delivered</option>
              <option value="DELAYED">Delayed</option>
              <option value="FAILED">Failed</option>
              <option value="BOUNCED">Bounced</option>
              <option value="COMPLAINED">Complained</option>
            </select>
            <select
              aria-label="Filter template"
              value={templateFilter}
              onChange={(e) => {
                setTemplateFilter(e.target.value);
                setPage(1);
              }}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-xs font-medium max-w-[200px]"
            >
              <option value="ALL">All templates</option>
              {templateKeys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </>
        }
      />

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : logs.length === 0 ? (
        <DataTableEmptyState
          title="No email logs found"
          description="Email activity across onboarding, authentication, billing, and support will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Template</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead className="text-right">Sent At</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs font-semibold text-[#18181B]">
                      {l.templateKey}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#57534E]">
                      {l.recipientMasked}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate text-xs text-[#18181B]">
                      {l.subject}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          l.status === "DELIVERED"
                            ? "success"
                            : l.status === "ACCEPTED"
                              ? "secondary"
                              : l.status === "DELAYED"
                                ? "warning"
                                : "destructive"
                        }
                      >
                        {l.status === "ACCEPTED" ? "PROVIDER ACCEPTED" : l.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs tabular-nums text-[#57534E]">
                      {l.attemptCount}
                    </TableCell>
                    <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                      {new Date(l.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => void inspectLog(l.id)}>
                        Details
                      </Button>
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
          </CardContent>
        </Card>
      )}

      <Dialog open={Boolean(detail) || detailLoading} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          {detailLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-[#78716C]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading delivery details...
            </div>
          ) : detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">{detail.subject}</DialogTitle>
                <DialogDescription>
                  {detail.templateKey} · {detail.recipientMasked} · {detail.attemptCount} attempt(s)
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3">
                  <div>
                    <span className="text-[#78716C]">Current Status</span>
                    <p className="font-semibold text-[#18181B] mt-0.5">{detail.status}</p>
                  </div>
                  <div>
                    <span className="text-[#78716C]">Provider Message ID</span>
                    <p className="font-mono text-[#18181B] mt-0.5 truncate">
                      {detail.providerMessageId || "—"}
                    </p>
                  </div>
                  {detail.errorCategory && (
                    <div className="col-span-2">
                      <span className="text-[#78716C]">Error Category</span>
                      <p className="font-mono text-red-700 mt-0.5">{detail.errorCategory}</p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-semibold text-[#18181B] mb-2">Delivery Timeline</p>
                  <div className="space-y-2 border-l-2 border-[var(--border)] pl-3">
                    {(Array.isArray(detail.timelineJson) ? detail.timelineJson : []).map((ev, i) => (
                      <div key={i} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#18181B]">{ev.event}</span>
                          <span className="text-[11px] text-[#78716C] tabular-nums">
                            {new Date(ev.at).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        {ev.detail && <p className="text-[#57534E]">{ev.detail}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                {detail.canRetry && detail.status === "FAILED" && (
                  <Button
                    variant="brand"
                    size="sm"
                    disabled={retrying}
                    onClick={() => void handleRetry(detail.id)}
                  >
                    {retrying ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Retry Dispatch
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setDetail(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
