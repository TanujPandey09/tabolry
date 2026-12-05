"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  UtensilsCrossed,
  Search,
  TrendingUp,
  X,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

export type DishSalesPeriod = "today" | "week" | "month" | "all";

interface DishSale {
  name: string;
  categoryName?: string;
  quantity: number;
  revenue: number;
  ordersCount: number;
  revenueFormatted: string;
}

interface CategorySale {
  categoryName: string;
  quantity: number;
  revenue: number;
  revenueFormatted: string;
}

interface DishSalesResponse {
  period: string;
  totalDishesSold: number;
  totalDishRevenue: number;
  categories?: CategorySale[];
  dishes: DishSale[];
}

const PERIOD_OPTIONS: Array<{ id: DishSalesPeriod; label: string; shortLabel: string }> = [
  { id: "today", label: "Today", shortLabel: "Today" },
  { id: "week", label: "7d", shortLabel: "Last 7 Days" },
  { id: "month", label: "30d", shortLabel: "Last 30 Days" },
  { id: "all", label: "All", shortLabel: "All Time" },
];

export function DishSalesTracker({
  defaultPeriod = "today",
  compactMobile = false,
  className,
}: {
  defaultPeriod?: DishSalesPeriod;
  compactMobile?: boolean;
  className?: string;
}) {
  const [period, setPeriod] = React.useState<DishSalesPeriod>(defaultPeriod);

  React.useEffect(() => {
    setPeriod(defaultPeriod);
  }, [defaultPeriod]);
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [search, setSearch] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"quantity" | "revenue">("quantity");

  const apiUrl = `/api/analytics/dish-sales?period=${period}`;
  const [data, setData] = React.useState<DishSalesResponse | null>(
    () => getCachedData<DishSalesResponse>(apiUrl) ?? null
  );
  const [loading, setLoading] = React.useState(() => !getCachedData(apiUrl));

  React.useEffect(() => {
    const cached = getCachedData<DishSalesResponse>(apiUrl);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    fetchCachedJson<DishSalesResponse>(apiUrl, { force: true })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  React.useEffect(() => {
    if (selectedCategory === "ALL" || !data?.categories) return;
    const exists = data.categories.some((c) => c.categoryName === selectedCategory);
    if (!exists) setSelectedCategory("ALL");
  }, [data, selectedCategory]);

  const periodLabel =
    PERIOD_OPTIONS.find((p) => p.id === period)?.shortLabel || "Today";

  const topDish = data?.dishes?.[0] ?? null;

  const filteredDishes = React.useMemo(() => {
    if (!data?.dishes) return [];
    const q = search.trim().toLowerCase();
    const list = data.dishes.filter((dish) => {
      if (selectedCategory !== "ALL" && (dish.categoryName || "Main Menu") !== selectedCategory) {
        return false;
      }
      if (q) {
        const nameMatch = dish.name.toLowerCase().includes(q);
        const catMatch = (dish.categoryName || "").toLowerCase().includes(q);
        if (!nameMatch && !catMatch) return false;
      }
      return true;
    });

    if (sortBy === "revenue") {
      return [...list].sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity);
    }
    return [...list].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);
  }, [data, selectedCategory, search, sortBy]);

  const maxQuantity = React.useMemo(() => {
    if (!filteredDishes.length) return 1;
    return Math.max(1, ...filteredDishes.map((d) => d.quantity));
  }, [filteredDishes]);

  return (
    <>
      {compactMobile && (
        <section className="rounded-xl border border-[#E7E2DD] bg-white p-4 md:hidden">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E7E2DD]">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[#18181B]">
                Top dishes
              </h2>
              <p className="text-xs text-[#78716C]">
                {data
                  ? `${data.totalDishesSold} portions · ₹${Number(data.totalDishRevenue || 0).toFixed(0)} (${periodLabel})`
                  : `Dish performance (${periodLabel})`}
              </p>
            </div>
            <Link
              href="/dashboard/analytics"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#E7E2DD] px-2.5 text-xs font-semibold text-[#18181B] active:bg-[#FAF8F5]"
            >
              Analytics
              <ArrowRight className="h-3.5 w-3.5 text-[#78716C]" />
            </Link>
          </div>

          {loading && !data ? (
            <div className="space-y-2.5 pt-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-[#FAF8F5]" />
              ))}
            </div>
          ) : !data || data.dishes.length === 0 ? (
            <p className="py-5 text-center text-xs text-[#78716C]">
              No dish sales recorded for {periodLabel.toLowerCase()}.
            </p>
          ) : (
            <div className="divide-y divide-[#E7E2DD] pt-1">
              {data.dishes.slice(0, 5).map((dish, idx) => {
                const barPct = Math.max(
                  8,
                  Math.round((dish.quantity / Math.max(1, data.dishes[0]?.quantity || 1)) * 100)
                );
                return (
                  <div key={dish.name} className="py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FAF8F5] text-[11px] font-bold text-[#78716C] tabular-nums">
                          {idx + 1}
                        </span>
                        <p className="truncate text-sm font-semibold text-[#18181B]">
                          {dish.name}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="text-sm font-bold text-[#18181B] tabular-nums">
                          {dish.quantity}×
                        </span>
                        <span className="ml-2 text-xs font-medium text-[#78716C] tabular-nums">
                          {dish.revenueFormatted}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FAF8F5]">
                      <div
                        className="h-full rounded-full bg-[#E15A2B]/80"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section
        className={cn(
          "-mx-4 bg-white border-y border-stone-200/80 sm:mx-0 sm:rounded-2xl sm:border sm:shadow-2xs overflow-hidden",
          compactMobile && "hidden md:block",
          className
        )}
      >
      {/* Header + Compact Period Switcher */}
      <div className="px-4 py-4 lg:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-stone-100">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-stone-900">
            Dish Sales Report
          </h2>
          <p className="text-xs text-stone-500">
            {data
              ? `${data.totalDishesSold} portions · ₹${Number(data.totalDishRevenue || 0).toFixed(0)} (${periodLabel})`
              : `Live dish-by-dish tally (${periodLabel})`}
          </p>
        </div>

        <div className="grid grid-cols-4 sm:inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5 text-xs font-bold">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 transition-all active:scale-95 cursor-pointer",
                period === opt.id
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:text-stone-900"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="divide-y divide-stone-100 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between px-4 py-3.5">
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-36 rounded bg-stone-200/75" />
                <div className="h-2.5 w-24 rounded bg-stone-100" />
              </div>
              <div className="h-6 w-16 rounded-lg bg-stone-100" />
            </div>
          ))}
        </div>
      ) : !data || data.dishes.length === 0 ? (
        <div className="py-10 px-4 text-center">
          <UtensilsCrossed className="mx-auto h-6 w-6 text-stone-300" />
          <p className="mt-2 text-sm font-bold text-stone-700">
            No dish sales for {periodLabel.toLowerCase()}
          </p>
          <p className="mt-0.5 text-xs text-stone-500">
            Individual dish totals &amp; top sellers appear here automatically as orders arrive.
          </p>
        </div>
      ) : (
        <>
          {/* #1 Most Sold Dish Highlight Strip (Flat, Zero Nested Cards) */}
          {topDish && (
            <div className="flex items-center justify-between gap-3 bg-orange-50/65 px-4 py-3 lg:px-5 border-b border-orange-200/60">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#E15A2B]">
                  <TrendingUp className="h-3 w-3" />
                  #1 Most Sold {period === "today" ? "Today" : periodLabel}
                </span>
                <p className="text-sm font-black text-stone-900 truncate mt-0.5">
                  {topDish.name}
                </p>
                <p className="text-[11px] text-stone-500">
                  {topDish.ordersCount} {topDish.ordersCount === 1 ? "order" : "orders"}
                  {data.totalDishesSold > 0
                    ? ` · ${Math.round((topDish.quantity / data.totalDishesSold) * 100)}% share`
                    : ""}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-900 tabular-nums">
                  {topDish.quantity} sold
                </span>
                <p className="mt-0.5 text-xs font-extrabold text-stone-800 tabular-nums">
                  {topDish.revenueFormatted}
                </p>
              </div>
            </div>
          )}

          {/* Compact Filter & Search Controls */}
          <div className="px-4 py-3 lg:px-5 space-y-2.5 border-b border-stone-100 bg-stone-50/40">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dish..."
                  className="h-9 w-full rounded-xl bg-[#FAF8F5] pl-8 pr-7 text-xs font-medium text-stone-900 placeholder:text-stone-400 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSortBy((s) => (s === "quantity" ? "revenue" : "quantity"))}
                className="h-9 shrink-0 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 active:scale-95 transition-transform cursor-pointer"
              >
                {sortBy === "quantity" ? "Sort: Units" : "Sort: ₹ Rev"}
              </button>
            </div>

            {data.categories && data.categories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("ALL")}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-all active:scale-95 cursor-pointer",
                    selectedCategory === "ALL"
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 bg-white text-stone-600"
                  )}
                >
                  All ({data.totalDishesSold})
                </button>
                {data.categories.map((cat) => {
                  const active = selectedCategory === cat.categoryName;
                  return (
                    <button
                      key={cat.categoryName}
                      type="button"
                      onClick={() => setSelectedCategory(active ? "ALL" : cat.categoryName)}
                      className={cn(
                        "shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-all active:scale-95 cursor-pointer",
                        active
                          ? "border-[#E15A2B] bg-[#E15A2B]/10 text-[#C94A1E]"
                          : "border-stone-200 bg-white text-stone-600"
                      )}
                    >
                      {cat.categoryName} · {cat.quantity}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Flat Divided All-Dishes List (High Scanability, Zero Nested Boxes) */}
          {filteredDishes.length === 0 ? (
            <div className="py-8 px-4 text-center text-xs font-medium text-stone-500">
              No matching dishes found.
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {filteredDishes.map((dish, idx) => {
                const pct = Math.max(8, Math.round((dish.quantity / maxQuantity) * 100));
                return (
                  <li
                    key={dish.name}
                    className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 hover:bg-stone-50/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums",
                          idx === 0
                            ? "bg-[#E15A2B] text-white"
                            : idx === 1
                              ? "bg-stone-900 text-white"
                              : "bg-stone-100 text-stone-600"
                        )}
                      >
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-stone-900 truncate">{dish.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 w-20 sm:w-28 overflow-hidden rounded-full bg-stone-100 shrink-0">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                idx === 0 ? "bg-[#E15A2B]" : "bg-stone-700"
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-stone-400 truncate">
                            {dish.categoryName ? `${dish.categoryName} · ` : ""}
                            {dish.ordersCount} {dish.ordersCount === 1 ? "order" : "orders"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-black text-emerald-700 tabular-nums">
                        {dish.quantity} sold
                      </span>
                      <p className="text-[11px] font-semibold text-stone-500 tabular-nums">
                        {dish.revenueFormatted}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
    </>
  );
}
