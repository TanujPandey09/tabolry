"use client";

import * as React from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  Table2,
  ScanLine,
  Plus,
  QrCode,
  Palette,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShoppingBag,
  ChevronRight,
  Receipt,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { DashboardSkeleton, ErrorState } from "@/components/ui/states";
import { DishSalesTracker } from "@/components/dashboard/dish-sales-tracker";
import { getTrialDaysRemaining } from "@/lib/utils";
import { fetchCachedJson, getCachedData, setCachedData } from "@/lib/client-cache";

interface DashboardData {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
    isPublished: boolean;
    currency: string;
    billingModel?: "SUBSCRIPTION" | "PAY_PER_USE";
    subscription?: {
      status: string;
      trialEndsAt: string | null;
      billingCycle: string;
      plan: { name: string; code: string };
    } | null;
    payPerUseInvoices?: {
      id: string;
      status: string;
      totalAmount: number | string;
      periodEnd: string;
    }[];
  };
  stats: {
    categoriesCount: number;
    menuItemsCount: number;
    tablesCount: number;
    totalScans: number;
    activeOrdersCount?: number;
  };
}

const DASHBOARD_CURRENT_URL = "/api/restaurants/current?include=stats";

export default function DashboardOverviewPage() {
  const [data, setData] = React.useState<DashboardData | null>(
    () => getCachedData<DashboardData>(DASHBOARD_CURRENT_URL) ?? null
  );
  const [loading, setLoading] = React.useState(() => !getCachedData(DASHBOARD_CURRENT_URL));
  const [error, setError] = React.useState<string | null>(null);
  const [toggling, setToggling] = React.useState(false);

  const loadData = React.useCallback(async () => {
    const cached = getCachedData<DashboardData>(DASHBOARD_CURRENT_URL);
    if (!cached) setLoading(true);
    setError(null);
    try {
      const json = await fetchCachedJson<DashboardData>(DASHBOARD_CURRENT_URL, {
        force: true,
      });
      setData(json);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  async function togglePublish(next: boolean) {
    setToggling(true);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update publish status");
      setData((prev) => {
        const nextData = prev ? { ...prev, restaurant: json.restaurant } : prev;
        if (nextData) setCachedData(DASHBOARD_CURRENT_URL, nextData);
        return nextData;
      });
      toast.success(next ? "Public digital menu is now live" : "Menu set to draft (hidden)");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setToggling(false);
    }
  }

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return <ErrorState message={error || "Unable to load dashboard"} onRetry={loadData} />;
  }

  const { restaurant, stats } = data;
  const sub = restaurant.subscription;
  const isPayPerUse = restaurant.billingModel === "PAY_PER_USE";
  const unpaidInvoices = (restaurant.payPerUseInvoices || []).filter(
    (invoice) => invoice.status === "PENDING" || invoice.status === "OVERDUE"
  );
  const trialDaysLeft = getTrialDaysRemaining(sub?.trialEndsAt);
  const activeOrders = stats.activeOrdersCount ?? 0;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Desktop Header */}
      <div className="hidden lg:flex lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-stone-900">
            {restaurant.name}
          </h1>
          <p className="text-sm text-stone-500">
            Digital QR Menu &amp; Table Ordering Control Center
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" asChild className="bg-white border-stone-200 font-semibold rounded-xl">
            <Link href="/dashboard/orders">
              <ShoppingBag className="h-3.5 w-3.5 mr-1.5 text-[#E15A2B]" />
              <span>Live Orders</span>
            </Link>
          </Button>
          <Button size="sm" asChild className="bg-[#E15A2B] hover:bg-[#C2410C] text-white font-bold rounded-xl">
            <Link href="/dashboard/menu">
              <Plus className="h-4 w-4 mr-1" />
              Add Menu Item
            </Link>
          </Button>
        </div>
      </div>

      {/* HERO SURFACE 1: Single Unified Metrics Bar (Zero Card Clutter) */}
      <section className="-mx-4 bg-white border-y border-stone-200/80 sm:mx-0 sm:rounded-2xl sm:border sm:shadow-2xs overflow-hidden">
        {/* Top Row: Unified Live Metrics (4-Col Divided Strip on Desktop, 2x2 Hairline Grid on Mobile) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-stone-100">
          <Link
            href="/dashboard/orders"
            className={`p-4 lg:p-5 transition-colors active:bg-stone-50 ${
              activeOrders > 0 ? "bg-[#E15A2B]/[0.04]" : "hover:bg-stone-50/70"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Live Orders
              </span>
              <ShoppingBag
                className={`h-4 w-4 ${activeOrders > 0 ? "text-[#E15A2B]" : "text-stone-400"}`}
              />
            </div>
            <p
              className={`mt-1.5 text-2xl lg:text-3xl font-black tabular-nums ${
                activeOrders > 0 ? "text-[#E15A2B]" : "text-stone-900"
              }`}
            >
              {activeOrders}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-stone-400">
              {activeOrders > 0 ? "Tap to open KDS" : "Kitchen clear"}
            </p>
          </Link>

          <Link href="/dashboard/menu" className="p-4 lg:p-5 hover:bg-stone-50/70 active:bg-stone-50 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Menu Dishes
              </span>
              <UtensilsCrossed className="h-4 w-4 text-stone-400" />
            </div>
            <p className="mt-1.5 text-2xl lg:text-3xl font-black text-stone-900 tabular-nums">
              {stats.menuItemsCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-stone-400">
              {stats.categoriesCount} categories
            </p>
          </Link>

          <Link href="/dashboard/tables" className="p-4 lg:p-5 hover:bg-stone-50/70 active:bg-stone-50 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Active Tables
              </span>
              <Table2 className="h-4 w-4 text-stone-400" />
            </div>
            <p className="mt-1.5 text-2xl lg:text-3xl font-black text-stone-900 tabular-nums">
              {stats.tablesCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-stone-400">QR codes ready</p>
          </Link>

          <Link href="/dashboard/analytics" className="p-4 lg:p-5 hover:bg-stone-50/70 active:bg-stone-50 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                QR Scans
              </span>
              <ScanLine className="h-4 w-4 text-stone-400" />
            </div>
            <p className="mt-1.5 text-2xl lg:text-3xl font-black text-stone-900 tabular-nums">
              {stats.totalScans}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-stone-400">Real diner visits</p>
          </Link>
        </div>

        {/* Bottom Divided Action Rows: Menu Visibility + Plan Status */}
        <div className="border-t border-stone-100 divide-y divide-stone-100 lg:grid lg:grid-cols-2 lg:divide-y-0 lg:divide-x">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 lg:px-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-900">Public QR Menu</span>
                {restaurant.status !== "ACTIVE" ? (
                  <Badge variant="destructive" className="text-[10px]">{restaurant.status}</Badge>
                ) : restaurant.isPublished ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-amber-700">Draft</span>
                )}
              </div>
              <p className="text-[11px] text-stone-400 truncate mt-0.5">
                /menu/{restaurant.slug}
              </p>
            </div>
            <Switch
              checked={restaurant.isPublished}
              disabled={toggling || restaurant.status !== "ACTIVE"}
              onCheckedChange={togglePublish}
            />
          </div>

          <Link
            href="/dashboard/billing"
            className="flex items-center justify-between gap-3 px-4 py-3.5 lg:px-5 hover:bg-stone-50/70 active:bg-stone-50 transition-colors"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-900 truncate">
                  {isPayPerUse
                    ? "Pay Per Use"
                    : sub?.plan?.name || "14-Day Free Trial"}
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E15A2B]">
                  {isPayPerUse ? "PAY PER USE" : sub?.status || "TRIALING"}
                </span>
              </div>
              <p className="flex items-center gap-1 text-[11px] text-stone-500 truncate mt-0.5">
                {isPayPerUse ? (
                  <>
                    {unpaidInvoices.length > 0 ? (
                      <Receipt className="h-3 w-3 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                    )}
                    <span>
                      {unpaidInvoices.length > 0
                        ? `${unpaidInvoices.length} invoice${
                            unpaidInvoices.length === 1 ? "" : "s"
                          } awaiting payment`
                        : "Usage-based billing · No monthly commitment"}
                    </span>
                  </>
                ) : sub?.status === "TRIALING" ? (
                  <>
                    <Clock className="h-3 w-3 text-[#E15A2B] shrink-0" />
                    <span>{trialDaysLeft} {trialDaysLeft === 1 ? "day" : "days"} remaining</span>
                  </>
                ) : sub?.status === "ACTIVE" ? (
                  <>
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                    <span>Active {sub.billingCycle.toLowerCase()} subscription</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3 w-3 text-amber-600 shrink-0" />
                    <span>Choose a plan to continue</span>
                  </>
                )}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-stone-400 shrink-0" />
          </Link>
        </div>
      </section>

      {/* HERO SURFACE 2: Mobile & Tablet Quick-Action Launcher (Hidden on Desktop where sidebar + header already expose actions) */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 lg:hidden">
        {[
          { href: "/dashboard/menu", label: "Add Dish", icon: Plus, primary: true },
          { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag },
          { href: "/dashboard/tables", label: "Table QRs", icon: QrCode },
          { href: "/dashboard/appearance", label: "Theme", icon: Palette },
        ].map((act) => (
          <Link
            key={act.label}
            href={act.href}
            className="flex flex-col items-center gap-1.5 py-2 rounded-2xl transition-transform active:scale-95"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                act.primary
                  ? "border-[#E15A2B] bg-[#E15A2B] text-white"
                  : "border-stone-200/90 bg-white text-stone-700"
              }`}
            >
              <act.icon className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-bold text-stone-700 text-center leading-tight">
              {act.label}
            </span>
          </Link>
        ))}
      </div>

      {/* HERO SURFACE 3: Individual Dish Sales Tracker */}
      <DishSalesTracker defaultPeriod="today" />
    </div>
  );
}
