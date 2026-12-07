"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Eye,
  LayoutDashboard,
  Loader2,
  Printer,
  Receipt,
  Search,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Table2,
  X,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { parseAddonSnapshots } from "@/lib/menu-variants";
import {
  buildWhatsAppReceiptUrl,
  openThermalPrintWindow,
  type PrintableReceiptData,
  type ThermalPaperWidth,
} from "@/lib/print-receipt";
import {
  buildOrderReceiptData,
  buildSessionBillReceiptData,
  formatDurationCompact,
  formatPaymentMethodLabel,
  formatTimeInZone,
  getNextOrderAction,
  getPaymentBadgeStatus,
  TABLE_STATE_META,
  type LiveOrder,
  type PhysicalTableModel,
  type SettleTarget,
} from "./types";
import { BillPreviewDialog, OrderTimerBadge } from "./live-service-shared";

export type TableFilterKey =
  | "ALL"
  | "NEW_ORDER"
  | "IN_KITCHEN"
  | "SERVED"
  | "PAYMENT_DUE"
  | "PAID_AWAITING_CLOSE"
  | "AVAILABLE";

interface TablesWorkspaceProps {
  tables: PhysicalTableModel[];
  selectedKey: string | null;
  onSelectKey: (key: string | null) => void;
  tableLayout: "GRID" | "LIST";
  onChangeTableLayout: (layout: "GRID" | "LIST") => void;
  paperWidth: ThermalPaperWidth;
  onChangePaperWidth: (w: ThermalPaperWidth) => void;
  updatingId: string | null;
  onUpdateOrderStatus: (orderId: string, status: LiveOrder["status"]) => Promise<void>;
  onTogglePayment: (orderId: string, current: LiveOrder["paymentStatus"]) => Promise<void>;
  closingSessionId: string | null;
  onConfirmSettle: (
    target: SettleTarget,
    options: { markUnpaidAsPaid: boolean; paymentMethod?: LiveOrder["paymentMethod"] }
  ) => Promise<void>;
  restaurantMeta: {
    name?: string | null;
    currency?: string | null;
    timezone?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
}

export function TablesWorkspace({
  tables,
  selectedKey,
  onSelectKey,
  tableLayout,
  onChangeTableLayout,
  paperWidth,
  onChangePaperWidth,
  updatingId,
  onUpdateOrderStatus,
  onTogglePayment,
  closingSessionId,
  onConfirmSettle,
  restaurantMeta,
}: TablesWorkspaceProps) {
  const currency = restaurantMeta?.currency || "INR";
  const timeZone = restaurantMeta?.timezone || "Asia/Kolkata";

  const [tableFilter, setTableFilter] = React.useState<TableFilterKey>("ALL");
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [settleTarget, setSettleTarget] = React.useState<SettleTarget | null>(null);
  const [settlePaymentMethod, setSettlePaymentMethod] =
    React.useState<LiveOrder["paymentMethod"]>("CASH_AT_COUNTER");
  const [paymentVerifiedChecked, setPaymentVerifiedChecked] = React.useState(false);
  const [billPreviewReceipt, setBillPreviewReceipt] =
    React.useState<PrintableReceiptData | null>(null);
  const [cancelConfirmOrderId, setCancelConfirmOrderId] = React.useState<string | null>(null);

  const selectedModel = React.useMemo(
    () => tables.find((t) => t.key === selectedKey) ?? null,
    [tables, selectedKey]
  );

  // Operational summary metrics computed strictly from configured physical tables
  const summary = React.useMemo(() => {
    let occupiedTables = 0;
    let newOrderTables = 0;
    let newOrdersTotal = 0;
    let servedTables = 0;
    let readyToCloseTables = 0;
    let paymentDueTables = 0;

    for (const t of tables) {
      if (t.state !== "AVAILABLE") occupiedTables += 1;
      if (t.state === "NEW_ORDER") newOrderTables += 1;
      newOrdersTotal += t.pendingCount;
      if (t.state === "SERVED") servedTables += 1;
      if (t.state === "PAID_AWAITING_CLOSE") readyToCloseTables += 1;
      if (t.balanceDue > 0) paymentDueTables += 1;
    }

    return {
      totalTables: tables.length,
      occupiedTables,
      newOrderTables,
      newOrdersTotal,
      servedTables,
      readyToCloseTables,
      paymentDueTables,
    };
  }, [tables]);

  const needsAttentionTables = React.useMemo(
    () => tables.filter((t) => t.pendingCount > 0),
    [tables]
  );

  const filterCounts = React.useMemo<Record<TableFilterKey, number>>(() => {
    const counts: Record<TableFilterKey, number> = {
      ALL: tables.length,
      NEW_ORDER: 0,
      IN_KITCHEN: 0,
      SERVED: 0,
      PAYMENT_DUE: 0,
      PAID_AWAITING_CLOSE: 0,
      AVAILABLE: 0,
    };
    for (const t of tables) {
      counts[t.state] += 1;
      // Include any table with unpaid balance in PAYMENT_DUE count if staff wants to find unpaid bills
      if (t.balanceDue > 0 && t.state !== "PAYMENT_DUE") {
        counts.PAYMENT_DUE += 1;
      }
    }
    return counts;
  }, [tables]);

  const debouncedSearch = useDebouncedValue(searchQuery, 180);

  const filteredTables = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return tables.filter((t) => {
      if (tableFilter === "PAYMENT_DUE") {
        if (t.balanceDue <= 0) return false;
      } else if (tableFilter !== "ALL" && t.state !== tableFilter) {
        return false;
      }

      if (q) {
        const hay = `${t.displayTitle} ${t.tableNumber} ${t.tableLabel || ""} ${t.orders
          .map((o) => `${o.orderNumber} ${o.customerName || ""}`)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tables, tableFilter, debouncedSearch]);

  function toggleSummaryFilter(target: TableFilterKey) {
    setTableFilter((prev) => (prev === target ? "ALL" : target));
  }

  function openSettleDialog(model: PhysicalTableModel) {
    if (!model.sessionId) return;
    const unresolvedOrders = model.orders.filter((o) =>
      ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status)
    );
    const unpaidMethods = model.orders
      .filter((o) => o.status !== "CANCELLED" && o.paymentStatus !== "PAID")
      .map((o) => o.paymentMethod);
    setSettlePaymentMethod(unpaidMethods[0] ?? "CASH_AT_COUNTER");
    setPaymentVerifiedChecked(model.balanceDue === 0);
    setSettleTarget({
      sessionId: model.sessionId,
      tableLabel: model.tableNumber,
      displayTitle: model.displayTitle,
      orderCount: model.eligibleOrderCount,
      totalAmount: model.totalAmount,
      paidAmount: model.paidAmount,
      balanceDue: model.balanceDue,
      unresolvedOrders,
    });
  }

  function openBillPreview(model: PhysicalTableModel) {
    const receipt = buildSessionBillReceiptData(model, restaurantMeta, "TABLE BILL");
    if (receipt) setBillPreviewReceipt(receipt);
  }

  function handlePrintTableBill(model: PhysicalTableModel) {
    const receipt = buildSessionBillReceiptData(model, restaurantMeta, "TABLE BILL");
    if (receipt) openThermalPrintWindow(receipt, "BILL", paperWidth);
  }

  function handleWhatsAppTable(model: PhysicalTableModel) {
    const receipt = buildSessionBillReceiptData(model, restaurantMeta, "TABLE BILL");
    if (!receipt) return;
    const url = buildWhatsAppReceiptUrl(receipt);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (tables.length === 0) {
    return (
      <div className="rounded-xl border border-[#E7E2DD] bg-white px-6 py-14 text-center">
        <Table2 className="mx-auto h-8 w-8 text-stone-300" />
        <p className="mt-3 text-base font-semibold text-[#18181B]">
          No physical tables configured yet
        </p>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#78716C]">
          Add your dining tables first so dine-in QR orders stay organized by table.
        </p>
        <Button asChild className="mt-4 bg-[#E15A2B] text-white hover:bg-[#C94A1E]">
          <Link href="/dashboard/tables">Configure Tables &amp; QR Codes</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 5.1 Compact Operational Summary Strip (Strict physical table counts, clickable filters) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setTableFilter("ALL")}
          className={cn(
            "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
            tableFilter === "ALL"
              ? "border-[#18181B] bg-white"
              : "border-[#E7E2DD] bg-white hover:border-stone-300"
          )}
        >
          <div>
            <p className="text-[11px] font-medium text-[#78716C]">Occupied tables</p>
            <p className="mt-0.5 text-lg font-bold text-[#18181B] tabular-nums">
              {summary.occupiedTables}
              <span className="text-xs font-medium text-[#78716C]"> / {summary.totalTables}</span>
            </p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-[#18181B]" />
        </button>

        <button
          type="button"
          onClick={() => toggleSummaryFilter("NEW_ORDER")}
          className={cn(
            "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
            tableFilter === "NEW_ORDER"
              ? "border-[#E15A2B] bg-[#FDF0E9]"
              : summary.newOrderTables > 0
                ? "border-[#E15A2B]/40 bg-white hover:bg-[#FDF0E9]/50"
                : "border-[#E7E2DD] bg-white hover:border-stone-300"
          )}
        >
          <div>
            <p className="text-[11px] font-medium text-[#78716C]">New orders</p>
            <p className="mt-0.5 text-lg font-bold text-[#C94A1E] tabular-nums">
              {summary.newOrdersTotal}
              <span className="ml-1 text-xs font-medium text-[#78716C]">
                ({summary.newOrderTables} {summary.newOrderTables === 1 ? "table" : "tables"})
              </span>
            </p>
          </div>
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              summary.newOrderTables > 0 ? "bg-[#E15A2B]" : "bg-stone-300"
            )}
          />
        </button>

        <button
          type="button"
          onClick={() => toggleSummaryFilter("SERVED")}
          className={cn(
            "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
            tableFilter === "SERVED"
              ? "border-[#059669] bg-emerald-50"
              : "border-[#E7E2DD] bg-white hover:border-stone-300"
          )}
        >
          <div>
            <p className="text-[11px] font-medium text-[#78716C]">Served</p>
            <p className="mt-0.5 text-lg font-bold text-[#059669] tabular-nums">
              {summary.servedTables}
              <span className="ml-1 text-xs font-medium text-[#78716C]">
                {summary.servedTables === 1 ? "table" : "tables"}
                {summary.readyToCloseTables > 0
                  ? ` · ${summary.readyToCloseTables} paid`
                  : ""}
              </span>
            </p>
          </div>
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              summary.servedTables > 0 ? "bg-[#059669]" : "bg-stone-300"
            )}
          />
        </button>

        <button
          type="button"
          onClick={() => toggleSummaryFilter("PAYMENT_DUE")}
          className={cn(
            "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
            tableFilter === "PAYMENT_DUE"
              ? "border-[#D97706] bg-amber-50"
              : "border-[#E7E2DD] bg-white hover:border-stone-300"
          )}
        >
          <div>
            <p className="text-[11px] font-medium text-[#78716C]">Payment due</p>
            <p className="mt-0.5 text-lg font-bold text-[#18181B] tabular-nums">
              {summary.paymentDueTables}
              <span className="ml-1 text-xs font-medium text-[#78716C]">
                {summary.paymentDueTables === 1 ? "table" : "tables"}
              </span>
            </p>
          </div>
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              summary.paymentDueTables > 0 ? "bg-[#D97706]" : "bg-stone-300"
            )}
          />
        </button>
      </div>

      {/* 5.2 Compact Needs Attention Bar — Only shown when pending orders exist */}
      {needsAttentionTables.length > 0 && (
        <section
          aria-label="Tables needing attention"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E15A2B]/30 bg-[#FDF0E9] px-3.5 py-2.5"
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[#C94A1E]">
            <span className="h-2 w-2 rounded-full bg-[#E15A2B]" />
            {needsAttentionTables.length}{" "}
            {needsAttentionTables.length === 1 ? "table needs" : "tables need"} attention
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {needsAttentionTables.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => onSelectKey(m.key)}
                className={cn(
                  "inline-flex min-h-[var(--touch-target-min)] sm:min-h-8 items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#E15A2B] cursor-pointer",
                  m.key === selectedKey
                    ? "border-[#18181B] ring-1 ring-[#18181B]"
                    : "border-[#E15A2B]/30"
                )}
              >
                <span>{m.displayTitle}</span>
                <span className="rounded bg-[#E15A2B] px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                  {m.pendingCount} new
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main Responsive Layout: Full-width grid when unselected; master-detail when selected */}
      <div
        className={cn(
          "grid min-w-0 gap-5 items-start",
          selectedModel ? "lg:grid-cols-[1fr_430px] xl:grid-cols-[1fr_470px]" : "grid-cols-1"
        )}
      >
        {/* Physical Table Grid / List Area */}
        <div className={cn("min-w-0 space-y-3.5", selectedModel && "hidden lg:block")}>
          {/* Search + Count Indicator + Grid/List Toggle */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search table # or name, order #..."
                  className="h-10 pl-9"
                />
              </div>
              <span className="hidden text-xs font-medium text-[#78716C] sm:inline tabular-nums">
                {filteredTables.length === tables.length
                  ? `${tables.length} configured`
                  : `${filteredTables.length} of ${tables.length} tables`}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <span className="text-xs font-medium text-[#78716C] sm:hidden tabular-nums">
                {filteredTables.length} of {tables.length} tables
              </span>
              <div className="inline-flex rounded-lg border border-[#E7E2DD] bg-white p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onChangeTableLayout("GRID")}
                  className={cn(
                    "inline-flex min-h-[var(--touch-target-min)] sm:min-h-8 items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer",
                    tableLayout === "GRID" ? "bg-[#18181B] text-white" : "text-[#57534E]"
                  )}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTableLayout("LIST")}
                  className={cn(
                    "inline-flex min-h-[var(--touch-target-min)] sm:min-h-8 items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer",
                    tableLayout === "LIST" ? "bg-[#18181B] text-white" : "text-[#57534E]"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  List
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Primary Filters + Filter Sheet Trigger (Shows tables earlier on phones) */}
          <div className="flex items-center gap-1 min-[360px]:gap-1.5 sm:hidden">
            {(
              [
                { key: "ALL", label: "All" },
                { key: "NEW_ORDER", label: "Attention" },
                { key: "PAYMENT_DUE", label: "Unpaid" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setTableFilter(f.key)}
                className={cn(
                  "min-h-[var(--touch-target-min)] min-w-0 flex-1 rounded-lg border px-1.5 min-[360px]:px-2.5 text-[11px] min-[360px]:text-xs font-semibold transition-colors cursor-pointer tabular-nums truncate",
                  tableFilter === f.key
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {f.label} ({filterCounts[f.key]})
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className={cn(
                "inline-flex min-h-[var(--touch-target-min)] shrink-0 items-center gap-1 rounded-lg border px-2 min-[360px]:px-2.5 text-[11px] min-[360px]:text-xs font-semibold cursor-pointer",
                !["ALL", "NEW_ORDER", "PAYMENT_DUE"].includes(tableFilter)
                  ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                  : "border-[#E7E2DD] bg-white text-[#57534E]"
              )}
              aria-label="More table status filters"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span>More</span>
            </button>
          </div>

          {/* Mobile Additional Status Filter Sheet */}
          <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Filter Tables by Status</DialogTitle>
                <DialogDescription>
                  Select an operational status to focus the floor view.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5 pt-1">
                {(
                  [
                    { key: "ALL", label: "All tables" },
                    { key: "NEW_ORDER", label: "Needs attention" },
                    { key: "IN_KITCHEN", label: "In kitchen" },
                    { key: "SERVED", label: "Served" },
                    { key: "PAYMENT_DUE", label: "Payment due" },
                    { key: "PAID_AWAITING_CLOSE", label: "Ready to close" },
                    { key: "AVAILABLE", label: "Available" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setTableFilter(f.key);
                      setMobileFiltersOpen(false);
                    }}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-sm font-semibold transition-colors cursor-pointer",
                      tableFilter === f.key
                        ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                        : "border-[#E7E2DD] bg-white text-[#18181B]"
                    )}
                  >
                    <span>{f.label}</span>
                    <span className="text-xs tabular-nums opacity-75">
                      {filterCounts[f.key]}
                    </span>
                  </button>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          {/* Desktop Operational Filter Chips (Preserved) */}
          <div className="hidden sm:flex sm:flex-wrap gap-1.5">
            {(
              [
                { key: "ALL", label: "All tables" },
                { key: "NEW_ORDER", label: "Needs attention" },
                { key: "IN_KITCHEN", label: "In kitchen" },
                { key: "SERVED", label: "Served" },
                { key: "PAYMENT_DUE", label: "Payment due" },
                { key: "PAID_AWAITING_CLOSE", label: "Ready to close" },
                { key: "AVAILABLE", label: "Available" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setTableFilter(f.key)}
                className={cn(
                  "shrink-0 min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums whitespace-nowrap",
                  tableFilter === f.key
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-white text-[#57534E] hover:border-stone-300 hover:text-[#18181B]"
                )}
              >
                {f.label} ({filterCounts[f.key]})
              </button>
            ))}
          </div>

          {/* Tables Grid or Compact List */}
          {filteredTables.length === 0 ? (
            <div className="rounded-xl border border-[#E7E2DD] bg-white py-12 text-center">
              <Table2 className="mx-auto h-7 w-7 text-stone-300" />
              <p className="mt-2.5 text-sm font-semibold text-[#18181B]">
                No tables match this filter
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                Clear search or switch to All tables ({tables.length}).
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setTableFilter("ALL");
                }}
                className="mt-3"
              >
                Show all tables
              </Button>
            </div>
          ) : tableLayout === "GRID" ? (
            <div
              className={cn(
                "grid gap-2.5",
                selectedModel
                  ? "grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
                  : "grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
              )}
            >
              {filteredTables.map((m) => {
                const meta = TABLE_STATE_META[m.state];
                const isSelected = m.key === selectedKey;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => onSelectKey(m.key)}
                    className={cn(
                      "flex min-h-[96px] flex-col justify-between rounded-[var(--radius-card)] border p-3 text-left transition-colors cursor-pointer",
                      meta.tileClass,
                      isSelected && "ring-2 ring-[#18181B] ring-offset-1"
                    )}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#18181B]">
                          {m.displayTitle}
                        </p>
                        {m.tableLabel && (
                          <p className="truncate text-[11px] text-[#78716C]">{m.tableLabel}</p>
                        )}
                      </div>
                      {m.pendingCount > 0 && (
                        <span className="shrink-0 rounded-md bg-[#E15A2B] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                          {m.pendingCount} new
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-1.5">
                      <span
                        className={cn(
                          "inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold",
                          meta.textClass
                        )}
                      >
                        <span className={cn("h-2 w-2 rounded-full shrink-0", meta.dotClass)} />
                        <span className="truncate">{meta.shortLabel}</span>
                      </span>
                      {m.totalAmount > 0 && (
                        <span className="shrink-0 text-xs font-bold text-[#18181B] tabular-nums">
                          {formatCurrency(m.totalAmount, currency)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
              <ul className="divide-y divide-[#E7E2DD]">
                {filteredTables.map((m) => {
                  const meta = TABLE_STATE_META[m.state];
                  const isSelected = m.key === selectedKey;
                  return (
                    <li key={m.key}>
                      <button
                        type="button"
                        onClick={() => onSelectKey(m.key)}
                        className={cn(
                          "flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer",
                          isSelected ? "bg-[#FDF0E9]" : "hover:bg-[#FAF8F5]"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={cn("h-2.5 w-2.5 rounded-full shrink-0", meta.dotClass)} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#18181B]">
                              {m.displayTitle}
                              {m.tableLabel ? (
                                <span className="ml-1.5 font-normal text-[#78716C]">
                                  · {m.tableLabel}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-[#57534E]">
                              {meta.label}
                              {m.eligibleOrderCount > 0
                                ? ` · ${m.eligibleOrderCount} ${
                                    m.eligibleOrderCount === 1 ? "round" : "rounds"
                                  }`
                                : ""}
                              {m.sessionOpenedAt
                                ? ` · ${formatDurationCompact(m.sessionOpenedAt)}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          {m.pendingCount > 0 && (
                            <span className="rounded-md bg-[#E15A2B] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                              {m.pendingCount} new
                            </span>
                          )}
                          <span className="min-w-[68px] text-right text-sm font-bold text-[#18181B] tabular-nums">
                            {m.totalAmount > 0 ? formatCurrency(m.totalAmount, currency) : "—"}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* 6. Contextual Selected Table Details (Side panel on desktop/tablet; full screen on mobile) */}
        {selectedModel && (
          <section
            aria-label={`Details for ${selectedModel.displayTitle}`}
            className="rounded-xl border border-[#E7E2DD] bg-white lg:sticky lg:top-6"
          >
            {/* 6.1 Session Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E7E2DD] px-4 py-3.5">
              <div className="flex min-w-0 items-start gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectKey(null)}
                  className="h-10 px-2.5 lg:hidden"
                  aria-label="Back to tables"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="text-xs font-semibold">Tables</span>
                </Button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#18181B]">
                      {selectedModel.displayTitle}
                    </h2>
                    {selectedModel.tableLabel && (
                      <span className="text-xs font-medium text-[#78716C]">
                        ({selectedModel.tableLabel})
                      </span>
                    )}
                    <StatusBadge
                      status={selectedModel.isSessionActive ? "ACTIVE" : "AVAILABLE"}
                      label={selectedModel.isSessionActive ? "Session: Active" : "Available"}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {selectedModel.sessionId
                      ? `Ref SES-${selectedModel.sessionId.slice(-6).toUpperCase()}`
                      : "Ready for next guest"}
                    {selectedModel.sessionOpenedAt
                      ? ` · Open ${formatDurationCompact(selectedModel.sessionOpenedAt)}`
                      : ""}
                    {selectedModel.orders.length > 0
                      ? ` · ${selectedModel.orders.length} ${
                          selectedModel.orders.length === 1 ? "round" : "rounds"
                        }`
                      : ""}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onSelectKey(null)}
                aria-label="Close table details"
                className="hidden h-9 w-9 shrink-0 p-0 lg:inline-flex"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {selectedModel.orders.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Table2 className="mx-auto h-8 w-8 text-stone-300" />
                <p className="mt-3 text-sm font-semibold text-[#18181B]">Table is available</p>
                <p className="mt-1 text-xs text-[#78716C]">
                  When a guest scans {selectedModel.displayTitle}&apos;s QR and orders, all rounds
                  will appear here under one running bill.
                </p>
              </div>
            ) : (
              <>
                {/* 7. Bill Utilities & Paper Width Preference */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2DD] bg-[#FAF8F5] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#78716C]">Receipt:</span>
                    <div className="inline-flex rounded-md border border-[#E7E2DD] bg-white p-0.5 text-[11px] font-semibold">
                      {(["58mm", "80mm"] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => onChangePaperWidth(w)}
                          className={cn(
                            "rounded px-2 py-0.5 cursor-pointer",
                            paperWidth === w ? "bg-[#18181B] text-white" : "text-[#78716C]"
                          )}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openBillPreview(selectedModel)}
                      className="h-8 bg-white px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View bill
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePrintTableBill(selectedModel)}
                      className="h-8 bg-white px-2.5 text-xs"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleWhatsAppTable(selectedModel)}
                      className="h-8 border-emerald-200 bg-white px-2.5 text-xs text-emerald-800 hover:bg-emerald-50"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      WhatsApp
                    </Button>
                  </div>
                </div>

                {/* 6.2 Flat Order Rounds (Separators instead of nested cards) */}
                <div className="max-h-[460px] divide-y divide-[#E7E2DD] overflow-y-auto px-4">
                  {selectedModel.orders.map((order, idx) => {
                    const nextAction = getNextOrderAction(order);
                    const isCancelled = order.status === "CANCELLED";
                    const isFinalized = ["COMPLETED", "CANCELLED"].includes(order.status);
                    const isPending = order.status === "PENDING";

                    return (
                      <div key={order.id} className="py-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#18181B]">
                                Round {idx + 1} · #{order.orderNumber}
                              </span>
                              <span className="text-[11px] text-[#78716C] tabular-nums">
                                {formatTimeInZone(order.createdAt, timeZone)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={order.status} prefix="Order" />
                              {!isCancelled && (
                                <StatusBadge
                                  status={getPaymentBadgeStatus(order.paymentStatus)}
                                  prefix="Payment"
                                />
                              )}
                              {order.paymentMethod === "UPI_ONLINE" &&
                                order.paymentStatus !== "PAID" &&
                                order.notes?.includes("verify on UPI") && (
                                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                                    Verify UPI app
                                  </span>
                                )}
                            </div>
                          </div>
                          <OrderTimerBadge
                            createdAt={order.createdAt}
                            isFinished={isFinalized}
                            timeZone={timeZone}
                          />
                        </div>

                        {order.customerName && (
                          <p className="mt-2 text-xs text-[#57534E]">
                            Guest: <span className="font-medium text-[#18181B]">{order.customerName}</span>
                          </p>
                        )}

                        <ul className="mt-3 space-y-1.5 text-sm">
                          {order.items.map((item) => {
                            const addons = parseAddonSnapshots(item.addonsSnapshot);
                            return (
                              <li
                                key={item.id}
                                className="flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-[#18181B]">
                                    <span className="mr-1.5 font-bold tabular-nums text-[#C94A1E]">
                                      {item.quantity}×
                                    </span>
                                    {item.name}
                                    {item.variantLabel ? (
                                      <span className="ml-1 text-xs text-[#78716C]">
                                        ({item.variantLabel})
                                      </span>
                                    ) : null}
                                  </p>
                                  {addons.length > 0 && (
                                    <p className="pl-5 text-xs text-[#78716C]">
                                      + {addons.map((a) => a.label).join(", ")}
                                    </p>
                                  )}
                                  {item.notes && (
                                    <p className="pl-5 text-xs font-medium text-amber-800">
                                      Note: {item.notes}
                                    </p>
                                  )}
                                </div>
                                <span className="shrink-0 text-xs font-semibold text-[#18181B] tabular-nums">
                                  {formatCurrency(item.subtotal, currency)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {order.notes && !order.notes.includes("Manual order by staff") && (
                          <p className="mt-2 rounded-lg bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#57534E]">
                            Note: {order.notes}
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between text-xs text-[#57534E]">
                          <span>Round total ({formatPaymentMethodLabel(order.paymentMethod)})</span>
                          <span className="font-bold text-[#18181B] tabular-nums">
                            {formatCurrency(order.totalAmount, currency)}
                          </span>
                        </div>

                        {/* 6.4 Action Hierarchy: One primary action + clear payment vs KOT vs decline */}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {nextAction && !isCancelled && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={updatingId === order.id}
                              onClick={() => onUpdateOrderStatus(order.id, nextAction.nextStatus)}
                              className="h-10 min-h-[44px] sm:min-h-[40px] bg-[#E15A2B] px-3.5 text-xs font-bold text-white hover:bg-[#C94A1E]"
                            >
                              {updatingId === order.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                nextAction.label
                              )}
                            </Button>
                          )}

                          {!isCancelled && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={updatingId === order.id}
                              onClick={() => onTogglePayment(order.id, order.paymentStatus)}
                              className={cn(
                                "h-10 min-h-[44px] sm:min-h-[40px] bg-white text-xs",
                                order.paymentStatus === "PAID" &&
                                  "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                              )}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                              {order.paymentStatus === "PAID" ? "Paid (Undo)" : "Confirm paid"}
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              openThermalPrintWindow(
                                buildOrderReceiptData(order, restaurantMeta, "KOT"),
                                "KOT",
                                paperWidth
                              )
                            }
                            className="h-10 min-h-[44px] sm:min-h-[40px] bg-white text-xs"
                          >
                            KOT
                          </Button>

                          {!isFinalized &&
                            (cancelConfirmOrderId === order.id ? (
                              <div className="ml-auto flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={updatingId === order.id}
                                  onClick={async () => {
                                    await onUpdateOrderStatus(order.id, "CANCELLED");
                                    setCancelConfirmOrderId(null);
                                  }}
                                  className="h-9 px-2.5 text-xs"
                                >
                                  Confirm cancel
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setCancelConfirmOrderId(null)}
                                  className="h-9 px-2 text-xs"
                                >
                                  Keep
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={updatingId === order.id}
                                onClick={() => setCancelConfirmOrderId(order.id)}
                                className="ml-auto h-9 text-xs text-[#78716C] hover:bg-red-50 hover:text-[#DC2626]"
                              >
                                {isPending ? "Decline" : "Cancel"}
                              </Button>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 7. Authoritative Running Bill & Safe Settlement Footer */}
                <div className="space-y-3 rounded-b-xl border-t border-[#E7E2DD] bg-[#FAF8F5] p-4">
                  <dl className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-[#78716C]">
                        Bill total
                        {selectedModel.taxAmount > 0 ? " (incl. tax)" : ""}
                      </dt>
                      <dd className="mt-0.5 text-sm font-bold text-[#18181B] tabular-nums">
                        {formatCurrency(selectedModel.totalAmount, currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#78716C]">Confirmed paid</dt>
                      <dd className="mt-0.5 text-sm font-bold text-[#059669] tabular-nums">
                        {formatCurrency(selectedModel.paidAmount, currency)}
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-[#78716C]">Balance due</dt>
                      <dd className="mt-0.5 text-base font-extrabold text-[#18181B] tabular-nums">
                        {formatCurrency(selectedModel.balanceDue, currency)}
                      </dd>
                    </div>
                  </dl>

                  {selectedModel.pendingCount > 0 && (
                    <p className="text-xs font-medium text-[#C94A1E]">
                      {selectedModel.pendingCount} pending{" "}
                      {selectedModel.pendingCount === 1 ? "order" : "orders"} included in running
                      value — accept or decline before closing table.
                    </p>
                  )}

                  {selectedModel.sessionId && selectedModel.isSessionActive && (
                    <Button
                      type="button"
                      variant={selectedModel.balanceDue === 0 ? "default" : "outline"}
                      onClick={() => openSettleDialog(selectedModel)}
                      className={cn(
                        "h-11 w-full font-bold",
                        selectedModel.balanceDue === 0 &&
                          "bg-[#059669] text-white hover:bg-emerald-700"
                      )}
                    >
                      <Receipt className="h-4 w-4" />
                      {selectedModel.balanceDue === 0
                        ? `Close ${selectedModel.displayTitle} (Paid)`
                        : `Review & Settle ${selectedModel.displayTitle}`}
                    </Button>
                  )}
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* Safe Settlement & Closure Dialog */}
      <Dialog
        open={Boolean(settleTarget)}
        onOpenChange={(open) => {
          if (!open && !closingSessionId) setSettleTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Review &amp; Settle {settleTarget?.displayTitle}</DialogTitle>
            <DialogDescription>
              Closing moves this dining session to History and frees the table for the next guest.
            </DialogDescription>
          </DialogHeader>

          {settleTarget && (
            <div className="space-y-4">
              {/* Block closure when unresolved kitchen/pending orders exist */}
              {settleTarget.unresolvedOrders.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                    <div>
                      <p className="font-bold">
                        {settleTarget.unresolvedOrders.length} active{" "}
                        {settleTarget.unresolvedOrders.length === 1 ? "order is" : "orders are"}{" "}
                        still in service
                      </p>
                      <p className="mt-1 text-red-800">
                        Mark{" "}
                        {settleTarget.unresolvedOrders.map((o) => `#${o.orderNumber}`).join(", ")}{" "}
                        as Served or Cancel them before closing this table.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Eligible rounds</span>
                  <span className="font-semibold text-[#18181B]">{settleTarget.orderCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Payable bill total</span>
                  <span className="font-bold text-[#18181B] tabular-nums">
                    {formatCurrency(settleTarget.totalAmount, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Already confirmed paid</span>
                  <span className="font-semibold text-[#059669] tabular-nums">
                    {formatCurrency(settleTarget.paidAmount, currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E7E2DD] pt-2">
                  <span className="font-semibold text-[#18181B]">Outstanding balance</span>
                  <span className="font-extrabold text-[#C94A1E] tabular-nums">
                    {formatCurrency(settleTarget.balanceDue, currency)}
                  </span>
                </div>
              </div>

              {settleTarget.balanceDue > 0 && settleTarget.unresolvedOrders.length === 0 && (
                <div className="space-y-3 rounded-xl border border-[#E7E2DD] bg-white p-3.5">
                  <p className="text-xs font-bold text-[#18181B]">
                    Confirm payment mode received ({formatCurrency(settleTarget.balanceDue, currency)})
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "CASH_AT_COUNTER", label: "Cash", icon: Receipt },
                        { id: "UPI_ONLINE", label: "UPI Verified", icon: Smartphone },
                        { id: "CARD", label: "Card", icon: CreditCard },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSettlePaymentMethod(m.id)}
                          className={cn(
                            "flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors cursor-pointer",
                            settlePaymentMethod === m.id
                              ? "border-[#18181B] bg-[#18181B] text-white"
                              : "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E] hover:border-stone-300"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs text-[#57534E]">
                    <input
                      type="checkbox"
                      checked={paymentVerifiedChecked}
                      onChange={(e) => setPaymentVerifiedChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                    />
                    <span>
                      I have verified full payment of{" "}
                      <strong className="text-[#18181B]">
                        {formatCurrency(settleTarget.balanceDue, currency)}
                      </strong>{" "}
                      ({formatPaymentMethodLabel(settlePaymentMethod)}).
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={Boolean(closingSessionId)}
              onClick={() => setSettleTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                Boolean(closingSessionId) ||
                !settleTarget ||
                settleTarget.unresolvedOrders.length > 0 ||
                (settleTarget.balanceDue > 0 && !paymentVerifiedChecked)
              }
              onClick={async () => {
                if (!settleTarget) return;
                await onConfirmSettle(settleTarget, {
                  markUnpaidAsPaid: settleTarget.balanceDue > 0,
                  paymentMethod:
                    settleTarget.balanceDue > 0 ? settlePaymentMethod : undefined,
                });
                setSettleTarget(null);
              }}
              className="bg-[#E15A2B] text-white hover:bg-[#C94A1E]"
            >
              {closingSessionId ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              Confirm Settlement &amp; Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bill Preview Modal */}
      <BillPreviewDialog
        open={Boolean(billPreviewReceipt)}
        onOpenChange={(open) => {
          if (!open) setBillPreviewReceipt(null);
        }}
        receipt={billPreviewReceipt}
        paperWidth={paperWidth}
        onChangePaperWidth={onChangePaperWidth}
        timeZone={timeZone}
      />
    </div>
  );
}
