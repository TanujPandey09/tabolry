"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Eye,
  Loader2,
  Printer,
  Receipt,
  Search,
  Share2,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { MobileFilterButton, MobileFilterSheet } from "@/components/ui/mobile-filter-sheet";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import type {
  HistoryTransactionPayload,
} from "@/app/api/table-sessions/route";
import {
  formatChannelLabel,
  formatDateTimeInZone,
  formatPaymentMethodLabel,
  formatTimeInZone,
  getPaymentBadgeStatus,
} from "./types";
import { BillPreviewDialog } from "./live-service-shared";

interface HistoryApiResponse {
  timezone: string;
  preset: string;
  fromDateKey: string;
  toDateKey: string;
  summary: {
    closedSessionsCount: number;
    completedOrdersCount: number;
    cancelledOrdersCount: number;
    confirmedCollections: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  transactions: HistoryTransactionPayload[];
}

interface HistoryWorkspaceProps {
  paperWidth: ThermalPaperWidth;
  onChangePaperWidth: (w: ThermalPaperWidth) => void;
  refreshSignal: number;
  restaurantMeta: {
    name?: string | null;
    currency?: string | null;
    timezone?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
}

export function HistoryWorkspace({
  paperWidth,
  onChangePaperWidth,
  refreshSignal,
  restaurantMeta,
}: HistoryWorkspaceProps) {
  const currency = restaurantMeta?.currency || "INR";
  const timeZone = restaurantMeta?.timezone || "Asia/Kolkata";

  const [preset, setPreset] = React.useState<"today" | "yesterday" | "7d" | "30d" | "custom">("today");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");
  const [searchInput, setSearchInput] = React.useState("");
  const debouncedQuery = useDebouncedValue(searchInput.trim(), 250);
  const [channel, setChannel] = React.useState<"ALL" | "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY">("ALL");
  const [paymentMethod, setPaymentMethod] = React.useState<"ALL" | "CASH_AT_COUNTER" | "UPI_ONLINE" | "CARD">("ALL");
  const [txStatus, setTxStatus] = React.useState<"ALL" | "SETTLED" | "CANCELLED">("ALL");
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<HistoryApiResponse | null>(null);
  const [mobileTransactions, setMobileTransactions] = React.useState<HistoryTransactionPayload[]>([]);

  const [selectedTx, setSelectedTx] = React.useState<HistoryTransactionPayload | null>(null);
  const [receiptPreview, setReceiptPreview] = React.useState<PrintableReceiptData | null>(null);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  const abortRef = React.useRef<AbortController | null>(null);

  const loadHistory = React.useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (page === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    setError(null);
    try {
      const params = new URLSearchParams({
        view: "history",
        preset,
        channel,
        paymentMethod,
        txStatus,
        page: String(page),
        limit: "20",
      });
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (preset === "custom" && fromDate) params.set("from", fromDate);
      if (preset === "custom" && toDate) params.set("to", toDate);

      const res = await fetch(`/api/table-sessions?${params.toString()}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to load transaction history");
      const payload = json as HistoryApiResponse;
      setData(payload);
      setMobileTransactions((prev) => {
        if (page === 1) return payload.transactions;
        const existingKeys = new Set(prev.map((t) => `${t.kind}-${t.id}`));
        const appended = payload.transactions.filter((t) => !existingKeys.has(`${t.kind}-${t.id}`));
        return [...prev, ...appended];
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Could not load history");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [preset, fromDate, toDate, channel, paymentMethod, txStatus, page, debouncedQuery]);

  React.useEffect(() => {
    void loadHistory();
    return () => abortRef.current?.abort();
  }, [loadHistory, refreshSignal]);

  function buildTransactionReceipt(tx: HistoryTransactionPayload): PrintableReceiptData {
    const eligibleOrders = tx.orders.filter((o) => o.status !== "CANCELLED");
    const ordersToUse = eligibleOrders.length > 0 ? eligibleOrders : tx.orders;
    const allItems = ordersToUse.flatMap((o) =>
      o.items.map((it) => ({
        name: it.name,
        variantLabel: it.variantLabel ?? null,
        addonsSnapshot: parseAddonSnapshots(it.addonsSnapshot),
        quantity: it.quantity,
        price: Number(it.price),
        subtotal: Number(it.subtotal),
        notes: it.notes,
      }))
    );
    const firstGuest = ordersToUse.find((o) => o.customerName || o.customerPhone);

    return {
      restaurantName: restaurantMeta?.name || "Tablory Restaurant",
      restaurantPhone: restaurantMeta?.phone ?? null,
      restaurantAddress: restaurantMeta?.address ?? null,
      currency,
      title: tx.kind === "SESSION" ? "FINAL DINING RECEIPT" : "ORDER RECEIPT",
      orderNumber: ordersToUse.map((o) => o.orderNumber).join(", "),
      tableNumber: tx.tableNumber,
      orderType: tx.channel,
      customerName: firstGuest?.customerName ?? null,
      customerPhone: firstGuest?.customerPhone ?? null,
      createdAt: tx.closedAt,
      items: allItems,
      subtotal: tx.subtotal,
      taxAmount: tx.taxAmount,
      deliveryFee: tx.deliveryFee,
      totalAmount: tx.finalAmount,
      paymentStatus: tx.paymentVerified ? "PAID" : tx.status === "CANCELLED" ? "CANCELLED" : "PENDING",
      paymentMethod: tx.paymentMethods.length === 1 ? tx.paymentMethods[0] : undefined,
      notes: tx.notes,
    };
  }

  return (
    <div className="space-y-4">
      {/* 10.2 History Summary Strip (Compact 2+1 financial highlight on mobile, 3-col on sm+) */}
      <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="col-span-2 rounded-xl bg-[#18181B] px-4 py-3 text-white sm:col-span-1 sm:order-3 sm:border sm:border-[#E7E2DD] sm:bg-white sm:text-[#18181B]">
          <p className="text-xs font-medium text-stone-400 sm:text-[#78716C]">
            Confirmed collections
          </p>
          <p className="mt-0.5 text-2xl sm:text-xl font-bold text-emerald-400 sm:text-[#059669] tabular-nums">
            {formatCurrency(data?.summary.confirmedCollections ?? 0, currency)}
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-[#E7E2DD] bg-white px-3.5 py-3 sm:order-1 sm:px-4">
          <p className="truncate text-xs font-medium text-[#78716C]">Closed sessions</p>
          <p className="mt-0.5 text-xl font-bold text-[#18181B] tabular-nums">
            {data?.summary.closedSessionsCount ?? 0}
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-[#E7E2DD] bg-white px-3.5 py-3 sm:order-2 sm:px-4">
          <p className="truncate text-xs font-medium text-[#78716C]">Completed orders</p>
          <p className="mt-0.5 text-xl font-bold text-[#18181B] tabular-nums">
            {data?.summary.completedOrdersCount ?? 0}
            {Boolean(data?.summary.cancelledOrdersCount) && (
              <span className="ml-1.5 text-[11px] font-medium text-[#78716C]">
                ({data?.summary.cancelledOrdersCount} cancelled)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Mobile Flipkart/Apple-Style Search + Filter Button (< sm) */}
      <div className="space-y-2 sm:hidden">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search table, SES-..., ORD-..."
              className="h-10 bg-white pl-9"
            />
          </div>
          <MobileFilterButton
            activeCount={
              (preset !== "today" ? 1 : 0) +
              (channel !== "ALL" ? 1 : 0) +
              (paymentMethod !== "ALL" ? 1 : 0) +
              (txStatus !== "ALL" ? 1 : 0)
            }
            onClick={() => setMobileFiltersOpen(true)}
          />
        </div>
        <p className="flex items-center gap-1.5 px-0.5 text-[11px] font-medium text-[#78716C]">
          <Calendar className="h-3.5 w-3.5" />
          <span>
            {data
              ? `${data.fromDateKey === data.toDateKey ? data.fromDateKey : `${data.fromDateKey} to ${data.toDateKey}`}`
              : timeZone}
          </span>
        </p>
      </div>

      {/* Mobile History Filter Bottom Sheet */}
      <MobileFilterSheet
        open={mobileFiltersOpen}
        onOpenChange={setMobileFiltersOpen}
        title="Filter Order History"
        hasActiveFilters={
          preset !== "today" ||
          channel !== "ALL" ||
          paymentMethod !== "ALL" ||
          txStatus !== "ALL"
        }
        onReset={() => {
          setPreset("today");
          setFromDate("");
          setToDate("");
          setChannel("ALL");
          setPaymentMethod("ALL");
          setTxStatus("ALL");
          setPage(1);
        }}
        applyLabel="Apply Filters"
      >
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Date Range</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "7d", label: "Last 7 days" },
                { id: "30d", label: "Last 30 days" },
                { id: "custom", label: "Custom range" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPreset(p.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[42px] rounded-xl border px-3 text-xs font-semibold cursor-pointer",
                  preset === p.id
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          {preset === "custom" && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="space-y-1 text-xs font-medium text-[#57534E]">
                <span>From</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-[#E7E2DD] bg-white px-2 text-xs text-[#18181B]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#57534E]">
                <span>To</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-[#E7E2DD] bg-white px-2 text-xs text-[#18181B]"
                />
              </label>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Channel</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "ALL", label: "All channels" },
                { id: "DINE_IN", label: "Dine-in" },
                { id: "TAKEAWAY", label: "Takeaway" },
                { id: "ROOM_DELIVERY", label: "Delivery" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setChannel(opt.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[42px] rounded-xl border px-3 text-xs font-semibold cursor-pointer",
                  channel === opt.id
                    ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Payment Method</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "ALL", label: "All methods" },
                { id: "UPI_ONLINE", label: "UPI" },
                { id: "CASH_AT_COUNTER", label: "Cash" },
                { id: "CARD", label: "Card" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setPaymentMethod(opt.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[42px] rounded-xl border px-3 text-xs font-semibold cursor-pointer",
                  paymentMethod === opt.id
                    ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Status</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "SETTLED", label: "Settled" },
                { id: "CANCELLED", label: "Cancelled" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTxStatus(opt.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[42px] rounded-xl border px-2 text-xs font-semibold cursor-pointer",
                  txStatus === opt.id
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </MobileFilterSheet>

      {/* 10.3 Desktop Server-Side Filters (sm+, Preserved) */}
      <div className="hidden sm:block space-y-3 rounded-xl border border-[#E7E2DD] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "7d", label: "Last 7 days" },
                { id: "30d", label: "Last 30 days" },
                { id: "custom", label: "Custom range" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPreset(p.id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  preset === p.id
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E] hover:border-stone-300"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#78716C]">
            <Calendar className="h-3.5 w-3.5" />
            {data
              ? `${data.fromDateKey === data.toDateKey ? data.fromDateKey : `${data.fromDateKey} to ${data.toDateKey}`} (${data.timezone})`
              : timeZone}
          </span>
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E7E2DD] bg-[#FAF8F5] p-2.5 text-xs">
            <label className="flex items-center gap-1.5 font-medium text-[#57534E]">
              <span>From</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border border-[#E7E2DD] bg-white px-2 text-xs text-[#18181B]"
              />
            </label>
            <label className="flex items-center gap-1.5 font-medium text-[#57534E]">
              <span>To</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border border-[#E7E2DD] bg-white px-2 text-xs text-[#18181B]"
              />
            </label>
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Table, session SES-..., ORD-..."
              className="h-10 pl-9"
            />
          </div>

          <select
            aria-label="Filter by ordering channel"
            value={channel}
            onChange={(e) => {
              setChannel(e.target.value as typeof channel);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
          >
            <option value="ALL">All channels</option>
            <option value="DINE_IN">Dine-in</option>
            <option value="TAKEAWAY">Takeaway</option>
            <option value="ROOM_DELIVERY">Delivery</option>
          </select>

          <select
            aria-label="Filter by payment method"
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value as typeof paymentMethod);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
          >
            <option value="ALL">All payment methods</option>
            <option value="CASH_AT_COUNTER">Cash</option>
            <option value="UPI_ONLINE">UPI</option>
            <option value="CARD">Card</option>
          </select>

          <select
            aria-label="Filter by transaction status"
            value={txStatus}
            onChange={(e) => {
              setTxStatus(e.target.value as typeof txStatus);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
          >
            <option value="ALL">All statuses</option>
            <option value="SETTLED">Settled &amp; Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* 10.4 History Table / Mobile List */}
      <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#57534E]">
            <Loader2 className="h-4 w-4 animate-spin text-[#E15A2B]" />
            Loading historical transactions...
          </div>
        ) : error ? (
          <div className="py-14 text-center px-4">
            <p className="text-sm font-semibold text-[#DC2626]">{error}</p>
            <Button type="button" variant="outline" size="sm" onClick={loadHistory} className="mt-3">
              Retry
            </Button>
          </div>
        ) : !data || data.transactions.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Receipt className="mx-auto h-8 w-8 text-stone-300" />
            <p className="mt-3 text-sm font-semibold text-[#18181B]">
              No completed transactions in this period
            </p>
            <p className="mt-1 text-xs text-[#78716C]">
              Closed dining sessions and finalized orders appear here automatically.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E7E2DD] bg-[#FAF8F5] text-xs font-semibold text-[#57534E]">
                  <tr>
                    <th className="px-4 py-3">Table / Channel</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Rounds</th>
                    <th className="px-4 py-3">Final Bill</th>
                    <th className="px-4 py-3">Confirmed Paid</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Closed Time</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E2DD]">
                  {data.transactions.map((tx) => (
                    <tr key={`${tx.kind}-${tx.id}`} className="hover:bg-[#FAF8F5]/70">
                      <td className="px-4 py-3 font-semibold text-[#18181B]">
                        <div>{tx.displayLabel}</div>
                        <div className="text-xs font-normal text-[#78716C]">
                          {formatChannelLabel(tx.channel)}
                          {tx.tableLabel && tx.kind === "SESSION" ? ` · ${tx.tableLabel}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#57534E]">
                        {tx.reference}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#57534E] tabular-nums">
                        {tx.roundCount} {tx.roundCount === 1 ? "round" : "rounds"}
                        {tx.cancelledRoundCount > 0 && (
                          <span className="ml-1 text-[#DC2626]">
                            ({tx.cancelledRoundCount} cancelled)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#18181B] tabular-nums">
                        {formatCurrency(tx.finalAmount, currency)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#059669] tabular-nums">
                        {formatCurrency(tx.confirmedPaidAmount, currency)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#57534E]">
                        {tx.paymentMethods.length > 0
                          ? tx.paymentMethods.map(formatPaymentMethodLabel).join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#57534E] tabular-nums">
                        {formatDateTimeInZone(tx.closedAt, timeZone)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedTx(tx)}
                          className="h-8 bg-white text-xs"
                        >
                          View details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards (Server-Side Infinite Scroll) */}
            <ul className="divide-y divide-[#E7E2DD] md:hidden">
              {mobileTransactions.map((tx) => (
                <li key={`${tx.kind}-${tx.id}`} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#18181B]">{tx.displayLabel}</p>
                      <p className="text-xs text-[#78716C]">
                        {tx.reference} · {tx.roundCount}{" "}
                        {tx.roundCount === 1 ? "round" : "rounds"} ·{" "}
                        {formatDateTimeInZone(tx.closedAt, timeZone)}
                      </p>
                    </div>
                    <StatusBadge status={tx.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-xs text-[#57534E]">
                      Paid:{" "}
                      <strong className="text-[#059669] tabular-nums">
                        {formatCurrency(tx.confirmedPaidAmount, currency)}
                      </strong>{" "}
                      /{" "}
                      <span className="tabular-nums">
                        {formatCurrency(tx.finalAmount, currency)}
                      </span>
                      {tx.paymentMethods.length > 0 &&
                        ` · ${tx.paymentMethods.map(formatPaymentMethodLabel).join(", ")}`}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedTx(tx)}
                      className="h-9 bg-white text-xs"
                    >
                      View details
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Mobile Server-Side Infinite Scroll (< md) */}
            <InfiniteScrollSentinel
              hasMore={page < data.pagination.totalPages}
              isLoading={loadingMore}
              onLoadMore={() => setPage((p) => (p < data.pagination.totalPages ? p + 1 : p))}
              loadedCount={mobileTransactions.length}
              totalCount={data.pagination.total}
              itemLabel="transactions"
            />

            {/* Desktop Server-side Pagination (md+) */}
            {data.pagination.totalPages > 1 && (
              <div className="hidden md:flex items-center justify-between border-t border-[#E7E2DD] bg-[#FAF8F5] px-4 py-3 text-xs text-[#57534E]">
                <span className="tabular-nums">
                  Page {data.pagination.page} of {data.pagination.totalPages} ·{" "}
                  {data.pagination.total} transactions
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 bg-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-8 bg-white"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 10.5 Read-Only Historical Details Dialog */}
      <Dialog
        open={Boolean(selectedTx)}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          {selectedTx && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{selectedTx.displayLabel}</DialogTitle>
                  <StatusBadge status={selectedTx.status} />
                </div>
                <DialogDescription>
                  Ref: {selectedTx.reference} · {formatChannelLabel(selectedTx.channel)} · Read-only
                  finalized record
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3.5 text-xs">
                  <div>
                    <dt className="text-[#78716C]">Opened</dt>
                    <dd className="mt-0.5 font-semibold text-[#18181B]">
                      {formatDateTimeInZone(selectedTx.openedAt, timeZone)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#78716C]">Closed</dt>
                    <dd className="mt-0.5 font-semibold text-[#18181B]">
                      {formatDateTimeInZone(selectedTx.closedAt, timeZone)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#78716C]">Final bill</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#18181B] tabular-nums">
                      {formatCurrency(selectedTx.finalAmount, currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#78716C]">Confirmed payment</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#059669] tabular-nums">
                      {formatCurrency(selectedTx.confirmedPaidAmount, currency)}
                      {selectedTx.paymentMethods.length > 0
                        ? ` (${selectedTx.paymentMethods.map(formatPaymentMethodLabel).join(", ")})`
                        : ""}
                    </dd>
                  </div>
                </dl>

                {/* Order Rounds History */}
                <div className="divide-y divide-[#E7E2DD] rounded-xl border border-[#E7E2DD] bg-white px-4">
                  {selectedTx.orders.map((ord, idx) => {
                    const isCancelled = ord.status === "CANCELLED";
                    return (
                      <div key={ord.id} className="py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#18181B]">
                              {selectedTx.orders.length > 1 ? `Round ${idx + 1} · ` : ""}#
                              {ord.orderNumber}
                            </span>
                            <StatusBadge status={ord.status} prefix="Order" />
                            {!isCancelled && (
                              <StatusBadge
                                status={getPaymentBadgeStatus(
                                  ord.paymentStatus as "PENDING" | "PAID" | "REFUNDED"
                                )}
                                prefix="Payment"
                              />
                            )}
                          </div>
                          <span className="text-xs text-[#78716C] tabular-nums">
                            {formatTimeInZone(ord.createdAt, timeZone)}
                          </span>
                        </div>

                        <ul className="mt-2.5 space-y-1 text-xs">
                          {ord.items.map((it) => {
                            const addons = parseAddonSnapshots(it.addonsSnapshot);
                            return (
                              <li
                                key={it.id}
                                className={cn(
                                  "flex justify-between gap-2",
                                  isCancelled && "line-through text-[#78716C]"
                                )}
                              >
                                <span>
                                  <strong className="mr-1 text-[#C94A1E]">{it.quantity}×</strong>
                                  {it.name}
                                  {it.variantLabel ? ` (${it.variantLabel})` : ""}
                                  {addons.length > 0
                                    ? ` + ${addons.map((a) => a.label).join(", ")}`
                                    : ""}
                                </span>
                                <span className="font-semibold tabular-nums">
                                  {formatCurrency(it.subtotal, currency)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {ord.notes && (
                          <p className="mt-2 text-[11px] text-[#78716C]">Note: {ord.notes}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Read-only Receipt Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E2DD] pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReceiptPreview(buildTransactionReceipt(selectedTx))}
                  >
                    <Eye className="h-4 w-4" />
                    View receipt
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const url = buildWhatsAppReceiptUrl(buildTransactionReceipt(selectedTx));
                        window.open(url, "_blank", "noopener,noreferrer");
                      }}
                      className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                    >
                      <Share2 className="h-4 w-4" />
                      Share
                    </Button>
                    <Button
                      type="button"
                      onClick={() =>
                        openThermalPrintWindow(
                          buildTransactionReceipt(selectedTx),
                          "BILL",
                          paperWidth
                        )
                      }
                      className="bg-[#18181B] text-white hover:bg-stone-800"
                    >
                      <Printer className="h-4 w-4" />
                      Print ({paperWidth})
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <BillPreviewDialog
        open={Boolean(receiptPreview)}
        onOpenChange={(open) => {
          if (!open) setReceiptPreview(null);
        }}
        receipt={receiptPreview}
        paperWidth={paperWidth}
        onChangePaperWidth={onChangePaperWidth}
        timeZone={timeZone}
      />
    </div>
  );
}
