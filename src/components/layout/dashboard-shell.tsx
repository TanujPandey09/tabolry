"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Menu,
  X,
  LogOut,
  ExternalLink,
  LayoutDashboard,
  Store,
  FolderTree,
  UtensilsCrossed,
  Table2,
  Palette,
  PanelLeft,
  BarChart3,
  BookOpen,
  Settings,
  ShieldCheck,
  Building2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Info,
  Mail,
  Shield,
  ShoppingBag,
  Users,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  NotificationCenter,
  NotificationProvider,
} from "@/components/notifications/notification-center";
import { AdminNotificationBell } from "@/components/admin/admin-notification-bell";
import {
  RestaurantProvider,
  type ActiveRestaurantMeta,
} from "@/components/layout/restaurant-context";
import { invalidateCache } from "@/lib/client-cache";
import { AuthTransitionOverlay } from "@/components/ui/auth-loader";
import { SidebarTooltip } from "@/components/ui/sidebar-tooltip";
import { DashboardTour, triggerDashboardTour } from "@/components/onboarding/dashboard-tour";
import {
  PwaInstallBanner,
  PwaInstallButton,
  PwaInstallMenuRow,
} from "@/components/pwa/pwa-manager";

const ICONS = {
  LayoutDashboard,
  Store,
  FolderTree,
  UtensilsCrossed,
  Table2,
  Palette,
  PanelLeft,
  BarChart3,
  BookOpen,
  Settings,
  ShieldCheck,
  Building2,
  CreditCard,
  Info,
  Mail,
  Shield,
  ShoppingBag,
  Users,
} as const;

export type NavIconName = keyof typeof ICONS;

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
  group?: string;
}

interface DashboardShellProps {
  brandTitle: string;
  brandBadge?: string;
  brandLogoUrl?: string | null;
  orderingEnabled?: boolean;
  navItems: NavItem[];
  userName: string;
  userEmail: string;
  publicMenuUrl?: string | null;
  enableNotifications?: boolean;
  restaurantMeta?: ActiveRestaurantMeta | null;
  contentWidth?: "narrow" | "default" | "wide" | "full";
  children: React.ReactNode;
}

