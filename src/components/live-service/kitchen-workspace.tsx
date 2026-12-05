"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCheck,
  ExternalLink,
  Loader2,
  Printer,
  RefreshCw,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { parseAddonSnapshots } from "@/lib/menu-variants";
import { openThermalPrintWindow, type ThermalPaperWidth } from "@/lib/print-receipt";
import {
  buildOrderReceiptData,
  formatChannelLabel,
  formatTimeInZone,
  type LiveOrder,
} from "./types";
import { OrderTimerBadge } from "./live-service-shared";

type ConnectionState = "LIVE" | "SYNCING" | "RECONNECTING" | "OFFLINE";
type ChannelFilter = "ALL" | "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";

interface KitchenWorkspaceProps {
  orders: LiveOrder[];
  recentCompletedOrders: LiveOrder[];
  paperWidth: ThermalPaperWidth;
  updatingId: string | null;
  onUpdateOrderStatus: (orderId: string, status: LiveOrder["status"]) => Promise<void>;
  connectionState: ConnectionState;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onManualSync: () => void;
  restaurantMeta: {
    name?: string | null;
    currency?: string | null;
    timezone?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
}

const URGENT_MINUTES = 15;
const CRITICAL_MINUTES = 25;

export function KitchenWorkspace({
  orders,
  recentCompletedOrders,
  paperWidth,
  updatingId,
  onUpdateOrderStatus,
  connectionState,
  soundEnabled,
  onToggleSound,
  onManualSync,
  restaurantMeta,
}: KitchenWorkspaceProps) {
  const timeZone = restaurantMeta?.timezone || "Asia/Kolkata";
  const [showCompleted, setShowCompleted] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [channelFilter, setChannelFilter] = React.useState<ChannelFilter>("ALL");
  const [mobileStage, setMobileStage] = React.useState<"PENDING" | "CONFIRMED" | "PREPARING">("PENDING");
  const [nowMs, setNowMs] = React.useState(() => Date.now());

  // Tick every 30s so urgency borders update smoothly without extra API calls
  React.useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Sync Escape key & native fullscreen exit
  React.useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  function toggleFullscreen() {
    if (!isFullscreen) {
      setIsFullscreen(true);
      if (typeof document !== "undefined" && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {
          // Graceful fallback: fixed full-viewport dark overlay still activates
        });
      }
    } else {
      setIsFullscreen(false);
      if (typeof document !== "undefined" && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    }
  }

  const columns = React.useMemo(
    () =>
      [
        {
          status: "PENDING" as const,
          title: "New Tickets",
          accentBar: "bg-amber-400",
          badgeClass: "bg-amber-500/20 text-amber-200",
          nextStatus: "CONFIRMED" as const,
          nextLabel: "Accept Ticket",
          ctaClass: "bg-[#E15A2B] hover:bg-[#C94A1E] text-white",
        },
        {
          status: "CONFIRMED" as const,
          title: "Accepted · Queue",
          accentBar: "bg-sky-400",
          badgeClass: "bg-sky-500/20 text-sky-200",
          nextStatus: "PREPARING" as const,
          nextLabel: "Start Preparing",
          ctaClass: "bg-sky-600 hover:bg-sky-500 text-white",
        },
        {
          status: "PREPARING" as const,
          title: "Preparing Now",
          accentBar: "bg-emerald-400",
          badgeClass: "bg-emerald-500/20 text-emerald-200",
          nextStatus: "SERVED" as const,
          nextLabel: "Mark Served",
          ctaClass: "bg-emerald-600 hover:bg-emerald-500 text-white",
        },
      ] as const,
    []
  );

  // Active tickets filtered by channel and sorted oldest-first (FIFO kitchen priority)
  const { ticketsByColumn, totalActiveCount, urgentCount } = React.useMemo(() => {
    const map: Record<"PENDING" | "CONFIRMED" | "PREPARING", LiveOrder[]> = {
      PENDING: [],
      CONFIRMED: [],
      PREPARING: [],
    };
    let active = 0;
    let urgent = 0;
    const sorted = [...orders].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const o of sorted) {
      if (o.status !== "PENDING" && o.status !== "CONFIRMED" && o.status !== "PREPARING") {
        continue;
      }
      if (channelFilter !== "ALL" && o.orderType !== channelFilter) continue;
      map[o.status].push(o);
      active += 1;
      const elapsedMin = Math.floor((nowMs - new Date(o.createdAt).getTime()) / 60000);
      if (elapsedMin >= URGENT_MINUTES) urgent += 1;
    }
    return { ticketsByColumn: map, totalActiveCount: active, urgentCount: urgent };
  }, [orders, channelFilter, nowMs]);

