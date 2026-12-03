"use client";

import * as React from "react";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Phone,
  User,
  ChevronDown,
  Volume2,
  VolumeX,
  Table2,
  Receipt,
  Share2,
  Loader2,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OrdersBoardSkeleton } from "@/components/ui/states";
import { chimeEngine } from "@/lib/audio-chime";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";
import { parseAddonSnapshots, type OrderItemAddonSnapshot } from "@/lib/menu-variants";
import { useActiveRestaurant } from "@/components/layout/restaurant-context";
import {
  buildWhatsAppReceiptUrl,
  openThermalPrintWindow,
  type PrintableReceiptData,
  type ThermalPaperWidth,
} from "@/lib/print-receipt";

interface OrderItem {
  id: string;
  name: string;
  variantLabel?: string | null;
  addonsSnapshot?: OrderItemAddonSnapshot[] | unknown;
  price: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
}

interface Order {
  id: string;
  orderNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  deliveryLandmark: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  estimatedPrepTime: number | null;
  status: "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "SERVED" | "COMPLETED" | "CANCELLED";
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  paymentMethod: "CASH_AT_COUNTER" | "UPI_ONLINE" | "CARD";
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  table: { id: string; tableNumber: string; label: string | null } | null;
  sessionId: string | null;
  sessionToken: string | null;
  session: {
    id: string;
    sessionToken: string;
    status: string;
    table: { tableNumber: string };
  } | null;
  items: OrderItem[];
}

// Helper to calculate elapsed time in minutes
function getElapsedMinutes(createdAt: string): number {
  const diff = Date.now() - new Date(createdAt).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60)));
}

// Elapsed timer badge component
function OrderTimerBadge({ createdAt, isFinished }: { createdAt: string; isFinished: boolean }) {
  const [elapsed, setElapsed] = React.useState(() => getElapsedMinutes(createdAt));

  React.useEffect(() => {
    if (isFinished) return;
    const interval = setInterval(() => {
      setElapsed(getElapsedMinutes(createdAt));
    }, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, [createdAt, isFinished]);

  if (isFinished) {
    return (
      <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
        <Clock className="h-3 w-3" />
        {new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </span>
    );
  }

  // Active timers with clean typographic color coding (no emoji slop)
  if (elapsed >= 25) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 border border-red-300 tabular-nums">
        <Clock className="h-3 w-3 text-red-600" />
        {elapsed}m · Delayed
      </span>
    );
  }
  if (elapsed >= 15) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-300 tabular-nums">
        <Clock className="h-3 w-3 text-amber-600" />
        {elapsed}m ago
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-300 tabular-nums">
      <Clock className="h-3 w-3 text-emerald-600" />
      {elapsed}m ago
    </span>
  );
}

