"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FolderTree,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  Settings,
  Sparkles,
  Store,
  Table2,
  UtensilsCrossed,
  X,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

export type DashboardPeriodKey = "today" | "yesterday" | "7d" | "30d";

export interface MobileDashboardAttentionItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  cta: string;
}

export interface MobileDashboardProps {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
    isPublished: boolean;
    menuMode?: "VIEW_ONLY" | "ORDERING";
    currency: string;
  };
  stats: {
    categoriesCount: number;
    menuItemsCount: number;
    tablesCount: number;
    totalScans: number;
  };
  analytics: {
    timezone: string;
    menuMode: string;
    summary: {
      totalScans: number;
      todayScans: number;
      periodScans: number;
    };
    sales: {
      collectedSales: number;
      paidOrdersCount: number;
      digitalOrdersCount: number;
      averageOrderValue: number;
    };
    operations: {
      occupiedTables: number;
      totalTables: number;
      paymentDue: number;
      unpaidOrdersCount: number;
      liveQueue: {
        PENDING: number;
        CONFIRMED: number;
        PREPARING: number;
        SERVED: number;
      };
    };
    recentOrders: Array<{
      id: string;
      orderNumber: string;
      status: string;
      paymentStatus: string;
      orderType: string;
      totalAmount: number;
      tableNumber: string | null;
      createdAt: string;
    }>;
  } | null;
  period: DashboardPeriodKey;
  onPeriodChange: (next: DashboardPeriodKey) => void;
  togglingPublish: boolean;
  onTogglePublish: (next: boolean) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  isOnline: boolean;
  attentionItems: MobileDashboardAttentionItem[];
  needsSetup: boolean;
}

interface DishSale {
  name: string;
  quantity: number;
  revenue: number;
  revenueFormatted: string;
}

interface DishSalesResponse {
  period: string;
  totalDishesSold: number;
  totalDishRevenue: number;
  dishes: DishSale[];
}

const PERIOD_META: Array<{
  key: DashboardPeriodKey;
  shortLabel: string;
  fullLabel: string;
  description: string;
}> = [
  {
    key: "today",
    shortLabel: "Today",
    fullLabel: "Today",
    description: "Sales and orders since midnight in restaurant timezone",
  },
  {
    key: "yesterday",
    shortLabel: "Yesterday",
    fullLabel: "Yesterday",
    description: "Completed activity from the previous business day",
  },
  {
    key: "7d",
    shortLabel: "Last 7d",
    fullLabel: "Last 7 Days",
    description: "Rolling 7-day sales and digital order summary",
  },
  {
    key: "30d",
    shortLabel: "Last 30d",
    fullLabel: "Last 30 Days",
    description: "Rolling 30-day sales and digital order summary",
  },
];

function formatDateInTz(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone,
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }
}

function formatTimeInTz(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleTimeString();
  }
}

function formatOrderStatus(status: string): { label: string; colorClass: string } {
  switch (status) {
    case "PENDING":
      return { label: "New", colorClass: "text-[#B45309]" };
    case "CONFIRMED":
      return { label: "Confirmed", colorClass: "text-[#1D4ED8]" };
    case "PREPARING":
      return { label: "Preparing", colorClass: "text-[#C94A1E]" };
    case "OUT_FOR_DELIVERY":
      return { label: "Out for delivery", colorClass: "text-[#1D4ED8]" };
    case "SERVED":
      return { label: "Served", colorClass: "text-[#047857]" };
    case "COMPLETED":
      return { label: "Completed", colorClass: "text-[#047857]" };
    case "CANCELLED":
      return { label: "Cancelled", colorClass: "text-[#B91C1C]" };
    default:
      return { label: status, colorClass: "text-[#57534E]" };
  }
}

function formatPaymentStatus(status: string): { label: string; colorClass: string } {
  switch (status) {
    case "PAID":
      return { label: "Paid", colorClass: "text-[#047857]" };
    case "REFUNDED":
      return { label: "Refunded", colorClass: "text-[#57534E]" };
    default:
      return { label: "Unpaid", colorClass: "text-[#B45309]" };
  }
}

