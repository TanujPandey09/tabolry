"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  QrCode,
  Download,
  FileDown,
  RefreshCw,
  Pencil,
  Trash2,
  ExternalLink,
  Copy,
  Loader2,
  Table2,
  Search,
  LayoutDashboard,
  SlidersHorizontal,
  Info,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Badge } from "@/components/ui/badge";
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
import { EmptyState, ErrorState, TablesQrSkeleton } from "@/components/ui/states";
import { QrPreview } from "@/components/ui/qr-preview";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";
import { cn } from "@/lib/utils";

const TABLES_LITE_URL = "/api/tables?format=lite";

interface QrPayload {
  id: string;
  token: string;
  url: string;
  qrDataUrl: string;
  regeneratedAt: string | null;
  scanCount?: number;
}

interface TableItem {
  id: string;
  tableNumber: string;
  label: string | null;
  capacity: number | null;
  isActive: boolean;
  scanCount: number;
  qrCode: QrPayload;
}

interface TablesResponse {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    primaryColor: string;
    isPublished: boolean;
    menuMode?: "VIEW_ONLY" | "ORDERING";
    isDineInEnabled?: boolean;
    isTakeawayEnabled?: boolean;
    isDeliveryEnabled?: boolean;
  };
  generalQr: QrPayload;
  tables: TableItem[];
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export default function TablesAndQrPage() {
  const [data, setData] = React.useState<TablesResponse | null>(
    () => getCachedData<TablesResponse>(TABLES_LITE_URL) ?? null
  );
  const [loading, setLoading] = React.useState(() => !getCachedData(TABLES_LITE_URL));
  const [error, setError] = React.useState<string | null>(null);

  // View, Search, Selection — default to compact LIST on phones, GRID on desktop
  const [viewMode, setViewMode] = React.useState<"GRID" | "LIST">("GRID");
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setViewMode("LIST");
    }
  }, []);
  const [search, setSearch] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());

  // Create / Edit Single Table Dialog
  const [tableDialogOpen, setTableDialogOpen] = React.useState(false);
  const [editingTable, setEditingTable] = React.useState<TableItem | null>(null);
  const [tableNumber, setTableNumber] = React.useState("");
  const [tableLabel, setTableLabel] = React.useState("");
  const [tableCapacity, setTableCapacity] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Bulk Sequential Create Dialog
  const [bulkDialogOpen, setBulkDialogOpen] = React.useState(false);
  const [bulkPrefix, setBulkPrefix] = React.useState("");
  const [bulkStart, setBulkStart] = React.useState("1");
  const [bulkEnd, setBulkEnd] = React.useState("10");
  const [bulkCapacity, setBulkCapacity] = React.useState("4");
  const [bulkCreating, setBulkCreating] = React.useState(false);

  // Delete Table Dialog
  const [deleteTarget, setDeleteTarget] = React.useState<TableItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  // QR Preview Dialog
  const [previewQr, setPreviewQr] = React.useState<{
    title: string;
    subtitle: string;
    qr: QrPayload;
    isTable: boolean;
  } | null>(null);
  const [regenerating, setRegenerating] = React.useState(false);

  const load = React.useCallback(async () => {
    const cached = getCachedData<TablesResponse>(TABLES_LITE_URL);
    if (!cached) setLoading(true);
    setError(null);
    try {
      const json = await fetchCachedJson<TablesResponse>(TABLES_LITE_URL, { force: true });
      setData(json);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load tables");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const sortedTables = React.useMemo(() => {
    const list = data?.tables ?? [];
    return [...list].sort((a, b) => naturalCompare(a.tableNumber, b.tableNumber));
  }, [data?.tables]);

  const debouncedSearch = useDebouncedValue(search, 180);
  const [mobileVisibleCount, setMobileVisibleCount] = React.useState(24);

  React.useEffect(() => {
    setMobileVisibleCount(24);
  }, [debouncedSearch]);

  const filteredTables = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return sortedTables;
    return sortedTables.filter((t) => {
      const hay = `table ${t.tableNumber} ${t.label || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sortedTables, debouncedSearch]);

  const mobileTables = React.useMemo(
    () => filteredTables.slice(0, mobileVisibleCount),
    [filteredTables, mobileVisibleCount]
  );

  function openCreateTable() {
    setEditingTable(null);
    setTableNumber("");
    setTableLabel("");
    setTableCapacity("");
    setTableDialogOpen(true);
  }

  function openEditTable(t: TableItem) {
    setEditingTable(t);
    setTableNumber(t.tableNumber);
    setTableLabel(t.label || "");
    setTableCapacity(t.capacity ? String(t.capacity) : "");
    setTableDialogOpen(true);
  }

  async function handleSaveTable(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        tableNumber: tableNumber.trim(),
        label: tableLabel.trim() || null,
        capacity: tableCapacity ? Number(tableCapacity) : null,
      };
      const res = await fetch(
        editingTable ? `/api/tables/${editingTable.id}` : "/api/tables",
        {
          method: editingTable ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save table");
      toast.success(editingTable ? "Table updated" : "Table & unique QR code created");
      setTableDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save table");
    } finally {
      setSaving(false);
    }
  }

  async function handleBulkCreate(e: React.FormEvent) {
    e.preventDefault();
    const startNumber = Math.max(1, Math.floor(Number(bulkStart) || 1));
    const endNumber = Math.max(startNumber, Math.floor(Number(bulkEnd) || startNumber));
    setBulkCreating(true);
    try {
      const res = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bulk: {
            prefix: bulkPrefix.trim(),
            startNumber,
            endNumber,
            capacity: bulkCapacity ? Number(bulkCapacity) : null,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bulk creation failed");
      toast.success(
        `Created ${json.createdCount} table(s)${
          json.skippedCount > 0 ? ` (${json.skippedCount} existing skipped)` : ""
        }`
      );
      setBulkDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create tables");
    } finally {
      setBulkCreating(false);
    }
  }

  async function confirmDeleteTable() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tables/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to remove table");
      toast.success(
        json.archived
          ? `Table ${deleteTarget.tableNumber} archived (historical orders preserved)`
          : `Table ${deleteTarget.tableNumber} deleted`
      );
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove table");
    } finally {
      setDeleting(false);
    }
  }

  async function handleRegenerate(qrId: string) {
    if (
      !window.confirm(
        "Regenerate this QR code? The previous printed QR card will stop working immediately."
      )
    ) {
      return;
    }
    setRegenerating(true);
    try {
      const res = await fetch(`/api/qr-codes/${qrId}/regenerate`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Regeneration failed");
      toast.success("QR code regenerated — old token invalidated");
      setPreviewQr((prev) => (prev ? { ...prev, qr: json.qrCode } : null));
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to regenerate QR");
    } finally {
      setRegenerating(false);
    }
  }

  function copyLink(url: string) {
    navigator.clipboard.writeText(url);
    toast.success("Menu link copied to clipboard");
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (loading) return <TablesQrSkeleton />;
  if (error || !data) return <ErrorState message={error || "Unable to load"} onRetry={load} />;

  const isViewOnly = data.restaurant.menuMode === "VIEW_ONLY";
  const enabledGeneralChannels: string[] = [];
  if (!isViewOnly) {
    if (data.restaurant.isTakeawayEnabled !== false) enabledGeneralChannels.push("Takeaway");
    if (data.restaurant.isDeliveryEnabled === true) enabledGeneralChannels.push("Online / Room Delivery");
  }

  const generalPurposeTitle = isViewOnly
    ? "General Digital Menu QR (View-Only)"
    : enabledGeneralChannels.length > 0
      ? `General Online QR (${enabledGeneralChannels.join(" & ")})`
      : "General Restaurant Menu QR";

  const generalPurposeDesc = isViewOnly
    ? "Guests scan to browse your live menu on their phone (ordering is disabled in Profile)."
    : enabledGeneralChannels.length > 0
      ? `Active for ${enabledGeneralChannels.join(" and ")}. Separate from dine-in table QR codes.`
      : "General digital menu link for posters, counter stands, and WhatsApp sharing.";

  const bulkPreviewStart = Math.max(1, Math.floor(Number(bulkStart) || 1));
  const bulkPreviewEnd = Math.max(bulkPreviewStart, Math.floor(Number(bulkEnd) || bulkPreviewStart));
  const bulkPreviewCount = Math.min(100, bulkPreviewEnd - bulkPreviewStart + 1);
  const sampleFirst = `${bulkPrefix.trim()}${bulkPreviewStart}`;
  const sampleLast = `${bulkPrefix.trim()}${bulkPreviewEnd}`;

  const selectedPdfHref =
    selectedIds.size > 0
      ? `/api/qr-codes/bulk-pdf?tableIds=${encodeURIComponent(Array.from(selectedIds).join(","))}`
      : "/api/qr-codes/bulk-pdf";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tables & QR Codes"
        description="Manage, preview and print your restaurant QR codes."
        secondaryActions={
          <>
            <Button variant="outline" size="sm" onClick={() => setBulkDialogOpen(true)}>
              <Table2 className="h-4 w-4 text-[#E15A2B]" />
              Bulk Add
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/api/qr-codes/bulk-pdf">
                <FileDown className="h-4 w-4" />
                Download All PDF
              </a>
            </Button>
          </>
        }
        primaryAction={
          <Button size="sm" variant="brand" onClick={openCreateTable}>
            <Plus className="h-4 w-4" />
            Add Table
          </Button>
        }
      />

      {!data.restaurant.isPublished && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your menu is currently in <strong>Draft</strong> mode. Publish it from your{" "}
          <Link href="/dashboard" className="font-semibold underline">
            Dashboard
          </Link>{" "}
          so guests scanning these QR codes can open your menu.
        </div>
      )}

      {/* Compact Collapsible QR Stability Disclosure */}
      <details className="group rounded-xl border border-[#E7E2DD] bg-white px-4 py-2.5 text-xs text-[#57534E]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium text-[#18181B]">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#E15A2B]" />
            <span>Printed QR codes stay valid on menu edits</span>
          </span>
          <span className="text-[11px] font-semibold text-[#78716C] group-open:hidden">
            Details
          </span>
          <span className="hidden text-[11px] font-semibold text-[#78716C] group-open:inline">
            Hide
          </span>
        </summary>
        <p className="mt-2 border-t border-[#E7E2DD] pt-2 leading-relaxed">
          Printed QR codes remain valid whenever you edit dishes, prices, categories, or menu
          appearance. Only changing your public menu URL slug in{" "}
          <Link href="/dashboard/profile" className="font-semibold text-[#C94A1E] underline">
            Restaurant Profile
          </Link>{" "}
          or regenerating a table&apos;s QR token requires reprinting.
        </p>
      </details>

      {/* Compact General Online Ordering / Menu QR Strip */}
      <section className="rounded-xl border border-[#E7E2DD] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() =>
              setPreviewQr({
                title: data.restaurant.name,
                subtitle: generalPurposeTitle,
                qr: data.generalQr,
                isTable: false,
              })
            }
            className="w-fit shrink-0 rounded-xl border border-[#E7E2DD] bg-white p-1.5 transition-transform active:scale-95 cursor-pointer"
            title="Preview General QR"
          >
            <QrPreview
              url={data.generalQr.url}
              fallbackDataUrl={data.generalQr.qrDataUrl || undefined}
              alt="General Menu QR"
              size={240}
              className="h-20 w-20 sm:h-24 sm:w-24 rounded-lg"
            />
          </button>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#18181B]">{generalPurposeTitle}</p>
                <p className="mt-0.5 text-xs text-[#57534E]">{generalPurposeDesc}</p>
                <p className="mt-1 font-mono text-xs text-[#78716C] truncate">
                  /menu/{data.restaurant.slug}
                </p>
              </div>
              <Badge variant="secondary" className="shrink-0 tabular-nums text-xs">
                {data.generalQr.scanCount ?? 0} scans
              </Badge>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="outline" asChild className="h-8 px-2.5 text-xs">
                <a href={`/api/qr-codes/${data.generalQr.id}/download?format=png`}>
                  <Download className="h-3.5 w-3.5" />
                  PNG
                </a>
              </Button>
              <Button size="sm" variant="outline" asChild className="h-8 px-2.5 text-xs">
                <a href={`/api/qr-codes/${data.generalQr.id}/download?format=pdf`}>
                  <FileDown className="h-3.5 w-3.5" />
                  PDF
                </a>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-2.5 text-xs"
                onClick={() => copyLink(data.generalQr.url)}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </Button>
              <Button size="sm" variant="outline" asChild className="h-8 px-2.5 text-xs">
                <a href={data.generalQr.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Menu
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Dining Tables Toolbar: Count, Search, Grid/List Toggle, Selected Export */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#18181B]">
              Dining Tables ({sortedTables.length})
            </h2>
            <p className="text-xs text-[#78716C]">
              Each table has its own unique QR token for dine-in running bills.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search table # or label..."
                className="h-9 pl-9 bg-white text-xs"
              />
            </div>

            <div className="inline-flex rounded-lg border border-[#E7E2DD] bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode("GRID")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer",
                  viewMode === "GRID" ? "bg-[#18181B] text-white" : "text-[#57534E]"
                )}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("LIST")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer",
                  viewMode === "LIST" ? "bg-[#18181B] text-white" : "text-[#57534E]"
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Selected Tables Bulk Export Bar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E15A2B]/30 bg-[#FDF0E9] px-4 py-2.5 text-xs">
            <span className="font-bold text-[#18181B]">
              {selectedIds.size} {selectedIds.size === 1 ? "table" : "tables"} selected
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                className="h-8 bg-white text-xs"
              >
                Clear
              </Button>
              <Button size="sm" variant="brand" asChild className="h-8 text-xs">
                <a href={selectedPdfHref}>
                  <FileDown className="h-3.5 w-3.5" />
                  Export Selected PDF ({selectedIds.size})
                </a>
              </Button>
            </div>
          </div>
        )}

        {sortedTables.length === 0 ? (
          <EmptyState
            icon={<Table2 className="h-6 w-6" />}
            title="No dining tables configured yet"
            description="Create a single table or bulk-add tables 1–40 to generate printable QR codes."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={() => setBulkDialogOpen(true)}>
                  Bulk Add Tables
                </Button>
                <Button variant="brand" onClick={openCreateTable}>
                  Add First Table
                </Button>
              </div>
            }
          />
        ) : filteredTables.length === 0 ? (
          <div className="rounded-xl border border-[#E7E2DD] bg-white py-12 text-center">
            <p className="text-sm font-semibold text-[#18181B]">No matching tables</p>
            <p className="mt-1 text-xs text-[#78716C]">Clear your search to see all {sortedTables.length} tables.</p>
          </div>
        ) : viewMode === "LIST" ? (
          <>
            {/* Mobile / Compact Touch List (Zero clipped table columns on 320px–767px) */}
            <div className="space-y-3 md:hidden">
              <div className="flex min-h-[var(--touch-target-min)] items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[#E7E2DD] bg-[#FAF8F5] px-3.5 py-2">
                <label className="flex min-w-0 items-center gap-2.5 text-xs font-semibold text-[#57534E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      filteredTables.length > 0 &&
                      filteredTables.every((t) => selectedIds.has(t.id))
                    }
                    onChange={() => {
                      const allSelected = filteredTables.every((t) => selectedIds.has(t.id));
                      setSelectedIds(
                        allSelected ? new Set() : new Set(filteredTables.map((t) => t.id))
                      );
                    }}
                    aria-label="Select all tables"
                    className="h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                  />
                  <span>Select all ({filteredTables.length})</span>
                </label>
                {selectedIds.size > 0 && (
                  <span className="text-xs font-semibold text-[#E15A2B] tabular-nums">
                    {selectedIds.size} selected
                  </span>
                )}
              </div>

              {mobileTables.map((table) => (
                <div
                  key={table.id}
                  className="min-w-0 rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white p-3.5 shadow-2xs space-y-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(table.id)}
                      onChange={() => toggleSelect(table.id)}
                      aria-label={`Select Table ${table.tableNumber}`}
                      className="h-4 w-4 shrink-0 rounded border-[#E7E2DD] accent-[#E15A2B]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewQr({
                          title: data.restaurant.name,
                          subtitle: `Table ${table.tableNumber}${table.label ? ` · ${table.label}` : ""}`,
                          qr: table.qrCode,
                          isTable: true,
                        })
                      }
                      className="shrink-0 rounded-xl border border-[#E7E2DD] bg-white p-1 hover:border-[#E15A2B] active:scale-95 transition-transform cursor-pointer"
                      title={`Preview QR for Table ${table.tableNumber}`}
                      aria-label={`Preview QR for Table ${table.tableNumber}`}
                    >
                      <QrPreview
                        url={table.qrCode.url}
                        fallbackDataUrl={table.qrCode.qrDataUrl || undefined}
                        alt={`Table ${table.tableNumber} QR`}
                        size={96}
                        className="h-11 w-11"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#18181B]">
                          Table {table.tableNumber}
                        </p>
                        <span className="shrink-0 rounded-full bg-[#FAF8F5] border border-[#E7E2DD] px-2 py-0.5 text-[11px] font-medium text-[#57534E] tabular-nums">
                          {table.scanCount} {table.scanCount === 1 ? "scan" : "scans"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#78716C]">
                        {[table.label, table.capacity ? `${table.capacity} seats` : null]
                          .filter(Boolean)
                          .join(" · ") || "Dining table"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#F2EFEA] pt-2.5">
                    <Button size="sm" variant="outline" asChild className="flex-1 min-w-[68px] text-xs">
                      <a href={`/api/qr-codes/${table.qrCode.id}/download?format=png`}>
                        PNG
                      </a>
                    </Button>
                    <Button size="sm" variant="outline" asChild className="flex-1 min-w-[68px] text-xs">
                      <a href={`/api/qr-codes/${table.qrCode.id}/download?format=pdf`}>
                        PDF
                      </a>
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => copyLink(table.qrCode.url)}
                      aria-label={`Copy Table ${table.tableNumber} link`}
                      title="Copy table menu link"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => openEditTable(table)}
                      aria-label={`Edit Table ${table.tableNumber}`}
                      title="Edit table"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => setDeleteTarget(table)}
                      aria-label={`Remove Table ${table.tableNumber}`}
                      title="Remove table"
                    >
                      <Trash2 className="h-4 w-4 text-[#DC2626]" />
                    </Button>
                  </div>
                </div>
              ))}
              <InfiniteScrollSentinel
                hasMore={mobileVisibleCount < filteredTables.length}
                onLoadMore={() => setMobileVisibleCount((n) => n + 24)}
                loadedCount={mobileTables.length}
                totalCount={filteredTables.length}
                itemLabel="tables"
              />
            </div>

            {/* Desktop Data Table (md+) */}
            <Card className="hidden overflow-hidden md:block">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#FAF8F5]">
                      <TableHead className="w-10">
                        <input
                          type="checkbox"
                          checked={
                            filteredTables.length > 0 &&
                            filteredTables.every((t) => selectedIds.has(t.id))
                          }
                          onChange={() => {
                            const allSelected = filteredTables.every((t) => selectedIds.has(t.id));
                            setSelectedIds(
                              allSelected ? new Set() : new Set(filteredTables.map((t) => t.id))
                            );
                          }}
                          aria-label="Select all tables"
                          className="h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                        />
                      </TableHead>
                      <TableHead>Table</TableHead>
                      <TableHead>QR Preview</TableHead>
                      <TableHead>Scan count</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTables.map((table) => (
                      <TableRow key={table.id} className="hover:bg-[#FAF8F5]/60">
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(table.id)}
                            onChange={() => toggleSelect(table.id)}
                            aria-label={`Select Table ${table.tableNumber}`}
                            className="h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                          />
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-[#18181B]">Table {table.tableNumber}</p>
                          <p className="text-xs text-[#78716C]">
                            {[table.label, table.capacity ? `${table.capacity} seats` : null]
                              .filter(Boolean)
                              .join(" · ") || "Dining table"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewQr({
                                title: data.restaurant.name,
                                subtitle: `Table ${table.tableNumber}${table.label ? ` · ${table.label}` : ""}`,
                                qr: table.qrCode,
                                isTable: true,
                              })
                            }
                            className="rounded-lg border border-[#E7E2DD] bg-white p-1 hover:border-[#E15A2B] cursor-pointer"
                            title={`Preview QR for Table ${table.tableNumber}`}
                          >
                            <QrPreview
                              url={table.qrCode.url}
                              fallbackDataUrl={table.qrCode.qrDataUrl || undefined}
                              alt={`Table ${table.tableNumber} QR`}
                              size={96}
                              className="h-10 w-10"
                            />
                          </button>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-[#57534E] tabular-nums">
                          {table.scanCount} {table.scanCount === 1 ? "scan" : "scans"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button size="sm" variant="outline" asChild className="h-8 px-2 text-xs">
                              <a href={`/api/qr-codes/${table.qrCode.id}/download?format=png`}>
                                PNG
                              </a>
                            </Button>
                            <Button size="sm" variant="outline" asChild className="h-8 px-2 text-xs">
                              <a href={`/api/qr-codes/${table.qrCode.id}/download?format=pdf`}>
                                PDF
                              </a>
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => copyLink(table.qrCode.url)}
                              title="Copy table menu link"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => openEditTable(table)}
                              title="Edit table"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => setDeleteTarget(table)}
                              title="Remove table"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredTables.map((table) => (
              <Card key={table.id} className="flex flex-col justify-between">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(table.id)}
                        onChange={() => toggleSelect(table.id)}
                        aria-label={`Select Table ${table.tableNumber}`}
                        className="mt-1 h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                      />
                      <div className="min-w-0">
                        <CardTitle className="text-sm truncate">Table {table.tableNumber}</CardTitle>
                        <CardDescription className="text-xs truncate">
                          {[table.label, table.capacity ? `${table.capacity} seats` : null]
                            .filter(Boolean)
                            .join(" · ") || "Dining table"}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-[11px] tabular-nums">
                      {table.scanCount} {table.scanCount === 1 ? "scan" : "scans"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 p-4 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewQr({
                        title: data.restaurant.name,
                        subtitle: `Table ${table.tableNumber}${table.label ? ` · ${table.label}` : ""}`,
                        qr: table.qrCode,
                        isTable: true,
                      })
                    }
                    className="mx-auto flex w-full items-center justify-center rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] py-3 transition-colors hover:border-[#E15A2B] cursor-pointer"
                  >
                    <QrPreview
                      url={table.qrCode.url}
                      fallbackDataUrl={table.qrCode.qrDataUrl || undefined}
                      alt={`Table ${table.tableNumber} QR`}
                      size={180}
                      className="h-28 w-28 rounded-lg bg-white p-1"
                    />
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="outline" asChild className="h-8 px-2 text-xs">
                        <a href={`/api/qr-codes/${table.qrCode.id}/download?format=png`}>
                          <Download className="h-3 w-3" />
                          PNG
                        </a>
                      </Button>
                      <Button size="sm" variant="outline" asChild className="h-8 px-2 text-xs">
                        <a href={`/api/qr-codes/${table.qrCode.id}/download?format=pdf`}>
                          <FileDown className="h-3 w-3" />
                          PDF
                        </a>
                      </Button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => copyLink(table.qrCode.url)}
                        title="Copy link"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => openEditTable(table)}
                        title="Edit table"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => setDeleteTarget(table)}
                        title="Remove table"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Single Table Dialog */}
      <Dialog open={tableDialogOpen} onOpenChange={setTableDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTable ? `Edit Table ${editingTable.tableNumber}` : "Add Dining Table"}</DialogTitle>
            <DialogDescription>
              A unique table QR code is generated automatically for dine-in ordering.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTable} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tbl-num">Table number or code *</Label>
              <Input
                id="tbl-num"
                required
                placeholder="e.g. 1, 12, A1, Rooftop-3"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tbl-label">Label (optional)</Label>
                <Input
                  id="tbl-label"
                  placeholder="e.g. Window, AC Hall"
                  value={tableLabel}
                  onChange={(e) => setTableLabel(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tbl-cap">Seats (optional)</Label>
                <Input
                  id="tbl-cap"
                  type="number"
                  min="1"
                  max="50"
                  placeholder="4"
                  value={tableCapacity}
                  onChange={(e) => setTableCapacity(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTableDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingTable ? "Save Table" : "Create Table"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Sequential Table Creation Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk Add Tables</DialogTitle>
            <DialogDescription>
              Generate sequential tables and unique QR codes in one step. Existing table numbers are
              safely skipped.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBulkCreate} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bulk-prefix">Prefix</Label>
                <Input
                  id="bulk-prefix"
                  placeholder="e.g. A-"
                  value={bulkPrefix}
                  onChange={(e) => setBulkPrefix(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bulk-start">Start # *</Label>
                <Input
                  id="bulk-start"
                  type="number"
                  min="1"
                  required
                  value={bulkStart}
                  onChange={(e) => setBulkStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bulk-end">End # *</Label>
                <Input
                  id="bulk-end"
                  type="number"
                  min="1"
                  required
                  value={bulkEnd}
                  onChange={(e) => setBulkEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-cap">Default seats per table (optional)</Label>
              <Input
                id="bulk-cap"
                type="number"
                min="1"
                max="50"
                value={bulkCapacity}
                onChange={(e) => setBulkCapacity(e.target.value)}
              />
            </div>
            <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#57534E]">
              Preview:{" "}
              <strong className="text-[#18181B]">
                Table {sampleFirst}
                {bulkPreviewEnd > bulkPreviewStart ? ` … Table ${sampleLast}` : ""}
              </strong>{" "}
              ({bulkPreviewCount} {bulkPreviewCount === 1 ? "table" : "tables"})
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBulkDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={bulkCreating}>
                {bulkCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                Create {bulkPreviewCount} Tables
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Table Removal Confirmation */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && !deleting && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove Table {deleteTarget?.tableNumber}?</DialogTitle>
            <DialogDescription>
              Its printed QR code will stop accepting new orders. Tables with an open dining session
              cannot be removed until settled; tables with past orders are archived automatically to
              preserve transaction history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={confirmDeleteTable}
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Remove Table
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR Preview & Regenerate Dialog */}
      <Dialog open={Boolean(previewQr)} onOpenChange={(o) => !o && setPreviewQr(null)}>
        <DialogContent className="sm:max-w-sm text-center">
          {previewQr && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-center gap-2">
                  <QrCode className="h-4 w-4 text-[#E15A2B]" />
                  {previewQr.subtitle}
                </DialogTitle>
                <DialogDescription className="text-center">
                  {previewQr.title}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col items-center space-y-3 py-2">
                <QrPreview
                  url={previewQr.qr.url}
                  fallbackDataUrl={previewQr.qr.qrDataUrl || undefined}
                  alt={previewQr.subtitle}
                  size={320}
                  className="h-56 w-56 rounded-xl border border-[#E7E2DD] bg-white p-2"
                />
                <p className="w-full truncate rounded-lg bg-[#FAF8F5] px-3 py-1.5 font-mono text-[11px] text-[#57534E]">
                  {previewQr.qr.url}
                </p>
                <div className="flex w-full gap-2">
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <a href={`/api/qr-codes/${previewQr.qr.id}/download?format=png`}>
                      <Download className="h-3.5 w-3.5" />
                      PNG
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <a href={`/api/qr-codes/${previewQr.qr.id}/download?format=pdf`}>
                      <FileDown className="h-3.5 w-3.5" />
                      PDF
                    </a>
                  </Button>
                </div>
                {previewQr.isTable && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={regenerating}
                    onClick={() => handleRegenerate(previewQr.qr.id)}
                    className="w-full text-xs text-[#78716C] hover:text-[#DC2626]"
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5", regenerating && "animate-spin")} />
                    Regenerate QR Token
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
