"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, ArrowRight } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
  type PaginationMeta,
} from "@/components/ui/data-table";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";
import { getTrialDaysRemaining } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface AdminRestaurant {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  state: string | null;
  status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
  isPublished: boolean;
  createdAt: string;
  lastActivityAt: string;
  memberships: Array<{
    role: string;
    user: { id: string; name: string; email: string };
  }>;
  subscription: {
    id: string;
    status: "TRIALING" | "ACTIVE" | "EXPIRED" | "SUSPENDED" | "CANCELLED";
    billingCycle: "TRIAL" | "MONTHLY" | "YEARLY";
    trialEndsAt: string | null;
    plan: { id: string; name: string; code: string };
  } | null;
  _count: {
    categories: number;
    menuItems: number;
    tables: number;
    scanEvents: number;
    orders: number;
  };
}

function AdminRestaurantsDirectoryInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [restaurants, setRestaurants] = React.useState<AdminRestaurant[]>([]);
  const [mobileItems, setMobileItems] = React.useState<AdminRestaurant[]>([]);
  const [mobilePage, setMobilePage] = React.useState(1);
  const [loadingMore, setLoadingMore] = React.useState(false);

  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: Math.max(1, Number(searchParams.get("page") || "1") || 1),
    limit: [10, 25, 50, 100].includes(Number(searchParams.get("limit")))
      ? Number(searchParams.get("limit"))
      : 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState(searchParams.get("search") || "");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get("status") || "ALL");
  const [subFilter, setSubFilter] = React.useState(searchParams.get("subscription") || "ALL");
  const [onboardingFilter, setOnboardingFilter] = React.useState(
    searchParams.get("onboarding") || "ALL"
  );
  const [sort, setSort] = React.useState(searchParams.get("sort") || "newest");
  const [page, setPage] = React.useState(pagination.page);
  const [pageSize, setPageSize] = React.useState(pagination.limit);

  // Reset pagination when filters change
  const firstRenderRef = React.useRef(true);
  React.useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setPage(1);
    setMobilePage(1);
  }, [debouncedSearch, statusFilter, subFilter, onboardingFilter, sort, pageSize]);

  // Keep URL query params synchronized for back-navigation state restoration
  React.useEffect(() => {
    const qs = new URLSearchParams();
    if (debouncedSearch) qs.set("search", debouncedSearch);
    if (statusFilter !== "ALL") qs.set("status", statusFilter);
    if (subFilter !== "ALL") qs.set("subscription", subFilter);
    if (onboardingFilter !== "ALL") qs.set("onboarding", onboardingFilter);
    if (sort !== "newest") qs.set("sort", sort);
    if (page > 1) qs.set("page", String(page));
    if (pageSize !== 25) qs.set("limit", String(pageSize));
    const query = qs.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [debouncedSearch, statusFilter, subFilter, onboardingFilter, sort, page, pageSize, pathname, router]);

  const buildQuery = React.useCallback(
    (targetPage: number, targetLimit: number) => {
      const qs = new URLSearchParams();
      qs.set("page", String(targetPage));
      qs.set("limit", String(targetLimit));
      qs.set("sort", sort);
      if (debouncedSearch) qs.set("search", debouncedSearch);
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (subFilter !== "ALL") qs.set("subscription", subFilter);
      if (onboardingFilter !== "ALL") qs.set("onboarding", onboardingFilter);
      return `/api/admin/restaurants?${qs.toString()}`;
    },
    [sort, debouncedSearch, statusFilter, subFilter, onboardingFilter]
  );

  const load = React.useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(buildQuery(page, pageSize), {
          cache: "no-store",
          signal,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load restaurants");
        const rows: AdminRestaurant[] = json.restaurants || [];
        setRestaurants(rows);
        if (page === 1) {
          setMobileItems(rows);
          setMobilePage(1);
        }
        if (json.pagination) setPagination(json.pagination);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load restaurants");
      } finally {
        setLoading(false);
      }
    },
    [buildQuery, page, pageSize]
  );

  React.useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const handleLoadMoreMobile = React.useCallback(async () => {
    if (loadingMore || mobilePage >= pagination.totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = mobilePage + 1;
      const res = await fetch(buildQuery(nextPage, pageSize), { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load more");
      const nextRows: AdminRestaurant[] = json.restaurants || [];
      setMobileItems((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...nextRows.filter((x) => !seen.has(x.id))];
      });
      setMobilePage(nextPage);
    } catch {
      // User can tap Load more again
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, mobilePage, pagination.totalPages, buildQuery, pageSize]);

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setSubFilter("ALL");
    setOnboardingFilter("ALL");
    setSort("newest");
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Restaurants ({pagination.totalCount.toLocaleString("en-IN")})
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Server-paginated directory with URL-synced filters, desktop page sizes, and mobile infinite scroll.
          </p>
        </div>
      </div>

      <DataTableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search restaurant, slug, city, or owner..."
        onRefresh={() => void load()}
        refreshing={loading}
        exportHref="/api/admin/billing/export?type=subscriptions"
        exportLabel="Export CSV"
        filters={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <select
              aria-label="Filter by restaurant status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs font-medium text-[#18181B]"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="INACTIVE">Inactive</option>
            </select>

            <select
              aria-label="Filter by subscription status"
              value={subFilter}
              onChange={(e) => setSubFilter(e.target.value)}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs font-medium text-[#18181B]"
            >
              <option value="ALL">All subscriptions</option>
              <option value="ACTIVE">Paying (Active)</option>
              <option value="TRIALING">Trialing</option>
              <option value="EXPIRED">Expired</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              aria-label="Filter by onboarding readiness"
              value={onboardingFilter}
              onChange={(e) => setOnboardingFilter(e.target.value)}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs font-medium text-[#18181B]"
            >
              <option value="ALL">All menus</option>
              <option value="PUBLISHED">Usable live</option>
              <option value="DRAFT">Draft</option>
              <option value="ZERO_DISHES">0 dishes</option>
            </select>

            <select
              aria-label="Sort restaurants"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs font-medium text-[#18181B]"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name A–Z</option>
              <option value="orders">Most orders</option>
            </select>
          </div>
        }
      />

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={() => void load()} />
      ) : restaurants.length === 0 ? (
        <DataTableEmptyState
          title="No restaurants match the selected filters"
          description="Try clearing your search or switching subscription and onboarding filters."
          onResetFilters={resetFilters}
        />
      ) : (
        <>
          {/* Mobile Infinite Scroll Cards (< lg) */}
          <div className="space-y-3 lg:hidden">
            {mobileItems.map((r) => {
              const owner =
                r.memberships.find((m) => m.role === "OWNER")?.user ?? r.memberships[0]?.user;
              const trialDays = getTrialDaysRemaining(r.subscription?.trialEndsAt);
              return (
                <Card key={r.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/restaurants/${r.id}`}
                          className="block truncate text-sm font-bold text-[#18181B] hover:text-[#E15A2B]"
                        >
                          {r.name}
                        </Link>
                        <p className="truncate font-mono text-xs text-[#78716C]">/menu/{r.slug}</p>
                        {owner && (
                          <p className="mt-0.5 truncate text-xs text-[#57534E]">
                            {owner.name} · {owner.email}
                          </p>
                        )}
                      </div>
                      <Badge
                        variant={
                          r.status === "ACTIVE"
                            ? "success"
                            : r.status === "SUSPENDED"
                              ? "destructive"
                              : "secondary"
                        }
                        className="shrink-0"
                      >
                        {r.status}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-xs text-[#57534E]">
                      <span>
                        {r.subscription?.plan.name || "No plan"} · {r.subscription?.status || "N/A"}
                        {r.subscription?.status === "TRIALING" && trialDays !== null ? ` (${trialDays}d)` : ""}
                      </span>
                      <span className="font-semibold tabular-nums text-[#18181B]">
                        {r._count.menuItems} dishes · {r._count.tables} tables · {r._count.orders} orders
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button size="sm" variant="outline" asChild className="flex-1">
                        <Link href={`/admin/restaurants/${r.id}`}>
                          Inspect Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/menu/${r.slug}`} target="_blank" aria-label={`Open ${r.name} public menu`}>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            <InfiniteScrollSentinel
              hasMore={mobilePage < pagination.totalPages}
              isLoading={loadingMore}
              onLoadMore={handleLoadMoreMobile}
              loadedCount={mobileItems.length}
              totalCount={pagination.totalCount}
              itemLabel="restaurants"
            />
          </div>

          {/* Desktop Enterprise Table + Shared Pagination (lg+) */}
          <Card className="hidden overflow-hidden lg:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAF8F5]">
                    <TableHead>Restaurant &amp; Owner</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Subscription</TableHead>
                    <TableHead>Menu</TableHead>
                    <TableHead className="text-right">Tables / Orders</TableHead>
                    <TableHead className="text-right">Last Activity</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {restaurants.map((r) => {
                    const owner =
                      r.memberships.find((m) => m.role === "OWNER")?.user ?? r.memberships[0]?.user;
                    const trialDays = getTrialDaysRemaining(r.subscription?.trialEndsAt);
                    const usable = r.isPublished && r._count.menuItems > 0;

                    return (
                      <TableRow key={r.id} className="hover:bg-[#FAF8F5]/60">
                        <TableCell>
                          <Link
                            href={`/admin/restaurants/${r.id}`}
                            className="font-semibold text-[#18181B] hover:text-[#E15A2B]"
                          >
                            {r.name}
                          </Link>
                          <p className="text-xs text-[#78716C]">
                            {owner ? `${owner.name} (${owner.email})` : "No owner"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              r.status === "ACTIVE"
                                ? "success"
                                : r.status === "SUSPENDED"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {r.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="text-xs font-semibold text-[#18181B]">
                            {r.subscription?.plan.name || "None"}
                          </p>
                          <p className="text-xs text-[#78716C]">
                            {r.subscription?.status || "N/A"}
                            {r.subscription?.status === "TRIALING" && trialDays !== null
                              ? ` · ${trialDays}d left`
                              : ""}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={usable ? "success" : "secondary"}>
                            {usable
                              ? `Live (${r._count.menuItems})`
                              : r._count.menuItems === 0
                                ? "0 dishes"
                                : `Draft (${r._count.menuItems})`}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs font-medium tabular-nums text-[#57534E]">
                          {r._count.tables} / {r._count.orders}
                        </TableCell>
                        <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                          {new Date(r.lastActivityAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/admin/restaurants/${r.id}`}>Manage</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <DataTablePagination
                page={pagination.page}
                pageSize={pageSize}
                totalCount={pagination.totalCount}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function AdminRestaurantsPage() {
  return (
    <React.Suspense fallback={<DataTableSkeleton />}>
      <AdminRestaurantsDirectoryInner />
    </React.Suspense>
  );
}
