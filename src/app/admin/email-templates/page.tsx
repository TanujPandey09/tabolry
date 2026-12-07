"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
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
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
  type PaginationMeta,
} from "@/components/ui/data-table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface TemplateRow {
  id: string;
  key: string;
  name: string;
  category: string;
  triggerEvent: string;
  status: string;
  activeVersion: number;
  subject: string;
  isSecurityCritical: boolean;
  updatedBy: string | null;
  updatedAt: string;
}

const CATEGORIES = [
  "Authentication & Security",
  "Restaurant Onboarding",
  "Free Trial",
  "Subscription",
  "Payments",
  "Contact & Support",
  "Branding & White Label",
  "Account Management",
  "Platform Communication",
];

export default function AdminEmailTemplatesPage() {
  const [templates, setTemplates] = React.useState<TemplateRow[]>([]);
  const [summary, setSummary] = React.useState({
    publishedCount: 0,
    inactiveCount: 0,
    blockedCount: 0,
  });
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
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
      if (categoryFilter !== "ALL") qs.set("category", categoryFilter);
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      const res = await fetch(`/api/admin/email-templates?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load email templates");
      setTemplates(json.templates || []);
      if (json.summary) setSummary(json.summary);
      if (json.pagination) setPagination(json.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, categoryFilter, statusFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Email Templates ({pagination.totalCount})
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Manage transactional, onboarding, billing, and customer communication templates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="success">{summary.publishedCount} published</Badge>
          <Badge variant="secondary">{summary.inactiveCount} draft / inactive</Badge>
          <Badge variant="warning">{summary.blockedCount} trigger unavailable</Badge>
        </div>
      </div>

      <DataTableToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search template name, key, subject, or trigger..."
        onRefresh={() => void load()}
        refreshing={loading}
        filters={
          <>
            <select
              aria-label="Filter category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-xs font-medium"
            >
              <option value="ALL">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter template status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-xs font-medium"
            >
              <option value="ALL">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="INACTIVE">Inactive</option>
              <option value="BLOCKED">Trigger Unavailable</option>
            </select>
          </>
        }
      />

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : templates.length === 0 ? (
        <DataTableEmptyState
          title="No matching templates"
          description="Try clearing your search or category filters."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Template</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#18181B]">{t.name}</span>
                        {t.isSecurityCritical && (
                          <Badge variant="outline" className="text-[10px]">
                            Security
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-[#78716C] truncate max-w-[300px]">{t.subject}</p>
                    </TableCell>
                    <TableCell className="text-xs text-[#57534E]">{t.category}</TableCell>
                    <TableCell className="text-xs text-[#57534E] max-w-[260px]">
                      {t.triggerEvent}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          t.status === "PUBLISHED"
                            ? "success"
                            : t.status === "BLOCKED"
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {t.status === "BLOCKED" ? "UNAVAILABLE" : t.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#57534E]">
                      v{t.activeVersion}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/admin/email-templates/${encodeURIComponent(t.key)}`}>
                          Edit &amp; Preview
                        </Link>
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
    </div>
  );
}