export function DashboardShell({
  brandTitle,
  brandBadge,
  brandLogoUrl = null,
  orderingEnabled = true,
  navItems,
  userName,
  userEmail,
  publicMenuUrl,
  enableNotifications = true,
  restaurantMeta = null,
  contentWidth,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [collapsedGroups, setCollapsedGroups] = React.useState<Set<string>>(new Set());
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  React.useEffect(() => {
    try {
      if (localStorage.getItem("tablory_sidebar_collapsed") === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // ignore storage access errors
    }
  }, []);

  const toggleSidebarCollapsed = React.useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tablory_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore storage access errors
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        if ((e.target as HTMLElement | null)?.isContentEditable) return;
        e.preventDefault();
        toggleSidebarCollapsed();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleSidebarCollapsed]);

  const toggleGroup = React.useCallback((groupName: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) next.delete(groupName);
      else next.add(groupName);
      return next;
    });
  }, []);

  // Close mobile sheet on Escape and lock background scroll while open
  React.useEffect(() => {
    if (!mobileSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSheetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileSheetOpen]);

  const initialChar = brandTitle ? brandTitle.charAt(0).toUpperCase() : "T";
  const hasOrdersNav = React.useMemo(
    () => navItems.some((item) => item.href === "/dashboard/orders"),
    [navItems]
  );
  const [liveOrdersCount, setLiveOrdersCount] = React.useState<number>(0);

  React.useEffect(() => {
    if (!hasOrdersNav) return;
    let cancelled = false;

    const loadLiveCount = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/restaurants/current?include=stats", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        const count = Number(data?.stats?.activeOrdersCount ?? 0);
        if (!cancelled && Number.isFinite(count)) {
          setLiveOrdersCount(count);
        }
      } catch {
        // silent background retry
      }
    };

    void loadLiveCount();
    const interval = setInterval(loadLiveCount, 15000);
    const onOrdersUpdated = (event: Event) => {
      const custom = event as CustomEvent<{ activeCount?: number }>;
      if (typeof custom.detail?.activeCount === "number") {
        setLiveOrdersCount(custom.detail.activeCount);
      } else {
        void loadLiveCount();
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadLiveCount();
    };
    window.addEventListener("tablory:orders-updated", onOrdersUpdated);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("tablory:orders-updated", onOrdersUpdated);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hasOrdersNav]);

  const activeNavItem = React.useMemo(() => {
    return (
      navItems.find((item) =>
        item.href === "/dashboard" || item.href === "/admin"
          ? pathname === item.href
          : pathname.startsWith(item.href)
      ) ?? navItems[0]
    );
  }, [navItems, pathname]);

  const primaryBottomItems = React.useMemo(() => {
    return navItems
      .filter((item) =>
        [
          "/dashboard",
          "/dashboard/orders",
          "/dashboard/menu",
          "/dashboard/tables",
          "/admin",
          "/admin/restaurants",
          "/admin/plans",
        ].includes(item.href)
      )
      .slice(0, 4);
  }, [navItems]);

  const primaryBottomHrefs = React.useMemo(
    () => new Set(primaryBottomItems.map((i) => i.href)),
    [primaryBottomItems]
  );

  // Secondary routes for the grouped "More" sheet (avoids repeating bottom-bar destinations)
  const secondaryMoreGroups = React.useMemo(() => {
    const secondary = navItems.filter((item) => !primaryBottomHrefs.has(item.href));
    if (secondary.length === 0) return [];

    const byHref = new Map(secondary.map((item) => [item.href, item]));
    const used = new Set<string>();
    const pick = (hrefs: string[]) =>
      hrefs
        .map((h) => byHref.get(h))
        .filter((item): item is NavItem => {
          if (!item) return false;
          used.add(item.href);
          return true;
        });

    const groups: Array<{ title: string; items: NavItem[] }> = [
      {
        title: "Menu & Service",
        items: pick(["/dashboard/categories", "/dashboard/appearance"]),
      },
      {
        title: "Insights",
        items: pick(["/dashboard/analytics"]),
      },
      {
        title: "Management",
        items: pick(["/dashboard/profile", "/dashboard/billing", "/dashboard/settings"]),
      },
    ].filter((g) => g.items.length > 0);

    const remaining = secondary.filter((item) => !used.has(item.href));
    if (remaining.length > 0) {
      groups.push({ title: "Workspace", items: remaining });
    }
    return groups;
  }, [navItems, primaryBottomHrefs]);

  const resolvedContentWidth = React.useMemo(() => {
    if (contentWidth) return contentWidth;
    if (
      pathname.startsWith("/dashboard/orders") ||
      pathname.startsWith("/dashboard/tables") ||
      pathname.startsWith("/dashboard/analytics")
    ) {
      return "wide";
    }
    return "default";
  }, [contentWidth, pathname]);

  const contentMaxWidthClass =
    resolvedContentWidth === "full"
      ? "max-w-none"
      : resolvedContentWidth === "wide"
        ? "max-w-[var(--container-app-wide)]"
        : resolvedContentWidth === "narrow"
          ? "max-w-[var(--container-app-narrow)]"
          : "max-w-[var(--container-app)]";

  const isMoreRouteActive = React.useMemo(() => {
    if (!activeNavItem) return false;
    return !primaryBottomHrefs.has(activeNavItem.href);
  }, [activeNavItem, primaryBottomHrefs]);

  const closeSheetBtnRef = React.useRef<HTMLButtonElement | null>(null);
  React.useEffect(() => {
    if (mobileSheetOpen) {
      // Focus close button on open for keyboard & screen reader accessibility
      requestAnimationFrame(() => closeSheetBtnRef.current?.focus());
    }
  }, [mobileSheetOpen]);

  const handleSignOut = React.useCallback(() => {
    setSigningOut(true);
    setMobileSheetOpen(false);
    invalidateCache();
    signOut({ callbackUrl: "/login" });
  }, []);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Top Brand Header — Adaptive Full Logo vs Centered Icon Mark */}
      <div
        className={cn(
          "flex h-[64px] shrink-0 items-center border-b border-[#E7E2DD]",
          sidebarCollapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
        )}
      >
        <SidebarTooltip
          enabled={sidebarCollapsed}
          label={brandTitle}
          secondary={brandBadge}
        >
          <Link
            href={navItems[0]?.href || "/"}
            title={brandTitle}
            className={cn(
              "flex min-w-0 items-center",
              sidebarCollapsed ? "justify-center" : "gap-3"
            )}
          >
            {brandLogoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={brandLogoUrl}
                alt={brandTitle}
                className="h-9 w-9 shrink-0 rounded-lg border border-[#E7E2DD] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E15A2B] text-sm font-bold text-white shadow-[0_1px_2px_rgba(225,90,43,0.3)]">
                {initialChar}
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-[#18181B]">
                  {brandTitle}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#78716C]">
                  {brandBadge || "Restaurant"}
                </p>
              </div>
            )}
          </Link>
        </SidebarTooltip>

        {!sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title="Collapse sidebar (Ctrl+B)"
            aria-label="Collapse sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[#78716C] transition-colors hover:bg-[#FAF8F5] hover:text-[#18181B] cursor-pointer"
          >
            <PanelLeft className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      {/* Grouped Navigation Links */}
      <nav
        aria-label="Workspace navigation"
        className={cn(
          "flex-1 overflow-y-auto py-4",
          sidebarCollapsed ? "space-y-2 px-2" : "space-y-5 px-3"
        )}
      >
        {Array.from(
          navItems.reduce((acc, item) => {
            const key = item.group || "Workspace";
            const list = acc.get(key) ?? [];
            list.push(item);
            acc.set(key, list);
            return acc;
          }, new Map<string, NavItem[]>())
        ).map(([groupName, groupItems], groupIdx) => {
          const isCollapsed = !sidebarCollapsed && collapsedGroups.has(groupName);
          return (
            <div key={groupName} className="space-y-1">
              {sidebarCollapsed ? (
                groupIdx > 0 ? (
                  <div
                    role="separator"
                    aria-hidden="true"
                    className="mx-2 my-2 h-px bg-[#E7E2DD]"
                  />
                ) : null
              ) : (
                <button
                  type="button"
                  onClick={() => toggleGroup(groupName)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center justify-between rounded-[var(--radius-control)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#78716C] hover:text-[#18181B] cursor-pointer"
                >
                  <span>{groupName}</span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-150",
                      isCollapsed && "-rotate-90"
                    )}
                  />
                </button>
              )}

              {!isCollapsed &&
                groupItems.map((item) => {
                  const Icon = ICONS[item.icon] ?? LayoutDashboard;
                  const isActive =
                    item.href === "/dashboard" || item.href === "/admin"
                      ? pathname === item.href
                      : pathname.startsWith(item.href);

                  const isOrders = item.href === "/dashboard/orders";
                  const showOrdersBadge = isOrders && orderingEnabled && liveOrdersCount > 0;

                  return (
                    <SidebarTooltip
                      key={item.href}
                      enabled={sidebarCollapsed}
                      label={item.label}
                      secondary={showOrdersBadge ? String(liveOrdersCount) : undefined}
                    >
                      <Link
                        href={item.href}
                        data-tour-href={item.href}
                        aria-label={sidebarCollapsed ? item.label : undefined}
                        className={cn(
                          "group relative flex items-center rounded-[var(--radius-control)] text-sm font-medium transition-colors cursor-pointer",
                          sidebarCollapsed
                            ? "h-10 w-10 justify-center"
                            : "h-10 w-full justify-between px-3",
                          isActive
                            ? "bg-[#FDF0E9] font-semibold text-[#C94A1E]"
                            : "text-[#57534E] hover:bg-[#FAF8F5] hover:text-[#18181B]"
                        )}
                      >
                        <div
                          className={cn(
                            "flex min-w-0 items-center",
                            sidebarCollapsed ? "justify-center" : "gap-3"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-5 w-5 shrink-0 transition-colors",
                              isActive
                                ? "text-[#E15A2B]"
                                : "text-[#78716C] group-hover:text-[#18181B]"
                            )}
                          />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </div>

                        {showOrdersBadge &&
                          (sidebarCollapsed ? (
                            <span
                              aria-hidden="true"
                              className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E15A2B] ring-2 ring-white"
                            />
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-[#E15A2B] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                              {liveOrdersCount}
                            </span>
                          ))}
                      </Link>
                    </SidebarTooltip>
                  );
                })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Footer Section */}
      <div
        className={cn(
          "border-t border-[#E7E2DD] bg-[#FAF8F5]/70",
          sidebarCollapsed ? "flex flex-col items-center gap-2 px-2 py-3" : "space-y-2.5 p-3.5"
        )}
      >
        {publicMenuUrl &&
          (sidebarCollapsed ? (
            <SidebarTooltip enabled label="Open Guest Menu">
              <Link
                href={publicMenuUrl}
                target="_blank"
                aria-label="Open Guest Menu"
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[#E7E2DD] bg-white text-[#57534E] transition-colors hover:border-stone-300 hover:text-[#C94A1E]"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
            </SidebarTooltip>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-9 w-full justify-between border-[#E7E2DD] bg-white text-xs font-semibold text-[#18181B] hover:border-stone-300 hover:bg-[#FAF8F5] hover:text-[#C94A1E]"
              asChild
            >
              <Link href={publicMenuUrl} target="_blank">
                <span>Open Guest Menu</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#78716C]" />
              </Link>
            </Button>
          ))}

        {enableNotifications &&
          (sidebarCollapsed ? (
            <SidebarTooltip enabled label="Quick Product Tour">
              <button
                type="button"
                aria-label="Quick Product Tour"
                onClick={triggerDashboardTour}
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-[#57534E] transition-colors hover:bg-white hover:text-[#C94A1E] cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
              </button>
            </SidebarTooltip>
          ) : (
            <button
              type="button"
              onClick={triggerDashboardTour}
              className="flex h-8 w-full items-center justify-between rounded-lg px-2 text-xs font-medium text-[#57534E] transition-colors hover:bg-white hover:text-[#C94A1E] cursor-pointer"
            >
              <span>Quick Product Tour</span>
              <span className="text-[10px] font-semibold text-[#C94A1E]">5 steps</span>
            </button>
          ))}

        {sidebarCollapsed ? (
          <SidebarTooltip enabled label="Help & Support">
            <Link
              href="/contact"
              aria-label="Help & Support"
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-[#57534E] transition-colors hover:bg-white hover:text-[#18181B]"
            >
              <Info className="h-4 w-4" />
            </Link>
          </SidebarTooltip>
        ) : (
          <Link
            href="/contact"
            className="flex h-8 items-center justify-between rounded-lg px-2 text-xs font-medium text-[#57534E] transition-colors hover:bg-white hover:text-[#18181B]"
          >
            <span>Help &amp; Support</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#78716C]" />
          </Link>
        )}

        {sidebarCollapsed ? (
          <div className="flex w-full flex-col items-center gap-2 border-t border-[#E7E2DD] pt-2.5">
            <SidebarTooltip enabled label={`${userName} · ${userEmail}`}>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E7E2DD] text-xs font-bold text-[#18181B] select-none">
                {userName.charAt(0).toUpperCase()}
              </div>
            </SidebarTooltip>
            <SidebarTooltip enabled label="Sign out">
              <button
                type="button"
                aria-label="Sign out"
                disabled={signingOut}
                onClick={handleSignOut}
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-[#57534E] transition-colors hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </SidebarTooltip>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 border-t border-[#E7E2DD] pt-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E7E2DD] text-xs font-bold text-[#18181B]">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#18181B]">{userName}</p>
                <p className="truncate text-[11px] text-[#78716C]">{userEmail}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 shrink-0 gap-1.5 px-2 text-xs font-medium text-[#57534E] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
              aria-label="Sign out"
              disabled={signingOut}
              onClick={handleSignOut}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  const shellBody = (
    <RestaurantProvider value={restaurantMeta}>
      <AuthTransitionOverlay
        open={signingOut}
        title="Signing you out"
        description="Securing and clearing your session..."
      />

      <DashboardTour enabled={enableNotifications} />

      <div className="min-h-[100dvh] bg-[#FAF8F5] lg:flex">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-[var(--z-header)] lg:flex lg:flex-col border-r border-stone-200/90 bg-white transition-[width] duration-200 ease-out",
            sidebarCollapsed ? "lg:w-[68px]" : "lg:w-64"
          )}
        >
          {sidebarContent}
        </aside>

        {/* Native Mobile App "More" Grouped Navigation Sheet */}
        {mobileSheetOpen && (
          <div className="fixed inset-0 z-[var(--z-sheet)] lg:hidden">
            <div
              className="fixed inset-0 bg-[#18181B]/45 backdrop-blur-[2px] animate-in fade-in duration-150"
              onClick={() => setMobileSheetOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="More navigation"
              className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[86dvh] flex-col rounded-t-2xl border-t border-[#E7E2DD] bg-[#FAF8F5] shadow-2xl animate-in slide-in-from-bottom duration-200"
            >
              {/* Drag Handle + Compact Restaurant & Account Header */}
              <div className="shrink-0 px-4 pt-2.5 pb-3 border-b border-[#E7E2DD] bg-white rounded-t-2xl">
                <div className="flex justify-center pb-2.5">
                  <span className="h-1 w-9 rounded-full bg-stone-300" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {brandLogoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={brandLogoUrl}
                        alt={brandTitle}
                        className="h-10 w-10 shrink-0 rounded-xl border border-[#E7E2DD] object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E15A2B] text-sm font-bold text-white">
                        {initialChar}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#18181B]">
                        {brandTitle}
                      </p>
                      <p className="truncate text-xs text-[#78716C]">
                        {userName} · {userEmail}
                      </p>
                    </div>
                  </div>
                  <button
                    ref={closeSheetBtnRef}
                    type="button"
                    onClick={() => setMobileSheetOpen(false)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAF8F5] active:scale-95 cursor-pointer"
                    aria-label="Close navigation menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Grouped Navigation List */}
              <div className="flex-1 overflow-y-auto px-3 min-[360px]:px-4 py-4 pb-[max(1.25rem,var(--safe-bottom))] space-y-5">
                {secondaryMoreGroups.map((group) => (
                  <div key={group.title} className="space-y-1.5">
                    <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#78716C]">
                      {group.title}
                    </p>
                    <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white divide-y divide-[#E7E2DD]">
                      {group.items.map((item) => {
                        const Icon = ICONS[item.icon];
                        const isActive =
                          item.href === "/dashboard" || item.href === "/admin"
                            ? pathname === item.href
                            : pathname.startsWith(item.href);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileSheetOpen(false)}
                            className={cn(
                              "flex min-h-[48px] items-center justify-between gap-3 px-3.5 py-2.5 text-sm transition-colors active:bg-[#FAF8F5]",
                              isActive
                                ? "bg-[#FDF0E9] font-semibold text-[#C94A1E]"
                                : "font-medium text-[#18181B]"
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <Icon
                                className={cn(
                                  "h-5 w-5 shrink-0",
                                  isActive ? "text-[#E15A2B]" : "text-[#78716C]"
                                )}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            <ChevronRight
                              className={cn(
                                "h-4 w-4 shrink-0",
                                isActive ? "text-[#E15A2B]" : "text-stone-400"
                              )}
                            />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Support & Account Group */}
                <div className="space-y-1.5">
                  <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#78716C]">
                    Support
                  </p>
                  <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white divide-y divide-[#E7E2DD]">
                    <Link
                      href="/contact"
                      onClick={() => setMobileSheetOpen(false)}
                      className="flex min-h-[48px] items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium text-[#18181B] active:bg-[#FAF8F5]"
                    >
                      <span className="flex items-center gap-3">
                        <Info className="h-5 w-5 shrink-0 text-[#78716C]" />
                        <span>Help &amp; Support</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
                    </Link>

                    {publicMenuUrl && (
                      <Link
                        href={publicMenuUrl}
                        target="_blank"
                        onClick={() => setMobileSheetOpen(false)}
                        className="flex min-h-[48px] items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium text-[#18181B] active:bg-[#FAF8F5]"
                      >
                        <span className="flex items-center gap-3">
                          <ExternalLink className="h-5 w-5 shrink-0 text-[#78716C]" />
                          <span>Open Guest Menu</span>
                        </span>
                        <span className="text-xs font-medium text-[#059669]">Live</span>
                      </Link>
                    )}

                    <PwaInstallMenuRow onDone={() => setMobileSheetOpen(false)} />

                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={handleSignOut}
                      className="flex min-h-[48px] w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm font-medium text-[#DC2626] active:bg-red-50/70 cursor-pointer"
                    >
                      <LogOut className="h-5 w-5 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-out",
            sidebarCollapsed ? "lg:pl-[68px]" : "lg:pl-64"
          )}
        >
          {/* Desktop Top Header Bar */}
          <header className="sticky top-0 z-[var(--z-header)] hidden lg:flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/85 backdrop-blur-md px-8">
            <div className="flex items-center gap-3 min-w-0">
              {sidebarCollapsed && (
                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  title="Expand sidebar (Ctrl+B)"
                  aria-label="Expand sidebar"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[#57534E] transition-colors hover:bg-[#FAF8F5] hover:text-[#18181B] cursor-pointer"
                >
                  <PanelLeft className="h-[18px] w-[18px]" />
                </button>
              )}
              {enableNotifications ? (
                <>
                  <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50/80 px-3 py-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    <span className="text-xs font-bold text-stone-700">
                      Kitchen &amp; QR Active
                    </span>
                  </div>
                  <span className="text-xs font-medium text-stone-400">
                    • Real-Time Desk Bell Notifications
                  </span>
                </>
              ) : (
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-[#78716C]">
                  <Link href="/admin" className="hover:text-[#18181B]">
                    {brandTitle}
                  </Link>
                  {activeNavItem && (
                    <>
                      <ChevronRight className="h-3.5 w-3.5 text-stone-400" />
                      <span className="font-semibold text-[#18181B]">{activeNavItem.label}</span>
                    </>
                  )}
                </nav>
              )}
            </div>

            <div className="flex items-center gap-3">
              <PwaInstallButton />
              {publicMenuUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 hover:text-[#E15A2B] cursor-pointer"
                  asChild
                >
                  <Link href={publicMenuUrl} target="_blank">
                    <span className="flex items-center gap-1.5">
                      <span>Live Menu</span>
                      <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
                    </span>
                  </Link>
                </Button>
              )}

              {enableNotifications ? <NotificationCenter /> : <AdminNotificationBell />}
            </div>
          </header>

          {/* Native Mobile App Top Bar */}
          <header className="sticky top-0 z-[var(--z-header)] flex min-h-[var(--dashboard-mobile-header-height)] items-center justify-between gap-2 border-b border-[#E7E2DD] bg-white/95 backdrop-blur-xl px-3 min-[360px]:px-4 pt-[max(0.5rem,var(--safe-top))] pb-2 lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href={navItems[0]?.href || "/dashboard"}
                className="-ml-1 flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] shrink-0 items-center justify-center rounded-xl active:scale-95 transition-transform"
                aria-label={`${brandTitle} home`}
              >
                <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-[#E15A2B] text-xs font-bold text-white">
                  {brandLogoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={brandLogoUrl}
                      alt={brandTitle}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initialChar
                  )}
                </span>
              </Link>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-[#18181B] leading-tight">
                  {brandTitle}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#78716C] leading-none">
                  {activeNavItem?.label || brandBadge || "Restaurant"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-0.5 min-[360px]:gap-1">
              {enableNotifications ? <NotificationCenter /> : <AdminNotificationBell />}
              {publicMenuUrl && (
                <Link
                  href={publicMenuUrl}
                  target="_blank"
                  aria-label="Open Live Guest Menu"
                  title="Open Live Guest Menu"
                  className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] items-center justify-center rounded-xl text-[#57534E] hover:bg-[#FAF8F5] active:scale-95 transition-transform"
                >
                  <ExternalLink className="h-[18px] w-[18px]" />
                </Link>
              )}
            </div>
          </header>

          <main className="min-w-0 flex-1 px-3 pt-4 pb-[calc(var(--dashboard-mobile-nav-height)+1.25rem)] min-[360px]:px-4 sm:px-6 sm:py-6 sm:pb-[calc(var(--dashboard-mobile-nav-height)+2rem)] lg:p-8 lg:pb-8">
            <div className={cn("mx-auto min-w-0 w-full", contentMaxWidthClass)}>
              <PwaInstallBanner />
              {children}
            </div>
          </main>

          {/* Native-App-Style Mobile Bottom Tab Bar */}
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-[var(--z-nav)] border-t border-[#E7E2DD] bg-white/95 backdrop-blur-xl lg:hidden pb-[var(--safe-bottom)]"
          >
            <div
              className={cn(
                "grid h-[64px] items-center px-0.5 min-[360px]:px-1",
                primaryBottomItems.length === 3 ? "grid-cols-4" : "grid-cols-5"
              )}
            >
              {primaryBottomItems.map((item) => {
                const Icon = ICONS[item.icon] ?? LayoutDashboard;
                const isActive =
                  item.href === "/dashboard" || item.href === "/admin"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                const shortLabel =
                  item.label === "Dashboard" || item.label === "Overview"
                    ? "Home"
                    : item.label === "Live Orders"
                      ? "Orders"
                      : item.label === "Menu Management"
                        ? "Menu"
                        : item.label === "Tables & QR Codes"
                          ? "Tables"
                          : item.label === "Platform Overview"
                            ? "Overview"
                            : item.label === "Subscription Plans"
                              ? "Plans"
                              : item.label;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 py-1 text-[10px] min-[360px]:text-[11px] font-semibold transition-transform active:scale-95",
                      isActive ? "text-[#E15A2B]" : "text-[#78716C]"
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-7 w-full max-w-[40px] min-[360px]:max-w-[48px] items-center justify-center rounded-full transition-colors",
                        isActive ? "bg-[#FDF0E9] text-[#E15A2B]" : "bg-transparent"
                      )}
                    >
                      <Icon className="h-[19px] w-[19px]" />
                      {item.href === "/dashboard/orders" && liveOrdersCount > 0 && (
                        <span className="absolute -top-0.5 right-0.5 min-[360px]:right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E15A2B] px-1 text-[9px] font-bold text-white tabular-nums">
                          {liveOrdersCount > 99 ? "99+" : liveOrdersCount}
                        </span>
                      )}
                    </span>
                    <span className="truncate max-w-full px-0.5 leading-tight">
                      {shortLabel}
                    </span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                aria-expanded={mobileSheetOpen}
                aria-label="More navigation"
                className={cn(
                  "flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 py-1 text-[10px] min-[360px]:text-[11px] font-semibold transition-transform active:scale-95 cursor-pointer",
                  mobileSheetOpen || isMoreRouteActive
                    ? "text-[#E15A2B]"
                    : "text-[#78716C]"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-full max-w-[40px] min-[360px]:max-w-[48px] items-center justify-center rounded-full transition-colors",
                    mobileSheetOpen || isMoreRouteActive
                      ? "bg-[#FDF0E9] text-[#E15A2B]"
                      : "bg-transparent"
                  )}
                >
                  <Menu className="h-[19px] w-[19px]" />
                </span>
                <span className="truncate max-w-full px-0.5 leading-tight">More</span>
              </button>
            </div>
          </nav>
        </div>
      </div>
    </RestaurantProvider>
  );

  if (enableNotifications) {
    return <NotificationProvider>{shellBody}</NotificationProvider>;
  }

  return shellBody;
}