  const connectionDot =
    connectionState === "LIVE"
      ? "bg-emerald-400"
      : connectionState === "SYNCING"
        ? "bg-amber-400 animate-pulse"
        : "bg-red-400";

  const connectionText =
    connectionState === "LIVE"
      ? "Live"
      : connectionState === "SYNCING"
        ? "Syncing"
        : connectionState === "OFFLINE"
          ? "Offline"
          : "Reconnecting";

  return (
    <div
      className={cn(
        "space-y-4",
        isFullscreen &&
          "fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#0F0F11] p-4 sm:p-6 text-white"
      )}
    >
      {/* Dedicated Kitchen Control Bar (Dark, zero billing/admin clutter) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-800 bg-[#18181B] px-4 py-3 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-[#E15A2B]" />
            <span className="text-sm font-bold tracking-tight">
              {isFullscreen && restaurantMeta?.name
                ? `${restaurantMeta.name} · Kitchen Display`
                : "Kitchen Display"}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-stone-100">
            {totalActiveCount} active {totalActiveCount === 1 ? "ticket" : "tickets"}
          </span>

          {urgentCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5" />
              {urgentCount} &ge;{URGENT_MINUTES}m
            </span>
          )}

          {/* Channel Filter Pills */}
          <div
            role="group"
            aria-label="Filter kitchen tickets by channel"
            className="flex max-w-full items-center gap-1 overflow-x-auto scrollbar-none rounded-lg bg-black/30 p-1"
          >
            {(
              [
                { key: "ALL", label: "All" },
                { key: "DINE_IN", label: "Dine-In" },
                { key: "TAKEAWAY", label: "Takeaway" },
                { key: "ROOM_DELIVERY", label: "Delivery" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setChannelFilter(opt.key)}
                className={cn(
                  "min-h-[var(--touch-target-min)] sm:min-h-[32px] shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                  channelFilter === opt.key
                    ? "bg-[#E15A2B] text-white"
                    : "text-stone-400 hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Connection, Sound & Full-Screen Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200">
            <span className={cn("h-2 w-2 rounded-full", connectionDot)} />
            {connectionText}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleSound}
            className="min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-9 border-white/15 bg-white/5 text-xs text-white hover:bg-white/15 hover:text-white"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Chime On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-stone-400" />
                <span className="hidden sm:inline">Muted</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onManualSync}
            disabled={connectionState === "SYNCING"}
            className="min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-9 border-white/15 bg-white/5 text-xs text-white hover:bg-white/15 hover:text-white"
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5",
                connectionState === "SYNCING" && "animate-spin text-[#E15A2B]"
              )}
            />
            <span className="hidden sm:inline">Sync</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-9 border-white/20 bg-white/10 text-xs font-semibold text-white hover:bg-white/20 hover:text-white"
          >
            {isFullscreen ? (
              <>
                <X className="h-3.5 w-3.5" />
                Exit Full-Screen
              </>
            ) : (
              <>
                <ExternalLink className="h-3.5 w-3.5" />
                Full-Screen KDS
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Stage Switcher (< lg): Focused single-stage view instead of stacked Kanban columns */}
      <div
        role="tablist"
        aria-label="Kitchen ticket stage"
        className="grid grid-cols-3 gap-1.5 rounded-xl border border-stone-800 bg-[#18181B] p-1.5 text-white lg:hidden"
      >
        {columns.map((col) => {
          const count = ticketsByColumn[col.status].length;
          const active = mobileStage === col.status;
          const shortTitle =
            col.status === "PENDING"
              ? "New"
              : col.status === "CONFIRMED"
                ? "Queue"
                : "Preparing";
          return (
            <button
              key={col.status}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setMobileStage(col.status)}
              className={cn(
                "flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer",
                active
                  ? "bg-[#E15A2B] text-white"
                  : "text-stone-300 hover:bg-white/5 hover:text-white"
              )}
            >
              <span>{shortTitle}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                  active ? "bg-black/25 text-white" : "bg-white/10 text-stone-200"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Kitchen Board: Focused stage on phones, 3-column Kanban on tablets/monitors */}
      <div className={cn("grid min-w-0 gap-4 lg:grid-cols-3", isFullscreen && "flex-1")}>
        {columns.map((col) => {
          const colOrders = ticketsByColumn[col.status];
          return (
            <section
              key={col.status}
              aria-label={`${col.title} kitchen tickets`}
              className={cn(
                "min-w-0 flex-col rounded-xl border border-stone-800 bg-[#18181B] p-3.5 sm:p-4 text-white",
                mobileStage === col.status ? "flex" : "hidden lg:flex"
              )}
            >
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className={cn("h-2.5 w-2.5 rounded-full", col.accentBar)} />
                  <h2 className="text-sm font-bold tracking-tight text-white">
                    {col.title}
                  </h2>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                    col.badgeClass
                  )}
                >
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <div className="flex min-h-[160px] flex-1 items-center justify-center rounded-lg border border-dashed border-white/10 text-xs text-stone-400">
                  No tickets in this stage
                </div>
              ) : (
                <div className="space-y-3">
                  {colOrders.map((order) => {
                    const elapsedMin = Math.floor(
                      (nowMs - new Date(order.createdAt).getTime()) / 60000
                    );
                    const isCritical = elapsedMin >= CRITICAL_MINUTES;
                    const isUrgent = !isCritical && elapsedMin >= URGENT_MINUTES;

                    const nextStatus =
                      col.status === "PREPARING" && order.orderType === "ROOM_DELIVERY"
                        ? ("OUT_FOR_DELIVERY" as const)
                        : col.nextStatus;
                    const nextLabel =
                      col.status === "PREPARING" && order.orderType === "ROOM_DELIVERY"
                        ? "Out for Delivery"
                        : col.nextLabel;

                    const totalUnits = order.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );

                    return (
                      <article
                        key={order.id}
                        className={cn(
                          "rounded-xl border bg-white/[0.05] p-4 transition-colors",
                          isCritical
                            ? "border-red-500/70 bg-red-950/25"
                            : isUrgent
                              ? "border-amber-400/60 bg-amber-950/20"
                              : "border-white/10"
                        )}
                      >
                        {/* Ticket Header: Table/Channel + KOT + Timer */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-lg font-extrabold tracking-tight text-white">
                                {order.orderType === "DINE_IN" && order.table
                                  ? `Table ${order.table.tableNumber}`
                                  : formatChannelLabel(order.orderType)}
                              </p>
                              {isCritical && (
                                <span className="rounded bg-red-500/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-200">
                                  Delayed
                                </span>
                              )}
                              {isUrgent && (
                                <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                                  Priority
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-stone-400">
                              KOT #{order.orderNumber}
                              {order.table?.label ? ` · ${order.table.label}` : ""}
                              {" · "}
                              {totalUnits} {totalUnits === 1 ? "item" : "items"}
                            </p>
                          </div>
                          <OrderTimerBadge
                            createdAt={order.createdAt}
                            isFinished={false}
                            timeZone={timeZone}
                          />
                        </div>

                        {/* Item Lines: High-Contrast Quantity + Dish + Variant/Addons + Prep Notes */}
                        <ul className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                          {order.items.map((item) => {
                            const addons = parseAddonSnapshots(item.addonsSnapshot);
                            return (
                              <li key={item.id} className="text-sm">
                                <div className="flex items-start gap-3">
                                  <span className="flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center rounded-md bg-white/15 px-2 text-base font-extrabold text-white tabular-nums">
                                    {item.quantity}×
                                  </span>
                                  <div className="min-w-0 flex-1 pt-0.5">
                                    <p className="font-semibold leading-snug text-stone-100">
                                      {item.name}
                                      {item.variantLabel ? (
                                        <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-xs font-medium text-stone-200">
                                          {item.variantLabel}
                                        </span>
                                      ) : null}
                                    </p>
                                    {addons.length > 0 && (
                                      <p className="mt-1 text-xs text-stone-300">
                                        + {addons.map((a) => a.label).join(", ")}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {item.notes && (
                                  <p className="mt-1.5 rounded-md bg-amber-500/20 px-2.5 py-1.5 text-xs font-semibold text-amber-200">
                                    Prep note: {item.notes}
                                  </p>
                                )}
                              </li>
                            );
                          })}
                        </ul>

                        {order.notes && !order.notes.includes("Manual order by staff") && (
                          <p className="mt-2.5 rounded-md bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200">
                            Order note: {order.notes}
                          </p>
                        )}

                        {/* Touch-Friendly Primary Action + KOT Print */}
                        <div className="mt-4 flex items-center gap-2">
                          <Button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() => onUpdateOrderStatus(order.id, nextStatus)}
                            className={cn("h-12 flex-1 text-sm font-bold", col.ctaClass)}
                          >
                            {updatingId === order.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              nextLabel
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              openThermalPrintWindow(
                                buildOrderReceiptData(order, restaurantMeta, "KOT"),
                                "KOT",
                                paperWidth
                              )
                            }
                            aria-label={`Print KOT for ${order.orderNumber}`}
                            className="h-12 border-white/20 bg-white/5 px-3.5 text-xs font-semibold text-white hover:bg-white/15 hover:text-white"
                          >
                            <Printer className="h-4 w-4" />
                            KOT
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Recently Completed Kitchen Tickets */}
      <div
        className={cn(
          "rounded-xl border p-4",
          isFullscreen
            ? "border-stone-800 bg-[#18181B] text-white"
            : "border-[#E7E2DD] bg-white text-[#18181B]"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCheck className="h-4 w-4 text-[#059669]" />
            <h3 className="text-sm font-semibold">
              Recently Completed Tickets (Last 2 hours)
            </h3>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                isFullscreen
                  ? "bg-white/10 text-stone-200"
                  : "bg-[#FAF8F5] text-[#57534E]"
              )}
            >
              {recentCompletedOrders.length}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowCompleted((v) => !v)}
            className={cn(
              isFullscreen &&
                "border-white/15 bg-white/5 text-white hover:bg-white/15 hover:text-white"
            )}
          >
            {showCompleted ? "Hide" : "Show"}
          </Button>
        </div>

        {showCompleted && (
          <div className="mt-3">
            {recentCompletedOrders.length === 0 ? (
              <p
                className={cn(
                  "text-xs",
                  isFullscreen ? "text-stone-400" : "text-[#78716C]"
                )}
              >
                No tickets completed in the last 2 hours.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {recentCompletedOrders.map((order) => (
                  <div
                    key={order.id}
                    className={cn(
                      "rounded-lg border p-3",
                      isFullscreen
                        ? "border-white/10 bg-white/[0.04]"
                        : "border-[#E7E2DD] bg-[#FAF8F5]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">
                          {order.orderType === "DINE_IN" && order.table
                            ? `Table ${order.table.tableNumber}`
                            : formatChannelLabel(order.orderType)}
                        </p>
                        <p
                          className={cn(
                            "text-xs",
                            isFullscreen ? "text-stone-400" : "text-[#78716C]"
                          )}
                        >
                          KOT #{order.orderNumber} ·{" "}
                          {formatTimeInZone(order.createdAt, timeZone)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          openThermalPrintWindow(
                            buildOrderReceiptData(order, restaurantMeta, "KOT"),
                            "KOT",
                            paperWidth
                          )
                        }
                        className={cn(
                          "h-8 px-2 text-xs",
                          isFullscreen && "text-stone-200 hover:bg-white/10 hover:text-white"
                        )}
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Reprint
                      </Button>
                    </div>
                    <p
                      className={cn(
                        "mt-2 line-clamp-2 text-xs",
                        isFullscreen ? "text-stone-300" : "text-[#57534E]"
                      )}
                    >
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
