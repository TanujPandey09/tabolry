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
  CreditCard,
  IndianRupee,
  Utensils,
  ChevronRight,
  Filter,
  Volume2,
  VolumeX,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { formatCurrency, formatWhatsAppPhone } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OrdersBoardSkeleton } from "@/components/ui/states";
import { chimeEngine } from "@/lib/audio-chime";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

interface OrderItem {
  id: string;
  name: string;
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
  const initialOrders = getCachedData<{ orders: Order[] }>("/api/orders")?.orders ?? [];
  const [orders, setOrders] = React.useState<Order[]>(initialOrders);
  const [loading, setLoading] = React.useState(() => !getCachedData("/api/orders"));
  const [refreshing, setRefreshing] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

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
    if (statusFilter === "ALL") return orders;
    if (statusFilter === "ACTIVE") {
      return orders.filter((o) =>
        ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "SERVED"].includes(o.status)
      );
    }
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const metrics = React.useMemo(() => {
    const pending = orders.filter((o) => o.status === "PENDING").length;
    const kitchen = orders.filter((o) => ["CONFIRMED", "PREPARING"].includes(o.status)).length;
    const completed = orders.filter((o) => o.status === "COMPLETED").length;
    const totalRev = orders
      .filter((o) => o.status !== "CANCELLED" && o.paymentStatus === "PAID")
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return { pending, kitchen, completed, totalRev };
  }, [orders]);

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

      {/* Sticky Petpooja Fixed Horizontal Status Filter Bar */}
      <div className="sticky top-[57px] lg:static z-20 -mx-4 px-4 py-2.5 bg-[#FAF8F5]/95 backdrop-blur-md border-y border-stone-200/80 lg:mx-0 lg:px-0 lg:py-0 lg:pb-3 lg:bg-transparent lg:border-t-0 lg:border-b">
        <div className="overflow-x-auto scrollbar-none">
          <div className="inline-flex min-w-max gap-2">
            {[
              { key: "ACTIVE", label: "Active" },
              { key: "PENDING", label: `Pending (${metrics.pending})` },
              { key: "PREPARING", label: `Kitchen (${metrics.kitchen})` },
              { key: "SERVED", label: "Served" },
              { key: "COMPLETED", label: "Completed" },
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOrders.map((order) => {
            const isPending = order.status === "PENDING";
            const isConfirmed = order.status === "CONFIRMED";
            const isPreparing = order.status === "PREPARING";
            const isServed = order.status === "SERVED";
            const isCompleted = order.status === "COMPLETED";
            const isCancelled = order.status === "CANCELLED";

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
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
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-slate-900">{order.orderNumber}</span>
                      {order.orderType === "ROOM_DELIVERY" ? (
                        <span className="rounded-md bg-purple-100 px-2 py-0.5 text-xs font-bold text-purple-800 flex items-center gap-1">
                          🏠 Hostel/Room Delivery
                        </span>
                      ) : order.table ? (
                        <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                          Table {order.table.tableNumber}
                        </span>
                      ) : (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          Takeaway / Counter
                        </span>
                      )}
                    </div>

                    <OrderTimerBadge
                      createdAt={order.createdAt}
                      isFinished={order.status === "COMPLETED" || order.status === "CANCELLED"}
                    />
                  </div>

                  {/* Delivery Location Banner */}
                  {order.orderType === "ROOM_DELIVERY" && order.deliveryAddress && (
                    <div className="mt-2.5 rounded-lg border border-purple-200 bg-purple-50/70 p-2.5 text-xs text-purple-950">
                      <div className="font-semibold flex items-center gap-1">
                        📍 <span>Delivery Location:</span>
                      </div>
                      <p className="mt-0.5 text-slate-800 font-medium">{order.deliveryAddress}</p>
                      {order.deliveryNotes && (
                        <p className="mt-0.5 text-[11px] text-purple-800 italic">
                          Note: {order.deliveryNotes}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Customer Info if present */}
                  {(order.customerName || order.customerPhone) && (
                    <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-600">
                      {order.customerName && (
                        <span className="flex items-center gap-1 font-medium">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          {order.customerName}
                        </span>
                      )}
                      {order.customerPhone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {order.customerPhone}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Items List */}
                  <div className="mt-3 space-y-1.5 divide-y divide-slate-50">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between pt-1.5 text-xs">
                        <div className="min-w-0 pr-2">
                          <span className="font-semibold text-slate-900">{item.quantity}x</span>{" "}
                          <span className="text-slate-800 font-medium">{item.name}</span>
                          {item.notes && (
                            <p className="text-[11px] italic text-amber-700">Note: {item.notes}</p>
                          )}
                        </div>
                        <span className="shrink-0 font-medium text-slate-700">
                          {formatCurrency(item.subtotal, "INR")}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Special Order Instructions */}
                  {order.notes && (
                    <div className="mt-3 rounded-lg bg-amber-50/70 p-2 text-xs text-amber-900 border border-amber-200/50">
                      <strong>Instructions:</strong> {order.notes}
                    </div>
                  )}
                </div>

                {/* Footer: Price, Payment and Status Actions */}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                        Total
                      </span>
                      <p className="text-base font-extrabold text-slate-900">
                        {formatCurrency(order.totalAmount, "INR")}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`https://wa.me/${formatWhatsAppPhone(order.customerPhone)}?text=${encodeURIComponent(
                          `*Digital Bill - Order #${order.orderNumber}*\n${
                            order.table ? `Table ${order.table.tableNumber}\n` : ""
                          }\n${order.items
                            .map((i) => `- ${i.quantity}x ${i.name} — ₹${Number(i.subtotal).toFixed(0)}`)
                            .join("\n")}\n\n*Total: ₹${Number(order.totalAmount).toFixed(0)}*\nStatus: ${
                            order.paymentStatus === "PAID" ? "Paid" : "Payment Pending"
                          }`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                        title="Send digital bill on WhatsApp"
                      >
                        WhatsApp Bill
                      </a>
                      <button
                        type="button"
                        onClick={() => togglePayment(order.id, order.paymentStatus)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer transition ${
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
                  <div className="flex flex-wrap gap-2">
                    {isPending && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => updateOrderStatus(order.id, "CONFIRMED")}
                          disabled={updatingId === order.id}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                        >
                          Accept Order
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateOrderStatus(order.id, "CANCELLED")}
                          disabled={updatingId === order.id}
                          className="text-red-600 hover:bg-red-50 text-xs h-8"
                        >
                          Decline
                        </Button>
                      </>
                    )}

                    {isConfirmed && (
                      <Button
                        size="sm"
                        onClick={() => updateOrderStatus(order.id, "PREPARING")}
                        disabled={updatingId === order.id}
                        className="w-full bg-[#E15A2B] hover:bg-[#C2410C] text-white text-xs h-8"
                      >
                        Start Preparing in Kitchen
                      </Button>
                    )}

                    {isPreparing && (
                      order.orderType === "ROOM_DELIVERY" ? (
                        <Button
                          size="sm"
                          onClick={() => updateOrderStatus(order.id, "OUT_FOR_DELIVERY")}
                          disabled={updatingId === order.id}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs h-8"
                        >
                          Send Out for Delivery 🛵
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => updateOrderStatus(order.id, "SERVED")}
                          disabled={updatingId === order.id}
                          className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs h-8"
                        >
                          Mark as Served to Table
                        </Button>
                      )
                    )}

                    {order.status === "OUT_FOR_DELIVERY" && (
                      <Button
                        size="sm"
                        onClick={() => updateOrderStatus(order.id, "COMPLETED")}
                        disabled={updatingId === order.id}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                      >
                        Delivered & Complete Order ✓
                      </Button>
                    )}

                    {isServed && (
                      <Button
                        size="sm"
                        onClick={() => updateOrderStatus(order.id, "COMPLETED")}
                        disabled={updatingId === order.id}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs h-8"
                      >
                        Complete Order (Paid & Done)
                      </Button>
                    )}

                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 w-full justify-center py-1">
                        <CheckCircle2 className="h-4 w-4" /> Order Completed
                      </span>
                    )}

                    {isCancelled && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 w-full justify-center py-1">
                        <AlertCircle className="h-4 w-4" /> Order Cancelled
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
