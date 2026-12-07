"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

interface AuditRow {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string | null;
  outcome: string;
  correlationId: string | null;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = React.useState<AuditRow[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (debouncedSearch) qs.set("search", debouncedSearch);
      const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load audit logs");
      setLogs(json.logs || []);
      if (json.pagination) setPagination(json.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load logs");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
          Administrative Audit Logs
        </h1>
        <p className="mt-0.5 text-sm text-[#57534E]">
          Append-only security ledger of privileged actions. Audit records cannot be edited or deleted from the UI.
        </p>
      </div>

      <DataTableToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search actor email, action, entity, or reason..."
        onRefresh={() => void load()}
        refreshing={loading}
      />

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : logs.length === 0 ? (
        <DataTableEmptyState
          title="No administrative actions logged yet"
          description="Trial extensions, suspensions, plan updates, user status changes, and entitlement edits are recorded here."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Target Entity</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {l.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-[#18181B]">
                      {l.actorEmail}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#57534E]">
                      {l.entityType}:{l.entityId.slice(0, 10)}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate text-xs text-[#57534E]">
                      {l.reason || "—"}
                    </TableCell>
                    <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                      {new Date(l.createdAt).toLocaleString("en-IN", {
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}