/**
 * Reusable accessible bottom sheet for mobile period selection and additional quick actions.
 */
function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-sheet)] lg:hidden">
      <div
        className="fixed inset-0 bg-[#18181B]/45 backdrop-blur-[2px] animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[82dvh] flex-col rounded-t-2xl border-t border-[#E7E2DD] bg-[#FAF8F5] shadow-2xl animate-in slide-in-from-bottom duration-200"
      >
        <div className="shrink-0 rounded-t-2xl border-b border-[#E7E2DD] bg-white px-4 pt-2.5 pb-3">
          <div className="mb-2 flex justify-center" aria-hidden="true">
            <span className="h-1 w-9 rounded-full bg-stone-300" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate text-[length:var(--text-app-section)] font-bold text-[#18181B]">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-[#78716C]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] shrink-0 items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAF8F5] active:scale-95 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3.5 pb-[max(1.25rem,var(--safe-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}

export function MobileDashboardView({
  restaurant,
  stats,
  analytics,
  period,
  onPeriodChange,
  togglingPublish,
  onTogglePublish,
  isRefreshing,
  onRefresh,
  isOnline,
  attentionItems,
  needsSetup,
}: MobileDashboardProps) {
  const [periodSheetOpen, setPeriodSheetOpen] = React.useState(false);
  const [actionsSheetOpen, setActionsSheetOpen] = React.useState(false);

  const isViewOnly = restaurant.menuMode === "VIEW_ONLY";
  const timeZone = analytics?.timezone || "Asia/Kolkata";
  const periodMeta =
    PERIOD_META.find((p) => p.key === period) ?? PERIOD_META[0];
  const todayFormatted = React.useMemo(
    () => formatDateInTz(timeZone),
    [timeZone]
  );

  // Sync top-performing dishes with selected dashboard period (no duplicate controls)
  const dishApiPeriod =
    period === "30d" ? "month" : period === "7d" ? "week" : "today";
  const dishApiUrl = `/api/analytics/dish-sales?period=${dishApiPeriod}`;
  const dishPeriodLabel =
    period === "30d"
      ? "Last 30 days"
      : period === "7d"
        ? "Last 7 days"
        : "Today";

  const [dishData, setDishData] = React.useState<DishSalesResponse | null>(
    () => (isViewOnly ? null : getCachedData<DishSalesResponse>(dishApiUrl) ?? null)
  );
  const [dishLoading, setDishLoading] = React.useState(
    () => !isViewOnly && !getCachedData(dishApiUrl)
  );

  React.useEffect(() => {
    if (isViewOnly) return;
    const cached = getCachedData<DishSalesResponse>(dishApiUrl);
    if (cached) {
      setDishData(cached);
      setDishLoading(false);
    } else {
      setDishLoading(true);
    }
    let cancelled = false;
    fetchCachedJson<DishSalesResponse>(dishApiUrl, { force: true })
      .then((json) => {
        if (!cancelled) setDishData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setDishLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dishApiUrl, isViewOnly]);

  const collectedSales = analytics?.sales.collectedSales ?? 0;
  const paidOrdersCount = analytics?.sales.paidOrdersCount ?? 0;
  const digitalOrdersCount = analytics?.sales.digitalOrdersCount ?? 0;
  const paymentDue = analytics?.operations.paymentDue ?? 0;
  const unpaidOrdersCount = analytics?.operations.unpaidOrdersCount ?? 0;
  const occupiedTables = analytics?.operations.occupiedTables ?? 0;
  const totalTables = analytics?.operations.totalTables ?? stats.tablesCount;

  const liveQueue = analytics?.operations.liveQueue ?? {
    PENDING: 0,
    CONFIRMED: 0,
    PREPARING: 0,
    SERVED: 0,
  };
  const inKitchenCount = liveQueue.CONFIRMED + liveQueue.PREPARING;
  const totalActiveQueue =
    liveQueue.PENDING +
    liveQueue.CONFIRMED +
    liveQueue.PREPARING +
    liveQueue.SERVED;

  const topDishes = dishData?.dishes.slice(0, 5) ?? [];
  const maxDishQty = Math.max(1, topDishes[0]?.quantity ?? 1);
  const recentOrders = analytics?.recentOrders.slice(0, 5) ?? [];

  return (
    <div className="space-y-5 lg:hidden">
      {/* 1. Compact Native Overview Heading + Date & Status Controls */}
      <section className="space-y-1.5">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-[clamp(1.5rem,5.5vw,1.75rem)] font-bold leading-[1.15] tracking-[-0.03em] text-[#18181B]">
            Overview
          </h1>

          <button
            type="button"
            disabled={togglingPublish}
            onClick={() => onTogglePublish(!restaurant.isPublished)}
            aria-label={
              restaurant.isPublished
                ? "Menu is live. Tap to switch to draft."
                : "Menu is draft. Tap to publish live."
            }
            className={cn(
              "inline-flex min-h-[var(--touch-target-min)] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors active:scale-95 cursor-pointer disabled:opacity-60",
              restaurant.isPublished
                ? "border-emerald-200 bg-emerald-50 text-[#047857]"
                : "border-amber-200 bg-amber-50 text-[#B45309]"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                restaurant.isPublished ? "bg-[#059669]" : "bg-[#D97706]"
              )}
            />
            <span>
              {togglingPublish
                ? "Updating…"
                : restaurant.isPublished
                  ? "Menu live"
                  : "Draft menu"}
            </span>
          </button>
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[13px] font-medium text-[#57534E]">
            {todayFormatted}
          </p>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing || !isOnline}
              aria-label="Refresh dashboard data"
              title="Refresh dashboard"
              className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] items-center justify-center rounded-xl border border-[#E7E2DD] bg-white text-[#57534E] active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-4 w-4", isRefreshing && "animate-spin text-[#E15A2B]")}
              />
            </button>

            <button
              type="button"
              onClick={() => setPeriodSheetOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={periodSheetOpen}
              className="inline-flex min-h-[var(--touch-target-min)] items-center gap-1.5 rounded-xl border border-[#E7E2DD] bg-white px-3 text-xs font-semibold text-[#18181B] active:scale-95 transition-transform cursor-pointer"
            >
              <span>{periodMeta.shortLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#78716C]" />
            </button>
          </div>
        </div>

        {!isOnline && (
          <p
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-[#92400E]"
          >
            You appear offline. Showing last loaded figures — data will refresh automatically once reconnected.
          </p>
        )}
      </section>

      {/* 2 & 3. Tablet-Adaptive Grid: Financial Overview (Primary Anchor) + Live Operational Metrics */}
      <div className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-12 sm:gap-4">
        {/* Financial Overview — Obsidian Primary Visual Anchor */}
        <section
          aria-label={isViewOnly ? "Menu activity summary" : "Financial overview"}
          className={cn(
            "min-w-0 rounded-2xl bg-[#18181B] p-4 min-[360px]:p-5 text-white",
            isViewOnly ? "sm:col-span-12" : "sm:col-span-7"
          )}
        >
          {isViewOnly ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-stone-400">
                  QR scans · {periodMeta.shortLabel}
                </p>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-stone-300">
                  View-Only Menu
                </span>
              </div>
              <p className="mt-1.5 text-[clamp(1.875rem,7.2vw,2.25rem)] font-bold leading-[1.1] tracking-tight text-white tabular-nums break-words">
                {(analytics?.summary.periodScans ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-stone-400 tabular-nums">
                {stats.totalScans.toLocaleString("en-IN")} all-time QR scans
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-stone-400">Menu items</p>
                  <p className="mt-0.5 text-[clamp(1.25rem,5vw,1.5rem)] font-bold leading-tight text-white tabular-nums">
                    {stats.menuItemsCount}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-stone-400">Table QR codes</p>
                  <p className="mt-0.5 text-[clamp(1.25rem,5vw,1.5rem)] font-bold leading-tight text-white tabular-nums">
                    {stats.tablesCount}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-stone-400">
                Collected sales · {periodMeta.shortLabel}
              </p>
              <p className="mt-1.5 text-[clamp(1.875rem,7.2vw,2.25rem)] font-bold leading-[1.1] tracking-tight text-white tabular-nums break-words">
                {formatCurrency(collectedSales)}
              </p>
              <p className="mt-1 text-xs text-stone-400 tabular-nums">
                {paidOrdersCount} confirmed paid{" "}
                {paidOrdersCount === 1 ? "order" : "orders"}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-stone-400">
                    Digital orders · {periodMeta.shortLabel}
                  </p>
                  <p className="mt-0.5 text-[clamp(1.25rem,5vw,1.5rem)] font-bold leading-tight text-white tabular-nums">
                    {digitalOrdersCount}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-stone-400">
                    Payment due · Live
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 text-[clamp(1.25rem,5vw,1.5rem)] font-bold leading-tight tabular-nums break-words",
                      paymentDue > 0 ? "text-amber-400" : "text-white"
                    )}
                  >
                    {formatCurrency(paymentDue)}
                  </p>
                  {unpaidOrdersCount > 0 && (
                    <p className="mt-0.5 text-[11px] font-medium text-amber-300/90 tabular-nums">
                      {unpaidOrdersCount} unpaid open
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        {/* Live Operational Metrics (ORDERING mode only) */}
        {!isViewOnly && (
          <section
            aria-label="Live operational metrics"
            className="grid min-w-0 grid-cols-2 gap-2.5 min-[360px]:gap-3 sm:col-span-5 sm:grid-cols-1 sm:content-stretch"
          >
            <Link
              href="/dashboard/orders"
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E7E2DD] bg-white p-3.5 min-[360px]:p-4 active:bg-[#FAF8F5] transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-xs font-medium text-[#57534E]">
                  <span className="min-[360px]:hidden">Occupied</span>
                  <span className="hidden min-[360px]:inline">Occupied tables</span>
                </span>
                <Table2 className="h-4 w-4 shrink-0 text-[#78716C]" />
              </div>
              <div className="mt-2">
                <p className="text-[clamp(1.25rem,5.2vw,1.5rem)] font-bold leading-tight tracking-tight text-[#18181B] tabular-nums">
                  {occupiedTables}
                  <span className="text-sm font-medium text-[#78716C]">
                    {" "}
                    / {totalTables}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#78716C]">
                  Live floor sessions
                </p>
              </div>
            </Link>

            <Link
              href="/dashboard/orders"
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E7E2DD] bg-white p-3.5 min-[360px]:p-4 active:bg-[#FAF8F5] transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-xs font-medium text-[#57534E]">
                  In kitchen
                </span>
                <UtensilsCrossed className="h-4 w-4 shrink-0 text-[#E15A2B]" />
              </div>
              <div className="mt-2">
                <p className="text-[clamp(1.25rem,5.2vw,1.5rem)] font-bold leading-tight tracking-tight text-[#18181B] tabular-nums">
                  {inKitchenCount}
                  <span className="ml-1 text-xs font-medium text-[#78716C]">
                    {inKitchenCount === 1 ? "order" : "orders"}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#78716C] tabular-nums">
                  {liveQueue.PENDING > 0
                    ? `${liveQueue.PENDING} new waiting`
                    : "Confirmed & preparing"}
                </p>
              </div>
            </Link>
          </section>
        )}
      </div>

      {/* Attention Banner (Only when relevant — compact native callout) */}
      {attentionItems.length > 0 && (
        <section aria-label="Attention required" className="space-y-2">
          {attentionItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex min-h-[var(--touch-target-min)] min-w-0 items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/75 px-3.5 py-3 active:bg-amber-100/70 transition-colors"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-snug text-[#18181B]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#57534E]">{item.detail}</p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#92400E]">
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </section>
      )}

      {/* Setup Checklist (Only for brand-new unpublished restaurants) */}
      {needsSetup && (
        <section className="rounded-2xl border border-[#E7E2DD] bg-white p-4 space-y-2.5">
          <div>
            <h2 className="text-[length:var(--text-app-section)] font-semibold text-[#18181B]">
              Finish setup
            </h2>
            <p className="text-xs text-[#78716C]">
              Complete these steps to launch your live QR menu.
            </p>
          </div>
          <div className="divide-y divide-[#F2EFEA]">
            {[
              {
                done: stats.menuItemsCount > 0,
                label: "Add or import menu items",
                href: "/dashboard/menu",
              },
              {
                done: stats.tablesCount > 0,
                label: "Create table QR codes",
                href: "/dashboard/tables",
              },
              {
                done: restaurant.isPublished,
                label: "Publish your digital menu",
                href: "/dashboard/appearance",
              },
            ].map((step) => (
              <Link
                key={step.label}
                href={step.href}
                className="flex min-h-[var(--touch-target-min)] items-center justify-between gap-2 py-2.5 text-sm font-medium text-[#18181B] active:bg-[#FAF8F5]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <CheckCircle2
                    className={cn(
                      "h-4 w-4 shrink-0",
                      step.done ? "text-[#059669]" : "text-stone-300"
                    )}
                  />
                  <span
                    className={cn(
                      "truncate",
                      step.done && "line-through text-[#78716C]"
                    )}
                  >
                    {step.label}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Live Service Queue (Primary operational surface — ORDERING mode only) */}
      {!isViewOnly && (
        <section
          aria-label="Live service queue"
          className="min-w-0 overflow-hidden rounded-2xl border border-[#E7E2DD] bg-white"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#F2EFEA] px-4 py-3">
            <h2 className="text-[length:var(--text-app-section)] font-semibold tracking-tight text-[#18181B]">
              Live service queue
            </h2>
            <span className="inline-flex min-w-[4.5rem] justify-center rounded-full bg-[#FAF8F5] border border-[#E7E2DD] px-2.5 py-0.5 text-xs font-semibold text-[#57534E] tabular-nums">
              {totalActiveQueue} active
            </span>
          </div>

          <div className="divide-y divide-[#F2EFEA]">
            {(
              [
                {
                  key: "PENDING",
                  label: "New orders",
                  dot: "bg-[#D97706]",
                  count: liveQueue.PENDING,
                },
                {
                  key: "CONFIRMED",
                  label: "Confirmed",
                  dot: "bg-[#2563EB]",
                  count: liveQueue.CONFIRMED,
                },
                {
                  key: "PREPARING",
                  label: "Preparing",
                  dot: "bg-[#E15A2B]",
                  count: liveQueue.PREPARING,
                },
                {
                  key: "SERVED",
                  label: "Served",
                  dot: "bg-[#059669]",
                  count: liveQueue.SERVED,
                },
              ] as const
            ).map((row) => (
              <Link
                key={row.key}
                href="/dashboard/orders"
                className="flex min-h-[var(--touch-target-min)] items-center justify-between gap-3 px-4 py-2.5 active:bg-[#FAF8F5] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-[#18181B]">
                  <span
                    className={cn("h-2.5 w-2.5 shrink-0 rounded-full", row.dot)}
                    aria-hidden="true"
                  />
                  <span>{row.label}</span>
                </span>
                <span className="min-w-[2.5ch] text-right text-base font-bold text-[#18181B] tabular-nums">
                  {row.count}
                </span>
              </Link>
            ))}
          </div>

          {totalActiveQueue === 0 && (
            <p className="border-t border-[#F2EFEA] bg-[#FAF8F5]/70 px-4 py-2 text-xs text-[#78716C]">
              All caught up — no active orders in the queue right now.
            </p>
          )}

          <div className="border-t border-[#F2EFEA] p-3">
            <Link
              href="/dashboard/orders"
              className="flex min-h-[var(--touch-target-min)] w-full items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 text-sm font-semibold text-white active:scale-[0.99] transition-transform"
            >
              <span>Open live service</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 5. Compact Quick Actions Bar (4 balanced icon-and-label tiles) */}
      <section aria-label="Quick actions" className="space-y-2.5">
        <h2 className="text-[length:var(--text-app-section)] font-semibold tracking-tight text-[#18181B]">
          Quick actions
        </h2>
        <div className="grid grid-cols-4 gap-2 min-[360px]:gap-2.5">
          <Link
            href="/dashboard/menu"
            className="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7E2DD] bg-white px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF0E9] text-[#E15A2B]">
              <Plus className="h-4 w-4" />
            </span>
            <span className="w-full truncate text-[11px] min-[360px]:text-xs font-semibold text-[#18181B]">
              Add dish
            </span>
          </Link>

          <Link
            href="/dashboard/tables"
            className="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7E2DD] bg-white px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF8F5] text-[#18181B]">
              <QrCode className="h-4 w-4" />
            </span>
            <span className="w-full truncate text-[11px] min-[360px]:text-xs font-semibold text-[#18181B]">
              Table QR
            </span>
          </Link>

          <Link
            href={`/menu/${restaurant.slug}`}
            target="_blank"
            className="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7E2DD] bg-white px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF8F5] text-[#18181B]">
              <ExternalLink className="h-4 w-4" />
            </span>
            <span className="w-full truncate text-[11px] min-[360px]:text-xs font-semibold text-[#18181B]">
              Live menu
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setActionsSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={actionsSheetOpen}
            className="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7E2DD] bg-white px-1.5 py-2.5 text-center active:scale-95 transition-transform cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF8F5] text-[#57534E]">
              <Settings className="h-4 w-4" />
            </span>
            <span className="w-full truncate text-[11px] min-[360px]:text-xs font-semibold text-[#18181B]">
              Shortcuts
            </span>
          </button>
        </div>
      </section>

      {/* 6 & 7. Tablet-Adaptive Split for Top-Performing Dishes & Recent Orders */}
      {!isViewOnly && (
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
          {/* Top-Performing Dishes */}
          <section
            aria-label="Top performing dishes"
            className="min-w-0 overflow-hidden rounded-2xl border border-[#E7E2DD] bg-white"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#F2EFEA] px-4 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-[length:var(--text-app-section)] font-semibold tracking-tight text-[#18181B]">
                  Top dishes
                </h2>
                <p className="text-xs text-[#78716C] tabular-nums">
                  {dishData
                    ? `${dishData.totalDishesSold} sold · ${dishPeriodLabel}`
                    : dishPeriodLabel}
                </p>
              </div>
              <Link
                href="/dashboard/analytics"
                className="inline-flex min-h-[var(--touch-target-min)] shrink-0 items-center gap-1 px-1 text-xs font-semibold text-[#E15A2B] active:opacity-75"
              >
                <span>View analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="px-4 py-2">
              {dishLoading && !dishData ? (
                <div className="space-y-2.5 py-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-11 animate-pulse rounded-xl bg-[#FAF8F5]"
                    />
                  ))}
                </div>
              ) : topDishes.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#78716C]">
                  No dish sales recorded for {dishPeriodLabel.toLowerCase()}.
                </p>
              ) : (
                <div className="divide-y divide-[#F2EFEA]">
                  {topDishes.map((dish, idx) => {
                    const pct = Math.max(
                      8,
                      Math.round((dish.quantity / maxDishQty) * 100)
                    );
                    return (
                      <div key={dish.name} className="py-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FAF8F5] text-[11px] font-bold text-[#78716C] tabular-nums">
                              {idx + 1}
                            </span>
                            <p className="min-w-0 line-clamp-2 break-words text-sm font-semibold leading-snug text-[#18181B]">
                              {dish.name}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-bold text-[#18181B] tabular-nums">
                              {dish.revenueFormatted}
                            </p>
                            <p className="text-[11px] font-medium text-[#78716C] tabular-nums">
                              {dish.quantity} {dish.quantity === 1 ? "unit" : "units"}
                            </p>
                          </div>
                        </div>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#FAF8F5]">
                          <div
                            className="h-full rounded-full bg-[#E15A2B]/80"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Recent Orders */}
          <section
            aria-label="Recent orders"
            className="min-w-0 overflow-hidden rounded-2xl border border-[#E7E2DD] bg-white"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#F2EFEA] px-4 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-[length:var(--text-app-section)] font-semibold tracking-tight text-[#18181B]">
                  Recent orders
                </h2>
                <p className="text-xs text-[#78716C]">Latest non-cancelled</p>
              </div>
              <Link
                href="/dashboard/orders"
                className="inline-flex min-h-[var(--touch-target-min)] shrink-0 items-center gap-1 px-1 text-xs font-semibold text-[#E15A2B] active:opacity-75"
              >
                <span>View all orders</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[#78716C]">
                No orders yet. Once guests scan and order, recent activity appears here.
              </p>
            ) : (
              <div className="divide-y divide-[#F2EFEA]">
                {recentOrders.map((order) => {
                  const orderSt = formatOrderStatus(order.status);
                  const paySt = formatPaymentStatus(order.paymentStatus);
                  const channelLabel = order.tableNumber
                    ? `Table ${order.tableNumber}`
                    : order.orderType === "TAKEAWAY"
                      ? "Takeaway"
                      : "Delivery";

                  return (
                    <Link
                      key={order.id}
                      href="/dashboard/orders"
                      className="block min-h-[var(--touch-target-min)] px-4 py-3 active:bg-[#FAF8F5] transition-colors"
                    >
                      <div className="flex min-w-0 items-baseline justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-semibold text-[#18181B]">
                          {channelLabel}
                          <span className="ml-1.5 font-normal text-[#78716C]">
                            · #{order.orderNumber}
                          </span>
                        </p>
                        <span className="shrink-0 text-sm font-bold text-[#18181B] tabular-nums">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>

                      <div className="mt-1 flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                        <span className="shrink-0 text-[#78716C]">
                          {formatTimeInTz(order.createdAt, timeZone)}
                        </span>
                        <span className="min-w-0 truncate font-medium">
                          <span className={orderSt.colorClass}>{orderSt.label}</span>
                          <span className="mx-1.5 text-[#D6D3D1]">·</span>
                          <span className={paySt.colorClass}>{paySt.label}</span>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Reporting Period Bottom Sheet */}
      <MobileSheet
        open={periodSheetOpen}
        onClose={() => setPeriodSheetOpen(false)}
        title="Reporting period"
        subtitle="Applies to sales & order totals. Live table and queue counts stay real-time."
      >
        <div className="space-y-2">
          {PERIOD_META.map((opt) => {
            const active = period === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  onPeriodChange(opt.key);
                  setPeriodSheetOpen(false);
                }}
                className={cn(
                  "flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer",
                  active
                    ? "border-[#E15A2B]/40 bg-[#FDF0E9]"
                    : "border-[#E7E2DD] bg-white active:bg-[#FAF8F5]"
                )}
              >
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      active ? "text-[#C94A1E]" : "text-[#18181B]"
                    )}
                  >
                    {opt.fullLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-[#78716C]">{opt.description}</p>
                </div>
                {active && (
                  <Check className="h-4 w-4 shrink-0 text-[#E15A2B]" />
                )}
              </button>
            );
          })}
        </div>
      </MobileSheet>

      {/* Additional Quick Actions Sheet */}
      <MobileSheet
        open={actionsSheetOpen}
        onClose={() => setActionsSheetOpen(false)}
        title="More shortcuts"
        subtitle="Jump directly to restaurant tools"
      >
        <div className="overflow-hidden rounded-2xl border border-[#E7E2DD] bg-white divide-y divide-[#F2EFEA]">
          {[
            {
              label: "Import menu from Photo/PDF",
              href: "/dashboard/menu",
              icon: Sparkles,
            },
            {
              label: "Customize menu appearance",
              href: "/dashboard/appearance",
              icon: Palette,
            },
            {
              label: "View full analytics",
              href: "/dashboard/analytics",
              icon: BarChart3,
            },
            {
              label: "Manage menu categories",
              href: "/dashboard/categories",
              icon: FolderTree,
            },
            {
              label: "Restaurant profile & UPI",
              href: "/dashboard/profile",
              icon: Store,
            },
            {
              label: "Billing & subscription",
              href: "/dashboard/billing",
              icon: CreditCard,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setActionsSheetOpen(false)}
                className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-[#18181B] active:bg-[#FAF8F5]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-[#E15A2B]" />
                  <span className="truncate">{item.label}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#78716C]" />
              </Link>
            );
          })}
        </div>
      </MobileSheet>
    </div>
  );
}
