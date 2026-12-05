"use client";

import * as React from "react";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Printer,
  Search,
  ShoppingBag,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { MobileFilterButton, MobileFilterSheet } from "@/components/ui/mobile-filter-sheet";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { parseAddonSnapshots } from "@/lib/menu-variants";
import { openThermalPrintWindow, type ThermalPaperWidth } from "@/lib/print-receipt";
import {
  buildOrderReceiptData,
  formatChannelLabel,
  formatPaymentMethodLabel,
  formatTimeInZone,
  getNextOrderAction,
  getPaymentBadgeStatus,
  type LiveOrder,
} from "./types";
import { OrderTimerBadge } from "./live-service-shared";

type OrderStatusFilter = "ALL" | "NEW" | "IN_PROGRESS" | "SERVED" | "COMPLETED";
type ChannelFilter = "ALL" | "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";

interface OrdersWorkspaceProps {
  orders: LiveOrder[];
  paperWidth: ThermalPaperWidth;
  updatingId: string | null;
  onUpdateOrderStatus: (orderId: string, status: LiveOrder["status"]) => Promise<void>;
  onTogglePayment: (orderId: string, current: LiveOrder["paymentStatus"]) => Promise<void>;
  onOpenTable: (tableId: string) => void;
  restaurantMeta: {
    name?: string | null;
    currency?: string | null;
    timezone?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
}

const PAGE_SIZE = 25;

export function OrdersWorkspace({
  orders,
  paperWidth,
  updatingId,
  onUpdateOrderStatus,
  onTogglePayment,
  onOpenTable,
  restaurantMeta,
}: OrdersWorkspaceProps) {
  const currency = restaurantMeta?.currency || "INR";
  const timeZone = restaurantMeta?.timezone || "Asia/Kolkata";

  const [statusFilter, setStatusFilter] = React.useState<OrderStatusFilter>("ALL");
  const [channelFilter, setChannelFilter] = React.useState<ChannelFilter>("ALL");
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [visibleLimit, setVisibleLimit] = React.useState(PAGE_SIZE);
  const [cancelConfirmId, setCancelConfirmId] = React.useState<string | null>(null);

  // Compute round index per active TableSession so additional rounds are immediately clear
  const roundIndexMap = React.useMemo(() => {
    const bySession = new Map<string, LiveOrder[]>();
    for (const o of orders) {
      if (!o.sessionId) continue;
      const list = bySession.get(o.sessionId) ?? [];
      list.push(o);
      bySession.set(o.sessionId, list);
    }
    const map = new Map<string, { index: number; total: number }>();
    for (const list of bySession.values()) {
      const sorted = [...list].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      sorted.forEach((ord, idx) => {
        map.set(ord.id, { index: idx + 1, total: sorted.length });
      });
    }
    return map;
  }, [orders]);

  // Base non-cancelled live orders (plus active-session completed orders awaiting table close)
  const activeChannelOrders = React.useMemo(() => {
    return orders.filter((o) => {
      if (o.status === "CANCELLED") return false;
      if (o.session && o.session.status !== "ACTIVE") return false;
      return true;
    });
  }, [orders]);

  const statusCounts = React.useMemo(() => {
    const base = activeChannelOrders.filter(
      (o) => channelFilter === "ALL" || o.orderType === channelFilter
    );
    return {
      ALL: base.length,
      NEW: base.filter((o) => o.status === "PENDING").length,
      IN_PROGRESS: base.filter((o) =>
        ["CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status)
      ).length,
      SERVED: base.filter((o) => o.status === "SERVED").length,
      COMPLETED: base.filter((o) => o.status === "COMPLETED").length,
    };
  }, [activeChannelOrders, channelFilter]);

  const channelCounts = React.useMemo(() => {
    return {
      ALL: activeChannelOrders.length,
      DINE_IN: activeChannelOrders.filter((o) => o.orderType === "DINE_IN").length,
      TAKEAWAY: activeChannelOrders.filter((o) => o.orderType === "TAKEAWAY").length,
      ROOM_DELIVERY: activeChannelOrders.filter((o) => o.orderType === "ROOM_DELIVERY").length,
    };
  }, [activeChannelOrders]);

  const debouncedSearch = useDebouncedValue(searchQuery, 180);

  const filteredOrders = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return activeChannelOrders
      .filter((o) => {
        if (channelFilter !== "ALL" && o.orderType !== channelFilter) return false;
        if (statusFilter === "NEW" && o.status !== "PENDING") return false;
        if (
          statusFilter === "IN_PROGRESS" &&
          !["CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status)
        ) {
          return false;
        }
        if (statusFilter === "SERVED" && o.status !== "SERVED") return false;
        if (statusFilter === "COMPLETED" && o.status !== "COMPLETED") return false;

        if (q) {
          const tableText = o.table
            ? `table ${o.table.tableNumber} ${o.table.label || ""}`
            : formatChannelLabel(o.orderType);
          const hay = `${o.orderNumber} ${tableText} ${o.customerName || ""} ${
            o.customerPhone || ""
          } ${o.deliveryAddress || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Priority: new orders awaiting acceptance first (FIFO oldest first within each bucket)
        const aPending = a.status === "PENDING" ? 0 : 1;
        const bPending = b.status === "PENDING" ? 0 : 1;
        if (aPending !== bPending) return aPending - bPending;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
  }, [activeChannelOrders, channelFilter, statusFilter, debouncedSearch]);

  const visibleOrders = filteredOrders.slice(0, visibleLimit);

  return (
    <div className="space-y-4">
      {/* Mobile Flipkart/Apple-Style Search + Filter Button (< sm) */}
      <div className="flex items-center gap-2 sm:hidden">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <Input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Search order #, table, guest..."
            className="bg-white pl-9"
          />
        </div>
        <MobileFilterButton
          activeCount={
            (channelFilter !== "ALL" ? 1 : 0) + (statusFilter !== "ALL" ? 1 : 0)
          }
          onClick={() => setMobileFiltersOpen(true)}
        />
      </div>

      {/* Mobile Orders Filter Bottom Sheet */}
      <MobileFilterSheet
        open={mobileFiltersOpen}
        onOpenChange={setMobileFiltersOpen}
        title="Filter Orders"
        hasActiveFilters={channelFilter !== "ALL" || statusFilter !== "ALL"}
        onReset={() => {
          setChannelFilter("ALL");
          setStatusFilter("ALL");
          setVisibleLimit(PAGE_SIZE);
        }}
        applyLabel={`Show ${filteredOrders.length} ${filteredOrders.length === 1 ? "order" : "orders"}`}
      >
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Channel</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: "ALL", label: "All channels" },
                { key: "DINE_IN", label: "Dine-in" },
                { key: "TAKEAWAY", label: "Takeaway" },
                { key: "ROOM_DELIVERY", label: "Delivery" },
              ] as const
            ).map((ch) => (
              <button
                key={ch.key}
                type="button"
                onClick={() => {
                  setChannelFilter(ch.key);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={cn(
                  "flex min-h-[var(--touch-target-min)] items-center justify-between rounded-xl border px-3 text-xs font-semibold tabular-nums cursor-pointer",
                  channelFilter === ch.key
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                <span>{ch.label}</span>
                <span className="opacity-75">{channelCounts[ch.key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Order Status</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: "ALL", label: "All orders" },
                { key: "NEW", label: "New orders" },
                { key: "IN_PROGRESS", label: "In progress" },
                { key: "SERVED", label: "Served" },
                { key: "COMPLETED", label: "Completed" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setStatusFilter(f.key);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={cn(
                  "flex min-h-[var(--touch-target-min)] items-center justify-between rounded-xl border px-3 text-xs font-semibold tabular-nums cursor-pointer",
                  statusFilter === f.key
                    ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                <span>{f.label}</span>
                <span className="opacity-75">{statusCounts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>
      </MobileFilterSheet>

      {/* Desktop Search + Channel Filter (sm+, Preserved) */}
      <div className="hidden sm:flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <Input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Search order #, table #, guest name or phone..."
            className="h-10 pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "All channels" },
              { key: "DINE_IN", label: "Dine-in" },
              { key: "TAKEAWAY", label: "Takeaway" },
              { key: "ROOM_DELIVERY", label: "Delivery" },
            ] as const
          ).map((ch) => (
            <button
              key={ch.key}
              type="button"
              onClick={() => {
                setChannelFilter(ch.key);
                setVisibleLimit(PAGE_SIZE);
              }}
              className={cn(
                "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums",
                channelFilter === ch.key
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E7E2DD] bg-white text-[#57534E] hover:border-stone-300 hover:text-[#18181B]"
              )}
            >
              {ch.label} ({channelCounts[ch.key]})
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Status Filters (sm+, Preserved) */}
      <div className="hidden sm:flex flex-wrap gap-1.5">
        {(
          [
            { key: "ALL", label: "All orders" },
            { key: "NEW", label: "New orders" },
            { key: "IN_PROGRESS", label: "In progress" },
            { key: "SERVED", label: "Served" },
            { key: "COMPLETED", label: "Completed" },
          ] as const
        ).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => {
              setStatusFilter(f.key);
              setVisibleLimit(PAGE_SIZE);
            }}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums",
              statusFilter === f.key
                ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                : "border-[#E7E2DD] bg-white text-[#57534E] hover:border-stone-300 hover:text-[#18181B]"
            )}
          >
            {f.label} ({statusCounts[f.key]})
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
        {filteredOrders.length === 0 ? (
          <div className="py-16 text-center px-4">
            <ShoppingBag className="mx-auto h-8 w-8 text-stone-300" />
            <p className="mt-3 text-sm font-semibold text-[#18181B]">No active orders here</p>
            <p className="mt-1 text-xs text-[#78716C]">
              New dine-in, takeaway, and delivery orders appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E7E2DD]">
            {visibleOrders.map((order) => {
              const nextAction = getNextOrderAction(order);
              const roundInfo = roundIndexMap.get(order.id);
              const isFinalized = ["COMPLETED", "CANCELLED"].includes(order.status);
              const isPending = order.status === "PENDING";

              return (
                <li
                  key={order.id}
                  className={cn(
                    "p-4 transition-colors",
                    isPending ? "bg-[#FDF0E9]/40" : "bg-white"
                  )}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    {/* Left: Metadata & Items */}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#18181B]">
                          #{order.orderNumber}
                        </span>

                        <span className="max-w-full break-words rounded-md border border-[#E7E2DD] bg-[#FAF8F5] px-2 py-0.5 text-xs font-semibold text-[#18181B]">
                          {order.orderType === "DINE_IN" && order.table
                            ? `Table ${order.table.tableNumber}${
                                order.table.label ? ` · ${order.table.label}` : ""
                              }`
                            : formatChannelLabel(order.orderType)}
                        </span>

                        {roundInfo && roundInfo.total > 1 && (
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-[#57534E]">
                            {roundInfo.index === 1
                              ? "Initial order"
                              : `Add-on round ${roundInfo.index}`}
                          </span>
                        )}

                        <StatusBadge status={order.status} prefix="Order" />
                        <StatusBadge
                          status={getPaymentBadgeStatus(order.paymentStatus)}
                          prefix="Payment"
                        />
                        <OrderTimerBadge
                          createdAt={order.createdAt}
                          isFinished={isFinalized}
                          timeZone={timeZone}
                        />
                        <span className="text-xs text-[#78716C] tabular-nums">
                          {formatTimeInZone(order.createdAt, timeZone)}
                        </span>
                      </div>

                      {/* Item Summary */}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#18181B]">
                        {order.items.map((item) => {
                          const addons = parseAddonSnapshots(item.addonsSnapshot);
                          return (
                            <span key={item.id} className="inline-flex items-baseline gap-1">
                              <strong className="text-[#C94A1E] tabular-nums">
                                {item.quantity}×
                              </strong>
                              <span>
                                {item.name}
                                {item.variantLabel ? ` (${item.variantLabel})` : ""}
                                {addons.length > 0
                                  ? ` + ${addons.map((a) => a.label).join(", ")}`
                                  : ""}
                              </span>
                            </span>
                          );
                        })}
                      </div>

                      {/* Guest / Delivery details when present */}
                      {(order.customerName ||
                        order.customerPhone ||
                        order.deliveryAddress ||
                        order.notes) && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E]">
                          {order.customerName && <span>Guest: {order.customerName}</span>}
                          {order.customerPhone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {order.customerPhone}
                            </span>
                          )}
                          {order.deliveryAddress && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#18181B]">
                              <MapPin className="h-3 w-3 text-[#E15A2B]" />
                              {order.deliveryAddress}
                              {order.deliveryLandmark ? ` (${order.deliveryLandmark})` : ""}
                            </span>
                          )}
                          {order.notes && !order.notes.includes("Manual order by staff") && (
                            <span className="text-amber-800">Note: {order.notes}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Amount + Action Hierarchy */}
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center lg:flex-col lg:items-end shrink-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs text-[#78716C]">
                          {formatPaymentMethodLabel(order.paymentMethod)}
                        </span>
                        <span className="text-base font-bold text-[#18181B] tabular-nums">
                          {formatCurrency(order.totalAmount, currency)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {nextAction && (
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
                          className="h-10 min-h-[44px] sm:min-h-[40px] bg-white px-2.5 text-xs"
                          title="Print Kitchen Order Ticket"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          KOT
                        </Button>

                        {order.table && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenTable(order.table!.id)}
                            className="h-10 min-h-[44px] sm:min-h-[40px] bg-white text-xs"
                          >
                            Open table
                          </Button>
                        )}

                        {!isFinalized &&
                          (cancelConfirmId === order.id ? (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={updatingId === order.id}
                                onClick={async () => {
                                  await onUpdateOrderStatus(order.id, "CANCELLED");
                                  setCancelConfirmId(null);
                                }}
                                className="h-9 px-2.5 text-xs"
                              >
                                Confirm
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setCancelConfirmId(null)}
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
                              onClick={() => setCancelConfirmId(order.id)}
                              className="h-9 text-xs text-[#78716C] hover:bg-red-50 hover:text-[#DC2626]"
                            >
                              {isPending ? "Decline" : "Cancel"}
                            </Button>
                          ))}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <InfiniteScrollSentinel
        mobileOnly={false}
        hasMore={filteredOrders.length > visibleLimit}
        onLoadMore={() => setVisibleLimit((n) => n + PAGE_SIZE)}
        loadedCount={visibleOrders.length}
        totalCount={filteredOrders.length}
        itemLabel="orders"
      />
    </div>
  );
}