export default function DashboardOrdersPage() {
  const activeRestaurant = useActiveRestaurant();
  const initialOrders = getCachedData<{ orders: Order[] }>("/api/orders")?.orders ?? [];
  const [orders, setOrders] = React.useState<Order[]>(initialOrders);
  const [loading, setLoading] = React.useState(() => !getCachedData("/api/orders"));
  const [refreshing, setRefreshing] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("ACTIVE");
  const [channelFilter, setChannelFilter] = React.useState<"ALL" | "DINE_IN" | "ROOM_DELIVERY" | "TAKEAWAY">("ALL");
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [paperWidth, setPaperWidth] = React.useState<ThermalPaperWidth>("80mm");
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [closingSessionId, setClosingSessionId] = React.useState<string | null>(null);
  const [expandedSessions, setExpandedSessions] = React.useState<Record<string, boolean>>({});
  const [settleTarget, setSettleTarget] = React.useState<{
    sessionId: string;
    tableLabel: string;
    orderCount: number;
    totalAmount: number;
    balanceDue: number;
  } | null>(null);

  async function confirmSettleAndCloseSession() {
    if (!settleTarget) return;
    const { sessionId, tableLabel, totalAmount } = settleTarget;
    setClosingSessionId(sessionId);
    try {
      const res = await fetch(`/api/table-sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "close", markUnpaidAsPaid: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not close table session");
      }
      // Optimistically mark session closed & orders completed/paid so the button disables immediately
      setOrders((prev) =>
        prev.map((o) =>
          o.sessionId === sessionId
            ? {
                ...o,
                status: o.status === "CANCELLED" ? "CANCELLED" : "COMPLETED",
                paymentStatus: o.status === "CANCELLED" ? o.paymentStatus : "PAID",
                session: o.session ? { ...o.session, status: "CLOSED" } : o.session,
              }
            : o
        )
      );
      setExpandedSessions((prev) => ({ ...prev, [sessionId]: false }));
      setSettleTarget(null);
      toast.success(`Table ${tableLabel} settled & closed`, {
        description: `Total ₹${totalAmount.toFixed(0)} marked paid. Next guest on Table ${tableLabel} will start a fresh bill.`,
        duration: 5000,
      });
      await fetchOrders(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not close table session");
    } finally {
      setClosingSessionId(null);
    }
  }

  function buildOrderReceipt(order: Order, kind: "KOT" | "BILL"): PrintableReceiptData {
    return {
      restaurantName: activeRestaurant?.name || "Tablory Restaurant",
      currency: activeRestaurant?.currency || "INR",
      title: kind === "KOT" ? "KITCHEN ORDER TICKET" : "CUSTOMER BILL",
      orderNumber: order.orderNumber,
      tableNumber: order.table?.tableNumber || order.session?.table?.tableNumber || null,
      orderType: order.orderType,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      createdAt: order.createdAt,
      items: order.items.map((it) => ({
        name: it.name,
        variantLabel: it.variantLabel ?? null,
        addonsSnapshot: parseAddonSnapshots(it.addonsSnapshot),
        quantity: it.quantity,
        price: Number(it.price),
        subtotal: Number(it.subtotal),
        notes: it.notes,
      })),
      subtotal: Number(order.subtotal),
      deliveryFee: Number(order.deliveryFee || 0),
      totalAmount: Number(order.totalAmount),
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      notes: order.notes,
    };
  }

  function handlePrintOrder(order: Order, kind: "KOT" | "BILL") {
    const ok = openThermalPrintWindow(buildOrderReceipt(order, kind), kind, paperWidth);
    if (!ok) {
      toast.error("Please allow pop-ups in your browser to print receipts.");
    }
  }

  function handleWhatsAppOrder(order: Order) {
    const url = buildWhatsAppReceiptUrl(buildOrderReceipt(order, "BILL"));
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handlePrintSessionBill(sessionOrders: Order[], tableLabel: string) {
    const activeOrders = sessionOrders.filter((o) => o.status !== "CANCELLED");
    if (activeOrders.length === 0) return;
    const allItems = activeOrders.flatMap((o) =>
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
    const total = activeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const allPaid = activeOrders.every((o) => o.paymentStatus === "PAID");
    const firstGuest = activeOrders.find((o) => o.customerPhone || o.customerName);
    const data: PrintableReceiptData = {
      restaurantName: activeRestaurant?.name || "Tablory Restaurant",
      currency: activeRestaurant?.currency || "INR",
      title: "TABLE RUNNING BILL",
      orderNumber: activeOrders.map((o) => o.orderNumber).join(", "),
      tableNumber: tableLabel,
      orderType: "DINE_IN",
      customerName: firstGuest?.customerName ?? null,
      customerPhone: firstGuest?.customerPhone ?? null,
      createdAt: activeOrders[0].createdAt,
      items: allItems,
      subtotal: total,
      totalAmount: total,
      paymentStatus: allPaid ? "PAID" : "PENDING",
    };
    const ok = openThermalPrintWindow(data, "BILL", paperWidth);
    if (!ok) {
      toast.error("Please allow pop-ups in your browser to print bills.");
    }
  }

  function handleWhatsAppSessionBill(sessionOrders: Order[], tableLabel: string) {
    const activeOrders = sessionOrders.filter((o) => o.status !== "CANCELLED");
    if (activeOrders.length === 0) return;
    const allItems = activeOrders.flatMap((o) =>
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
    const total = activeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const allPaid = activeOrders.every((o) => o.paymentStatus === "PAID");
    const firstGuest = activeOrders.find((o) => o.customerPhone || o.customerName);
    const url = buildWhatsAppReceiptUrl({
      restaurantName: activeRestaurant?.name || "Tablory Restaurant",
      currency: activeRestaurant?.currency || "INR",
      title: "TABLE RUNNING BILL",
      orderNumber: activeOrders.map((o) => o.orderNumber).join(", "),
      tableNumber: tableLabel,
      customerName: firstGuest?.customerName ?? null,
      customerPhone: firstGuest?.customerPhone ?? null,
      createdAt: activeOrders[0].createdAt,
      items: allItems,
      subtotal: total,
      totalAmount: total,
      paymentStatus: allPaid ? "PAID" : "PENDING",
    });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  React.useEffect(() => {
    setSoundEnabled(chimeEngine.isEnabled());
  }, []);

  const fetchOrders = React.useCallback(async (showIndicator = false) => {
    if (showIndicator) setRefreshing(true);
    try {
      const data = await fetchCachedJson<{ orders: Order[] }>("/api/orders", { force: true });
      const list: Order[] = data.orders || [];
      setOrders(list);
      // Audio chimes and toast alerts are handled centrally by NotificationProvider
      // to prevent duplicate notifications across desktop, mobile, and orders views.
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    fetchOrders();

    let interval: NodeJS.Timeout | null = null;
    const startPolling = () => {
      if (interval) clearInterval(interval);
      interval = setInterval(() => {
        if (typeof document !== "undefined" && document.visibilityState === "visible") {
          fetchOrders(false);
        }
      }, 12000); // 12s polling when page is visible
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOrders(false);
        startPolling();
      } else if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };

    startPolling();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchOrders]);

  async function updateOrderStatus(orderId: string, newStatus: Order["status"]) {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Update failed");
      }
      toast.success(`Order status changed to ${newStatus}`);
      await fetchOrders(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update order");
    } finally {
      setUpdatingId(null);
    }
  }

  async function togglePayment(orderId: string, currentStatus: Order["paymentStatus"]) {
    setUpdatingId(orderId);
    const newStatus = currentStatus === "PAID" ? "PENDING" : "PAID";
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: newStatus }),
      });
      if (!res.ok) throw new Error("Payment update failed");
      toast.success(`Payment marked as ${newStatus}`);
      await fetchOrders(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update payment");
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders = React.useMemo(() => {
    return orders.filter((o) => {
      if (channelFilter !== "ALL" && o.orderType !== channelFilter) return false;
      if (statusFilter === "ALL") return true;
      if (statusFilter === "ACTIVE") {
        return ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "SERVED"].includes(
          o.status
        );
      }
      if (statusFilter === "KITCHEN") {
        return ["CONFIRMED", "PREPARING"].includes(o.status);
      }
      return o.status === statusFilter;
    });
  }, [orders, statusFilter, channelFilter]);

  // Group dine-in orders by table session for kitchen accordion display
  const groupedSessions = React.useMemo(() => {
    const sessionsMap = new Map<
      string,
      {
        session: {
          id: string;
          sessionToken: string;
          status: string;
          table: { tableNumber: string };
        } | null;
        orders: Order[];
      }
    >();
    const standaloneOrders: Order[] = [];

    for (const order of filteredOrders) {
      if (order.orderType === "DINE_IN" && order.sessionId) {
        const key = order.sessionId;
        if (!sessionsMap.has(key)) {
          sessionsMap.set(key, {
            session: order.session,
            orders: [],
          });
        }
        sessionsMap.get(key)!.orders.push(order);
      } else {
        standaloneOrders.push(order);
      }
    }

    return { sessionsMap, standaloneOrders };
  }, [filteredOrders]);

  const metrics = React.useMemo(() => {
    const active = orders.filter((o) =>
      ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "SERVED"].includes(o.status)
    ).length;
    const pending = orders.filter((o) => o.status === "PENDING").length;
    const kitchen = orders.filter((o) => ["CONFIRMED", "PREPARING"].includes(o.status)).length;
    const served = orders.filter((o) => o.status === "SERVED").length;
    const completed = orders.filter((o) => o.status === "COMPLETED").length;
    const totalRev = orders
      .filter((o) => o.status !== "CANCELLED" && o.paymentStatus === "PAID")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const dineInCount = orders.filter((o) => o.orderType === "DINE_IN").length;
    const deliveryCount = orders.filter((o) => o.orderType === "ROOM_DELIVERY").length;
    const takeawayCount = orders.filter((o) => o.orderType === "TAKEAWAY").length;
    return {
      active,
      pending,
      kitchen,
      served,
      completed,
      totalRev,
      dineInCount,
      deliveryCount,
      takeawayCount,
    };
  }, [orders]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("tablory:orders-updated", {
        detail: { activeCount: metrics.active },
      })
    );
  }, [metrics.active]);

  if (loading) {
    return <OrdersBoardSkeleton />;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Bar: Desktop Title + Controls / Mobile Compact Action Strip */}
      <div className="flex items-center justify-between gap-2">
        <div className="hidden lg:block">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-[#E15A2B]" />
            Live Table Orders
          </h1>
          <p className="text-sm text-stone-500">
            Real-time incoming customer orders from table QR codes &amp; delivery.
          </p>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live KDS
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const next = !soundEnabled;
              chimeEngine.setEnabled(next);
              setSoundEnabled(next);
              toast.info(next ? "Audio alerts enabled" : "Audio alerts muted", {
                id: "audio-toggle",
              });
            }}
            className="gap-1.5 h-9 rounded-xl bg-white active:scale-95"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-semibold">Chime On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-stone-400" />
                <span className="text-xs font-semibold">Muted</span>
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            className="gap-1.5 h-9 rounded-xl bg-white active:scale-95"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-[#E15A2B]" : ""}`} />
            <span className="text-xs font-semibold">Sync</span>
          </Button>
        </div>
      </div>

      {/* Single Unified Petpooja Metric Strip (Zero 4-Card Clutter) */}
      <div className="-mx-4 bg-white border-y border-stone-200/80 grid grid-cols-4 divide-x divide-stone-100 sm:mx-0 sm:rounded-2xl sm:border sm:shadow-2xs overflow-hidden">
        <div className={`px-2.5 py-3 sm:p-4 text-center sm:text-left ${metrics.pending > 0 ? "bg-amber-50/70" : ""}`}>
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700 block truncate">
            Pending
          </span>
          <p className="mt-0.5 text-lg sm:text-2xl font-black text-amber-950 tabular-nums">
            {metrics.pending}
          </p>
        </div>
        <div className="px-2.5 py-3 sm:p-4 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-orange-700 block truncate">
            Kitchen
          </span>
          <p className="mt-0.5 text-lg sm:text-2xl font-black text-orange-950 tabular-nums">
            {metrics.kitchen}
          </p>
        </div>
        <div className="px-2.5 py-3 sm:p-4 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 block truncate">
            Done
          </span>
          <p className="mt-0.5 text-lg sm:text-2xl font-black text-emerald-950 tabular-nums">
            {metrics.completed}
          </p>
        </div>
        <div className="px-2.5 py-3 sm:p-4 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-stone-500 block truncate">
            Paid
          </span>
          <p className="mt-0.5 text-base sm:text-2xl font-black text-stone-950 tabular-nums truncate">
            {formatCurrency(metrics.totalRev, "INR")}
          </p>
        </div>
      </div>

      {/* Sticky Fixed Horizontal Status + Channel Filter Bar with Exact Live Counts */}
      <div className="sticky top-[var(--dashboard-mobile-header-height)] lg:static z-20 -mx-4 px-4 py-2.5 bg-[#FAF8F5]/95 backdrop-blur-md border-y border-stone-200/80 lg:mx-0 lg:px-0 lg:py-0 lg:pb-3 lg:bg-transparent lg:border-t-0 lg:border-b space-y-2">
        <div className="overflow-x-auto scrollbar-none">
          <div className="inline-flex min-w-max gap-2">
            {[
              { key: "ACTIVE", label: `Live (${metrics.active})` },
              { key: "PENDING", label: `Pending (${metrics.pending})` },
              { key: "KITCHEN", label: `Kitchen (${metrics.kitchen})` },
              { key: "SERVED", label: `Served (${metrics.served})` },
              { key: "COMPLETED", label: `Done (${metrics.completed})` },
              { key: "ALL", label: `All (${orders.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer border ${
                  statusFilter === tab.key
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap gap-1.5">
            {(
              [
                { key: "ALL", label: "All Channels" },
                { key: "DINE_IN", label: `Dine-In (${metrics.dineInCount})` },
                { key: "ROOM_DELIVERY", label: `Delivery (${metrics.deliveryCount})` },
                { key: "TAKEAWAY", label: `Takeaway (${metrics.takeawayCount})` },
              ] as const
            ).map((ch) => (
              <button
                key={ch.key}
                type="button"
                onClick={() => setChannelFilter(ch.key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer border ${
                  channelFilter === ch.key
                    ? "border-[#E15A2B] bg-[#E15A2B]/10 text-[#C94A1E]"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] text-stone-500">
            <span className="font-semibold">Receipt width:</span>
            <div className="inline-flex items-center rounded-md border border-stone-200 bg-white p-0.5 text-[10px]">
              {(["58mm", "80mm"] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setPaperWidth(w)}
                  className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                    paperWidth === w
                      ? "bg-stone-900 text-white"
                      : "text-stone-600"
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-16 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-sm font-semibold text-slate-800">No orders in this view</h3>
          <p className="mt-1 text-xs text-slate-500">
            When guests at tables place an order via QR, it will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Dine-in Table Sessions as Collapsible Accordions */}
          {[...groupedSessions.sessionsMap.entries()].map(([sessionId, { session, orders: sessionOrders }]) => {
            const activeSessionOrders = sessionOrders.filter((o) => o.status !== "CANCELLED");
            const sessionTotal = activeSessionOrders.reduce(
              (sum, o) => sum + Number(o.totalAmount || 0),
              0
            );
            const sessionPaid = activeSessionOrders
              .filter((o) => o.paymentStatus === "PAID")
              .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
            const sessionBalance = Math.max(0, sessionTotal - sessionPaid);
            const sessionPending = sessionOrders.filter((o) => o.status === "PENDING").length;
            const sessionKitchen = sessionOrders.filter((o) =>
              ["CONFIRMED", "PREPARING"].includes(o.status)
            ).length;

            const combinedItemMap = new Map<string, { label: string; qty: number }>();
            for (const ord of activeSessionOrders) {
              for (const it of ord.items) {
                const label = it.variantLabel
                  ? `${it.name} (${it.variantLabel})`
                  : it.name;
                const existing = combinedItemMap.get(label);
                if (existing) {
                  existing.qty += it.quantity;
                } else {
                  combinedItemMap.set(label, { label, qty: it.quantity });
                }
              }
            }
            const combinedItems = Array.from(combinedItemMap.values());
            const tableLabel = session?.table?.tableNumber || "—";
            const isSessionActive = session?.status === "ACTIVE";
            const isOpen =
              expandedSessions[sessionId] !== undefined
                ? expandedSessions[sessionId]
                : isSessionActive || sessionPending > 0 || sessionKitchen > 0;

            return (
              <div
                key={sessionId}
                className="rounded-2xl border border-stone-200 bg-white shadow-2xs overflow-hidden"
              >
                {/* Accordion Header */}
                <div className="bg-stone-50/80 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSessions((prev) => ({
                        ...prev,
                        [sessionId]: !isOpen,
                      }))
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
                      <Table2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-stone-950">
                          Table {tableLabel}
                        </span>
                        <span className="rounded-full bg-stone-200/80 px-2 py-0.5 text-[11px] font-bold text-stone-800 tabular-nums">
                          {activeSessionOrders.length}{" "}
                          {activeSessionOrders.length === 1 ? "Order" : "Orders"}
                        </span>
                        {!isSessionActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            Settled &amp; Closed
                          </span>
                        ) : sessionPending > 0 ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                            {sessionPending} New
                            {sessionKitchen > 0 ? ` · ${sessionKitchen} Cooking` : ""}
                          </span>
                        ) : sessionKitchen > 0 ? (
                          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800">
                            {sessionKitchen} Cooking
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            All Served
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-stone-600 tabular-nums">
                        Bill <strong className="text-stone-950">₹{sessionTotal.toFixed(0)}</strong>
                        {" · "}Paid{" "}
                        <span className="font-semibold text-emerald-700">
                          ₹{sessionPaid.toFixed(0)}
                        </span>
                        {sessionBalance > 0 && (
                          <>
                            {" · "}Due{" "}
                            <span className="font-bold text-[#C94A1E]">
                              ₹{sessionBalance.toFixed(0)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-stone-500 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* Quick Table-Level Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 px-2.5 text-[11px] bg-white"
                      onClick={() =>
                        handlePrintSessionBill(sessionOrders, tableLabel)
                      }
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      Bill ({paperWidth})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 px-2.5 text-[11px] bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                      onClick={() =>
                        handleWhatsAppSessionBill(sessionOrders, tableLabel)
                      }
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      WhatsApp
                    </Button>
                    {isSessionActive ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={closingSessionId === sessionId}
                        className="h-8 px-3 text-[11px] bg-stone-900 hover:bg-stone-800 text-white"
                        onClick={() =>
                          setSettleTarget({
                            sessionId,
                            tableLabel,
                            orderCount: activeSessionOrders.length,
                            totalAmount: sessionTotal,
                            balanceDue: sessionBalance,
                          })
                        }
                      >
                        Settle &amp; Close
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled
                        className="h-8 px-3 text-[11px] border-emerald-200 bg-emerald-50 text-emerald-800 opacity-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Closed
                      </Button>
                    )}
                  </div>
                </div>

                {/* Accordion Body: Combined Summary + Individual Round KOT Cards */}
                {isOpen && (
                  <div className="border-t border-stone-200 p-4 space-y-4">
                    {combinedItems.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-3 py-2 text-xs text-stone-700">
                        <span className="font-bold text-stone-900 mr-1">
                          Table {tableLabel} Combined Items:
                        </span>
                        {combinedItems.map((ci) => (
                          <span
                            key={ci.label}
                            className="rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-800"
                          >
                            {ci.qty}× {ci.label}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      {sessionOrders.map((order, idx) => (
                        <div
                          key={order.id}
                          className="rounded-xl border border-stone-200/90 bg-white p-3.5"
                        >
                          <div className="mb-2 flex items-center justify-between border-b border-stone-100 pb-2">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600">
                              Order {sessionOrders.length - idx} · #{order.orderNumber}
                            </span>
                            <span className="text-[11px] font-semibold text-stone-500">
                              {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <OrderCard
                            order={order}
                            isInSession={true}
                            paperWidth={paperWidth}
                            onPrintOrder={handlePrintOrder}
                            onWhatsAppOrder={handleWhatsAppOrder}
                            onTogglePayment={togglePayment}
                            onUpdateStatus={updateOrderStatus}
                            updatingId={updatingId}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Standalone orders (Online Delivery & Takeaway — completely separate from table sessions) */}
          {groupedSessions.standaloneOrders.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-stone-900 mb-3">
                Online Delivery &amp; Takeaway Orders
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {groupedSessions.standaloneOrders.map((order) => (
                  <div key={order.id} className="p-4">
                    <OrderCard
                      order={order}
                      isInSession={false}
                      paperWidth={paperWidth}
                      onPrintOrder={handlePrintOrder}
                      onWhatsAppOrder={handleWhatsAppOrder}
                      onTogglePayment={togglePayment}
                      onUpdateStatus={updateOrderStatus}
                      updatingId={updatingId}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clean In-App Confirmation Modal for Settle & Close Table (Zero browser window.confirm) */}
      <Dialog
        open={Boolean(settleTarget)}
        onOpenChange={(open) => {
          if (!open && !closingSessionId) setSettleTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Settle &amp; Close Table {settleTarget?.tableLabel}
            </DialogTitle>
            <DialogDescription>
              All unpaid rounds on this table will be marked Paid and the session will close so the
              next guest starts a fresh bill.
            </DialogDescription>
          </DialogHeader>
          {settleTarget && (
            <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 text-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-stone-600">Orders on Table</span>
                <span className="font-bold text-stone-950">{settleTarget.orderCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-600">Combined Table Total</span>
                <span className="font-bold text-stone-950">
                  ₹{settleTarget.totalAmount.toFixed(0)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-stone-200 pt-1.5">
                <span className="text-stone-600">Unpaid Balance to Mark Paid</span>
                <span className="font-extrabold text-[#C94A1E]">
                  ₹{settleTarget.balanceDue.toFixed(0)}
                </span>
              </div>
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
              disabled={Boolean(closingSessionId)}
              onClick={() => void confirmSettleAndCloseSession()}
            >
              {closingSessionId ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {closingSessionId ? "Closing Table..." : "Confirm Settle & Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderCard({
  order,
  isInSession,
  paperWidth,
  onPrintOrder,
  onWhatsAppOrder,
  onTogglePayment,
  onUpdateStatus,
  updatingId,
}: {
  order: Order;
  isInSession?: boolean;
  paperWidth: ThermalPaperWidth;
  onPrintOrder: (order: Order, kind: "KOT" | "BILL") => void;
  onWhatsAppOrder: (order: Order) => void;
  onTogglePayment: (id: string, currentStatus: Order["paymentStatus"]) => void;
  onUpdateStatus: (id: string, newStatus: Order["status"]) => void;
  updatingId: string | null;
}) {
  const isPending = order.status === "PENDING";
  const isConfirmed = order.status === "CONFIRMED";
  const isPreparing = order.status === "PREPARING";
  const isServed = order.status === "SERVED";
  const isCompleted = order.status === "COMPLETED";
  const isCancelled = order.status === "CANCELLED";

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md ${
        isPending
          ? "border-amber-300 ring-2 ring-amber-100"
          : isPreparing
          ? "border-blue-200"
          : isCompleted
          ? "border-slate-200 opacity-80"
          : "border-slate-200"
      }`}
    >
      <div>
        {/* Top Bar: Order Number, Table & Time */}
        <div className="flex items-center justify-between border-b border-stone-100 pb-2 mb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-extrabold text-stone-900 text-sm">{order.orderNumber}</span>
            {order.orderType === "ROOM_DELIVERY" ? (
              <span className="rounded-md bg-purple-100 px-2 py-0.5 text-xs font-bold text-purple-800 flex items-center gap-1">
                🏠 Delivery
              </span>
            ) : order.orderType === "TAKEAWAY" ? (
              <span className="rounded-md bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800 flex items-center gap-1">
                📦 Takeaway
              </span>
            ) : order.table ? (
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                Table {order.table.tableNumber}
              </span>
            ) : (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                Counter
              </span>
            )}
          </div>

          <OrderTimerBadge
            createdAt={order.createdAt}
            isFinished={
              order.status === "COMPLETED" || order.status === "CANCELLED"
            }
          />
        </div>

        {/* Delivery Location Banner */}
        {order.orderType === "ROOM_DELIVERY" && order.deliveryAddress && (
          <div className="mt-2 rounded-lg border border-purple-200 bg-purple-50/70 p-2 text-xs text-purple-950">
            <div className="font-semibold flex items-center gap-1">
              📍 <span>Delivery Location:</span>
            </div>
            <p className="mt-0.5 text-stone-800 font-medium">
              {order.deliveryAddress}
            </p>
            {order.deliveryLandmark && (
              <p className="mt-0.5 text-[11px] text-purple-800 italic">
                {order.deliveryLandmark}
              </p>
            )}
            {order.deliveryNotes && (
              <p className="mt-0.5 text-[11px] text-purple-800 italic">
                Note: {order.deliveryNotes}
              </p>
            )}
          </div>
        )}

        {/* Customer Info if present */}
        {(order.customerName || order.customerPhone) && (
          <div className="mt-2 flex items-center gap-2 text-xs text-stone-600">
            {order.customerName && (
              <span className="flex items-center gap-1 font-medium">
                <User className="h-3 w-3 text-stone-400" />
                {order.customerName}
              </span>
            )}
            {order.customerPhone && (
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3 text-stone-400" />
                {order.customerPhone}
              </span>
            )}
          </div>
        )}

        {/* Items List */}
        <div className="mt-2 space-y-1 divide-y divide-stone-50">
          {order.items.map((item) => {
            const addons = parseAddonSnapshots(item.addonsSnapshot);
            return (
              <div key={item.id} className="flex items-start justify-between pt-1 text-xs">
                <div className="min-w-0 pr-2">
                  <span className="font-semibold text-stone-900">
                    {item.quantity}x
                  </span>{" "}
                  <span className="text-stone-800 font-medium">{item.name}</span>
                  {item.variantLabel && (
                    <span className="ml-1 inline-block rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                      {item.variantLabel}
                    </span>
                  )}
                  {addons.length > 0 && (
                    <p className="text-[11px] text-stone-500">
                      + {addons.map((a) => a.label).join(", ")}
                    </p>
                  )}
                  {item.notes && (
                    <p className="text-[11px] italic text-amber-700">
                      Note: {item.notes}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium text-stone-700">
                  {formatCurrency(item.subtotal, "INR")}
                </span>
              </div>
            );
          })}
        </div>

        {/* Special Order Instructions */}
        {order.notes && (
          <div className="mt-2 rounded-lg bg-amber-50/70 p-2 text-xs text-amber-900 border border-amber-200/50">
            <strong>Instructions:</strong> {order.notes}
          </div>
        )}
      </div>

      {/* Footer: Price, Payment and Status Actions */}
      <div className="mt-3 border-t border-stone-100 pt-2">
        <div className="flex items-center justify-between mb-2">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
              Total
            </span>
            <p className="text-sm font-extrabold text-stone-900">
              {formatCurrency(order.totalAmount, "INR")}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {order.customerPhone && (
              <button
                type="button"
                onClick={() => onWhatsAppOrder(order)}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                title="Send digital bill on WhatsApp"
              >
                WhatsApp
              </button>
            )}
            <button
              type="button"
              onClick={() => onTogglePayment(order.id, order.paymentStatus)}
              className={`rounded-full px-2 py-0.5 text-xs font-semibold cursor-pointer transition ${
                order.paymentStatus === "PAID"
                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                  : "bg-amber-100 text-amber-800 hover:bg-amber-200"
              }`}
              title="Click to toggle payment status"
            >
              {order.paymentStatus === "PAID" ? "✓ Paid" : "⚠ Unpaid"} (
              {order.paymentMethod === "UPI_ONLINE" ? "UPI" : "Cash"})
            </button>
          </div>
        </div>

        {/* Status Actions */}
        <div className="flex flex-wrap gap-1">
          {isPending && (
            <>
              <Button
                size="sm"
                onClick={() => onUpdateStatus(order.id, "CONFIRMED")}
                disabled={updatingId === order.id}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7"
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateStatus(order.id, "CANCELLED")}
                disabled={updatingId === order.id}
                className="text-red-600 hover:bg-red-50 text-xs h-7"
              >
                Decline
              </Button>
            </>
          )}

          {isConfirmed && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, "PREPARING")}
              disabled={updatingId === order.id}
              className="w-full bg-[#E15A2B] hover:bg-[#C2410C] text-white text-xs h-7"
            >
              Start Preparing
            </Button>
          )}

          {isPreparing && (
            order.orderType === "ROOM_DELIVERY" ? (
              <Button
                size="sm"
                onClick={() => onUpdateStatus(order.id, "OUT_FOR_DELIVERY")}
                disabled={updatingId === order.id}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs h-7"
              >
                Out for Delivery 🛵
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => onUpdateStatus(order.id, "SERVED")}
                disabled={updatingId === order.id}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs h-7"
              >
                Mark as Served
              </Button>
            )
          )}

          {order.status === "OUT_FOR_DELIVERY" && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, "COMPLETED")}
              disabled={updatingId === order.id}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7"
            >
              Delivered & Complete ✓
            </Button>
          )}

          {isServed && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, "COMPLETED")}
              disabled={updatingId === order.id}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs h-7"
            >
              Complete Order
            </Button>
          )}

          {isCompleted && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 w-full justify-center py-1">
              <CheckCircle2 className="h-3 w-3" /> Order Completed
            </span>
          )}

          {isCancelled && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 w-full justify-center py-1">
              <AlertCircle className="h-3 w-3" /> Order Cancelled
            </span>
          )}
        </div>

        {/* Print KOT / Bill (58mm/80mm) & User-Initiated WhatsApp Receipt */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 flex-1 text-[11px]"
            onClick={() => onPrintOrder(order, "KOT")}
          >
            <Receipt className="h-3 w-3" />
            KOT ({paperWidth})
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 flex-1 text-[11px]"
            onClick={() => onPrintOrder(order, "BILL")}
          >
            <Receipt className="h-3 w-3" />
            Bill ({paperWidth})
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-[11px] text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            onClick={() => onWhatsAppOrder(order)}
            title="Share receipt on WhatsApp"
          >
            <Share2 className="h-3 w-3" />
            WA
          </Button>
        </div>
      </div>
    </div>
  );
}
