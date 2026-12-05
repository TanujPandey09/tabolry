"use client";

import * as React from "react";
import { RefreshCw, Volume2, VolumeX } from "@/components/ui/icons";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { OrdersBoardSkeleton } from "@/components/ui/states";
import { chimeEngine } from "@/lib/audio-chime";
import { useActiveRestaurant } from "@/components/layout/restaurant-context";
import type { ThermalPaperWidth } from "@/lib/print-receipt";
import {
  buildPhysicalTableModels,
  type ConfiguredTable,
  type LiveOrder,
  type SettleTarget,
} from "@/components/live-service/types";
import { TablesWorkspace } from "@/components/live-service/tables-workspace";
import { OrdersWorkspace } from "@/components/live-service/orders-workspace";
import { KitchenWorkspace } from "@/components/live-service/kitchen-workspace";
import { HistoryWorkspace } from "@/components/live-service/history-workspace";

type LiveServiceView = "TABLES" | "ORDERS" | "KITCHEN" | "HISTORY";
type ConnectionState = "LIVE" | "SYNCING" | "RECONNECTING" | "OFFLINE";

const LAYOUT_PREF_KEY = "tablory_orders_table_layout";
const PAPER_PREF_KEY = "tablory_thermal_paper_width";

export default function DashboardOrdersPage() {
  const activeRestaurant = useActiveRestaurant();

  const [orders, setOrders] = React.useState<LiveOrder[]>([]);
  const [recentCompletedOrders, setRecentCompletedOrders] = React.useState<LiveOrder[]>([]);
  const [tables, setTables] = React.useState<ConfiguredTable[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [connectionState, setConnectionState] = React.useState<ConnectionState>("SYNCING");
  const [lastSyncedAt, setLastSyncedAt] = React.useState<string | null>(null);

  const [activeView, setActiveView] = React.useState<LiveServiceView>("TABLES");
  const [tableLayout, setTableLayout] = React.useState<"GRID" | "LIST">("GRID");
  const [hasStoredLayoutPref, setHasStoredLayoutPref] = React.useState(false);
  const [paperWidth, setPaperWidth] = React.useState<ThermalPaperWidth>("80mm");
  const [selectedKey, setSelectedKey] = React.useState<string | null>(null);

  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [closingSessionId, setClosingSessionId] = React.useState<string | null>(null);
  const [historyRefreshSignal, setHistoryRefreshSignal] = React.useState(0);

  const initialSyncDoneRef = React.useRef(false);
  const knownPendingIdsRef = React.useRef<Set<string>>(new Set());
  const inFlightSyncRef = React.useRef(false);

  // Restore saved preferences cleanly on mount + subscribe to cross-view chime changes
  React.useEffect(() => {
    setSoundEnabled(chimeEngine.isEnabled());
    const unsubscribeChime = chimeEngine.subscribe(setSoundEnabled);
    try {
      const savedLayout = window.localStorage.getItem(LAYOUT_PREF_KEY);
      if (savedLayout === "GRID" || savedLayout === "LIST") {
        setTableLayout(savedLayout);
        setHasStoredLayoutPref(true);
      }
      const savedPaper = window.localStorage.getItem(PAPER_PREF_KEY);
      if (savedPaper === "58mm" || savedPaper === "80mm") {
        setPaperWidth(savedPaper);
      }
    } catch {
      // ignore storage restrictions
    }
    return unsubscribeChime;
  }, []);

  // Adaptive default view for small vs large floor setups when no explicit preference is saved
  React.useEffect(() => {
    if (!hasStoredLayoutPref && tables.length > 0) {
      setTableLayout(tables.length <= 5 ? "LIST" : "GRID");
    }
  }, [hasStoredLayoutPref, tables.length]);

  function handleChangeTableLayout(next: "GRID" | "LIST") {
    setTableLayout(next);
    setHasStoredLayoutPref(true);
    try {
      window.localStorage.setItem(LAYOUT_PREF_KEY, next);
    } catch {
      // ignore
    }
  }

  function handleChangePaperWidth(w: ThermalPaperWidth) {
    setPaperWidth(w);
    try {
      window.localStorage.setItem(PAPER_PREF_KEY, w);
    } catch {
      // ignore
    }
  }

  const syncWorkspace = React.useCallback(async (isManual = false) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setConnectionState("OFFLINE");
      if (isManual) toast.error("You are offline. Waiting for connection...");
      return;
    }

    if (inFlightSyncRef.current && !isManual) return;
    inFlightSyncRef.current = true;
    if (isManual) setConnectionState("SYNCING");

    try {
      const [ordersRes, tablesRes] = await Promise.all([
        fetch("/api/orders?scope=active", { cache: "no-store" }),
        fetch("/api/tables?format=lite", { cache: "no-store" }),
      ]);

      if (!ordersRes.ok || !tablesRes.ok) {
        throw new Error("Sync failed");
      }

      const [ordersJson, tablesJson] = await Promise.all([
        ordersRes.json(),
        tablesRes.json(),
      ]);

      const nextOrders: LiveOrder[] = ordersJson.orders || [];
      const nextRecentCompleted: LiveOrder[] = ordersJson.recentKitchenCompleted || [];
      const nextTables: ConfiguredTable[] = tablesJson.tables || [];

      // Sound alert ONLY for genuinely new PENDING orders discovered after initial load
      if (!initialSyncDoneRef.current) {
        nextOrders.forEach((o) => {
          if (o.status === "PENDING") knownPendingIdsRef.current.add(o.id);
        });
        initialSyncDoneRef.current = true;
      } else {
        let hasBrandNewPending = false;
        for (const o of nextOrders) {
          if (o.status === "PENDING" && !knownPendingIdsRef.current.has(o.id)) {
            knownPendingIdsRef.current.add(o.id);
            hasBrandNewPending = true;
          }
        }
        if (hasBrandNewPending) {
          chimeEngine.playOrderBell();
        }
      }

      setOrders(nextOrders);
      setRecentCompletedOrders(nextRecentCompleted);
      setTables(nextTables);
      setConnectionState("LIVE");
      setLastSyncedAt(new Date().toISOString());

      // Keep sidebar badge synchronized without an extra API call
      const activeBadgeCount = nextOrders.filter(
        (o) => !["COMPLETED", "CANCELLED"].includes(o.status)
      ).length;
      window.dispatchEvent(
        new CustomEvent("tablory:orders-updated", { detail: { activeCount: activeBadgeCount } })
      );
    } catch {
      setConnectionState(
        typeof navigator !== "undefined" && !navigator.onLine ? "OFFLINE" : "RECONNECTING"
      );
      if (isManual) toast.error("Could not sync live orders. Retrying automatically...");
    } finally {
      inFlightSyncRef.current = false;
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void syncWorkspace(false);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncWorkspace(false);
      }
    }, 8000);

    const onVisible = () => {
      if (document.visibilityState === "visible") void syncWorkspace(false);
    };
    const onOnline = () => void syncWorkspace(false);
    const onOffline = () => setConnectionState("OFFLINE");

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [syncWorkspace]);

  async function handleUpdateOrderStatus(orderId: string, newStatus: LiveOrder["status"]) {
    if (updatingId) return;
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update order");

      await syncWorkspace(false);
      if (newStatus === "COMPLETED" || newStatus === "CANCELLED") {
        setHistoryRefreshSignal((n) => n + 1);
      }

      const friendly =
        newStatus === "CONFIRMED"
          ? "accepted"
          : newStatus.toLowerCase().replace(/_/g, " ");
      toast.success(`Order ${friendly}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update order");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleTogglePayment(
    orderId: string,
    currentStatus: LiveOrder["paymentStatus"]
  ) {
    if (updatingId) return;
    const nextPaymentStatus = currentStatus === "PAID" ? "PENDING" : "PAID";
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: nextPaymentStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update payment");

      await syncWorkspace(false);
      toast.success(
        nextPaymentStatus === "PAID" ? "Payment verified & marked Paid" : "Marked Unpaid"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update payment");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleConfirmSettle(
    target: SettleTarget,
    options: { markUnpaidAsPaid: boolean; paymentMethod?: LiveOrder["paymentMethod"] }
  ) {
    if (closingSessionId) return;
    setClosingSessionId(target.sessionId);
    try {
      const res = await fetch(`/api/table-sessions/${target.sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "settle",
          markUnpaidAsPaid: options.markUnpaidAsPaid,
          ...(options.paymentMethod ? { paymentMethod: options.paymentMethod } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not settle table session");

      await syncWorkspace(false);
      setHistoryRefreshSignal((n) => n + 1);
      toast.success(`${target.displayTitle} settled & closed. Moved to History.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not settle table");
      throw err;
    } finally {
      setClosingSessionId(null);
    }
  }

  const physicalTableModels = React.useMemo(
    () => buildPhysicalTableModels(tables, orders),
    [tables, orders]
  );

  const activeOrdersCount = React.useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== "CANCELLED" &&
          (!o.session || o.session.status === "ACTIVE") &&
          o.status !== "COMPLETED"
      ).length,
    [orders]
  );

  const kitchenTicketsCount = React.useMemo(
    () => orders.filter((o) => ["PENDING", "CONFIRMED", "PREPARING"].includes(o.status)).length,
    [orders]
  );

  const connectionStatusBadge = React.useMemo(() => {
    if (connectionState === "OFFLINE") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-900">
          <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
          Offline
        </span>
      );
    }
    if (connectionState === "RECONNECTING") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
          Reconnecting
        </span>
      );
    }
    if (connectionState === "SYNCING") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DD] bg-[#FAF8F5] px-2.5 py-0.5 text-xs font-semibold text-[#57534E]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E15A2B] animate-pulse" />
          Syncing
        </span>
      );
    }
    return (
      <span
        title={lastSyncedAt ? `Last synced at ${new Date(lastSyncedAt).toLocaleTimeString()}` : undefined}
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
        Connected
      </span>
    );
  }, [connectionState, lastSyncedAt]);

  if (loading) return <OrdersBoardSkeleton />;

  return (
    <div className="space-y-4">
      {/* Compact Mobile Operational Header (Title + Connection + Chime/Sync on one row, Segmented Control below) */}
      <div className="space-y-3 border-b border-[#E7E2DD] pb-3.5 sm:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="text-[length:var(--text-app-title)] font-semibold leading-[1.2] tracking-[-0.025em] text-[#18181B]">
              Live Service
            </h1>
            {connectionStatusBadge}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                const next = !soundEnabled;
                chimeEngine.setEnabled(next);
                setSoundEnabled(next);
                toast.info(next ? "Order chime enabled" : "Order chime muted", {
                  id: "audio-toggle",
                });
              }}
              aria-label={soundEnabled ? "Mute order chime" : "Enable order chime"}
              className="min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] bg-white"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#059669]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#78716C]" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                void syncWorkspace(true);
                if (activeView === "HISTORY") {
                  setHistoryRefreshSignal((n) => n + 1);
                }
              }}
              disabled={connectionState === "SYNCING"}
              aria-label="Sync live orders"
              className="min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] bg-white"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  connectionState === "SYNCING" && "animate-spin text-[#E15A2B]"
                )}
              />
            </Button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Live service views"
          className="grid grid-cols-4 gap-1 rounded-xl border border-[#E7E2DD] bg-white p-1 text-xs font-semibold"
        >
          {(
            [
              { id: "TABLES", label: "Tables", count: physicalTableModels.length },
              { id: "ORDERS", label: "Orders", count: activeOrdersCount },
              { id: "KITCHEN", label: "Kitchen", count: kitchenTicketsCount },
              { id: "HISTORY", label: "History", count: null },
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={activeView === v.id}
              onClick={() => setActiveView(v.id)}
              className={cn(
                "flex min-h-[var(--touch-target-min)] items-center justify-center gap-1 rounded-lg px-1.5 transition-colors cursor-pointer tabular-nums",
                activeView === v.id
                  ? v.id === "KITCHEN"
                    ? "bg-[#18181B] text-white"
                    : "bg-[#FDF0E9] text-[#C94A1E]"
                  : "text-[#57534E]"
              )}
            >
              <span className="truncate">{v.label}</span>
              {v.count !== null && v.count > 0 && (
                <span className="text-[10px] opacity-80">{v.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop PageHeader (Preserved) */}
      <PageHeader
        className="hidden sm:flex"
        title="Live Service"
        description="Manage tables, incoming orders and payments in one place."
        status={connectionStatusBadge}
        secondaryActions={
          <div className="flex flex-wrap items-center gap-2">
            {/* 4-View Operational Switcher: Tables | Orders | Kitchen | History */}
            <div
              role="tablist"
              aria-label="Live service views"
              className="inline-flex flex-wrap rounded-lg border border-[#E7E2DD] bg-white p-1 text-xs font-semibold"
            >
              {(
                [
                  { id: "TABLES", label: `Tables (${physicalTableModels.length})` },
                  { id: "ORDERS", label: `Orders (${activeOrdersCount})` },
                  { id: "KITCHEN", label: `Kitchen (${kitchenTicketsCount})` },
                  { id: "HISTORY", label: "History" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={activeView === v.id}
                  onClick={() => setActiveView(v.id)}
                  className={cn(
                    "min-h-8 rounded-md px-3 py-1 transition-colors cursor-pointer tabular-nums",
                    activeView === v.id
                      ? v.id === "KITCHEN"
                        ? "bg-[#18181B] text-white"
                        : "bg-[#FDF0E9] text-[#C94A1E]"
                      : "text-[#57534E] hover:text-[#18181B]"
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const next = !soundEnabled;
                chimeEngine.setEnabled(next);
                setSoundEnabled(next);
                toast.info(next ? "Order chime enabled" : "Order chime muted", {
                  id: "audio-toggle",
                });
              }}
              aria-label={soundEnabled ? "Mute order chime" : "Enable order chime"}
              className="h-10 bg-white"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-[#059669]" />
                  <span className="hidden sm:inline">Chime On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-[#78716C]" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void syncWorkspace(true);
                if (activeView === "HISTORY") {
                  setHistoryRefreshSignal((n) => n + 1);
                }
              }}
              disabled={connectionState === "SYNCING"}
              className="h-10 bg-white"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  connectionState === "SYNCING" && "animate-spin text-[#E15A2B]"
                )}
              />
              <span className="hidden sm:inline">Sync</span>
            </Button>
          </div>
        }
      />

      {activeView === "TABLES" && (
        <TablesWorkspace
          tables={physicalTableModels}
          selectedKey={selectedKey}
          onSelectKey={setSelectedKey}
          tableLayout={tableLayout}
          onChangeTableLayout={handleChangeTableLayout}
          paperWidth={paperWidth}
          onChangePaperWidth={handleChangePaperWidth}
          updatingId={updatingId}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onTogglePayment={handleTogglePayment}
          closingSessionId={closingSessionId}
          onConfirmSettle={handleConfirmSettle}
          restaurantMeta={activeRestaurant}
        />
      )}

      {activeView === "ORDERS" && (
        <OrdersWorkspace
          orders={orders}
          paperWidth={paperWidth}
          updatingId={updatingId}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onTogglePayment={handleTogglePayment}
          onOpenTable={(tableId) => {
            setSelectedKey(`table:${tableId}`);
            setActiveView("TABLES");
          }}
          restaurantMeta={activeRestaurant}
        />
      )}

      {activeView === "KITCHEN" && (
        <KitchenWorkspace
          orders={orders}
          recentCompletedOrders={recentCompletedOrders}
          paperWidth={paperWidth}
          updatingId={updatingId}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          connectionState={connectionState}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            const next = !soundEnabled;
            chimeEngine.setEnabled(next);
            setSoundEnabled(next);
            if (next) chimeEngine.playOrderBell({ force: true });
            toast.success(
              next ? "Order alert chime enabled" : "Order alert chime muted on this device"
            );
          }}
          onManualSync={() => void syncWorkspace(true)}
          restaurantMeta={activeRestaurant}
        />
      )}

      {activeView === "HISTORY" && (
        <HistoryWorkspace
          paperWidth={paperWidth}
          onChangePaperWidth={handleChangePaperWidth}
          refreshSignal={historyRefreshSignal}
          restaurantMeta={activeRestaurant}
        />
      )}
    </div>
  );
}
