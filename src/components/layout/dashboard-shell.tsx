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
  BarChart3,
  Settings,
  ShieldCheck,
  Building2,
  CreditCard,
  ShoppingBag,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  NotificationCenter,
  NotificationProvider,
} from "@/components/notifications/notification-center";
import {
  RestaurantProvider,
  type ActiveRestaurantMeta,
} from "@/components/layout/restaurant-context";
import { invalidateCache } from "@/lib/client-cache";
import { AuthTransitionOverlay } from "@/components/ui/auth-loader";

const ICONS = {
  LayoutDashboard,
  Store,
  FolderTree,
  UtensilsCrossed,
  Table2,
  Palette,
  BarChart3,
  Settings,
  ShieldCheck,
  Building2,
  CreditCard,
  ShoppingBag,
} as const;

export type NavIconName = keyof typeof ICONS;

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

interface DashboardShellProps {
  brandTitle: string;
  brandBadge?: string;
  navItems: NavItem[];
  userName: string;
  userEmail: string;
  publicMenuUrl?: string | null;
  enableNotifications?: boolean;
  restaurantMeta?: ActiveRestaurantMeta | null;
  children: React.ReactNode;
}

export function DashboardShell({
  brandTitle,
  brandBadge,
  navItems,
  userName,
  userEmail,
  publicMenuUrl,
  enableNotifications = true,
  restaurantMeta = null,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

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

  const handleSignOut = React.useCallback(() => {
    setSigningOut(true);
    setMobileSheetOpen(false);
    invalidateCache();
    signOut({ callbackUrl: "/login" });
  }, []);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Top Brand Header */}
      <div className="flex h-18 items-center justify-between border-b border-stone-100 px-5">
        <Link href={navItems[0]?.href || "/"} className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E15A2B] text-white font-black text-sm shadow-2xs">
            {initialChar}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-stone-900 leading-tight">{brandTitle}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                {brandBadge || "Active Menu"}
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-4">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive =
            item.href === "/dashboard" || item.href === "/admin"
              ? pathname === item.href
              : pathname.startsWith(item.href);

          const isOrders = item.href === "/dashboard/orders";

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer",
                isActive
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    isActive
                      ? "text-[#E15A2B]"
                      : "text-stone-400 group-hover:text-stone-700"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </div>

              {isOrders && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wider tabular-nums",
                    liveOrdersCount > 0
                      ? isActive
                        ? "bg-[#E15A2B] text-white"
                        : "bg-[#E15A2B] text-white"
                      : isActive
                        ? "bg-white/15 text-stone-200"
                        : "bg-stone-100 text-stone-500"
                  )}
                >
                  {liveOrdersCount > 0 ? `${liveOrdersCount} Live` : "0"}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Footer Section */}
      <div className="border-t border-stone-100 p-4 space-y-3 bg-[#FAF8F5]/60">
        {publicMenuUrl && (
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-between bg-white border-stone-200 text-xs font-bold text-stone-800 shadow-2xs hover:bg-stone-50 hover:text-[#E15A2B]"
            asChild
          >
            <Link href={publicMenuUrl} target="_blank">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Open Guest Menu
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
            </Link>
          </Button>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-800">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-stone-900">{userName}</p>
              <p className="truncate text-[11px] text-stone-400">{userEmail}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
            title="Sign out"
            disabled={signingOut}
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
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

      <div className="min-h-[100dvh] bg-[#FAF8F5] lg:flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-stone-200/90 bg-white">
          {sidebarContent}
        </aside>

        {/* Native Mobile App "More" Bottom Sheet (Thumb-First) */}
        {mobileSheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-stone-950/45 backdrop-blur-[2px] animate-in fade-in duration-150"
              onClick={() => setMobileSheetOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="More navigation options"
              className="fixed inset-x-0 bottom-0 z-50 max-h-[86dvh] overflow-y-auto rounded-t-3xl border-t border-stone-200 bg-[#FAF8F5] px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl animate-in slide-in-from-bottom duration-200"
            >
              {/* Drag Handle */}
              <div className="flex justify-center pb-3">
                <span className="h-1 w-10 rounded-full bg-stone-300" />
              </div>

              {/* Account & Restaurant Header Card */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white p-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E15A2B] text-white font-black text-sm">
                    {initialChar}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-stone-900">
                      {brandTitle}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {userName} · {userEmail}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-600 active:scale-95 cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 2-Column Native App Navigation Grid */}
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {navItems.map((item) => {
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
                        "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.97]",
                        isActive
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-200/80 bg-white text-stone-800 hover:bg-stone-50"
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                          isActive
                            ? "bg-white/15 text-[#E15A2B]"
                            : "bg-stone-100 text-stone-600"
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <span className="text-xs font-bold leading-tight line-clamp-2">
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {/* Quick Actions Footer */}
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {publicMenuUrl && (
                  <Link
                    href={publicMenuUrl}
                    target="_blank"
                    onClick={() => setMobileSheetOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white py-3 px-3 text-xs font-bold text-stone-800 active:scale-[0.98]"
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Live Menu</span>
                    <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
                  </Link>
                )}

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50/70 py-3 px-3 text-xs font-bold text-red-700 active:scale-[0.98] cursor-pointer",
                    !publicMenuUrl && "col-span-2"
                  )}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
          {/* Desktop Top Header Bar */}
          <header className="sticky top-0 z-20 hidden lg:flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/85 backdrop-blur-md px-8">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50/80 px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <span className="text-xs font-bold text-stone-700">
                  {enableNotifications ? "Kitchen & QR Active" : "Platform Console"}
                </span>
              </div>
              {enableNotifications && (
                <span className="text-xs font-medium text-stone-400">
                  • Real-Time Desk Bell Notifications
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {publicMenuUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl border-stone-200 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 hover:text-[#E15A2B] cursor-pointer"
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

              {enableNotifications && <NotificationCenter />}
            </div>
          </header>

          {/* Native Mobile App Top Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/80 bg-white/95 backdrop-blur-xl px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E15A2B] text-white font-black text-xs shadow-2xs active:scale-95 transition-transform cursor-pointer"
                aria-label="Open workspace menu"
              >
                {initialChar}
              </button>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-extrabold tracking-tight text-stone-950 leading-tight">
                  {activeNavItem?.label || brandTitle}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <p className="truncate text-[11px] font-medium text-stone-500 leading-none">
                    {brandTitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {enableNotifications && <NotificationCenter />}
              {publicMenuUrl && (
                <Link
                  href={publicMenuUrl}
                  target="_blank"
                  title="Open Live Guest Menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200/90 bg-white text-stone-600 active:scale-95 transition-transform"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
              )}
            </div>
          </header>

          <main className="flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-28 lg:p-8 lg:pb-8">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>

          {/* Native-App-Style Mobile Bottom Tab Bar */}
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/85 bg-white/95 backdrop-blur-xl lg:hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div
              className={cn(
                "grid h-[64px] items-center px-1.5",
                primaryBottomItems.length === 3 ? "grid-cols-4" : "grid-cols-5"
              )}
            >
              {primaryBottomItems.map((item) => {
                const Icon = ICONS[item.icon];
                const isActive =
                  item.href === "/dashboard" || item.href === "/admin"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                const shortLabel =
                  item.label === "Dashboard"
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
                    className={cn(
                      "flex flex-col items-center justify-center gap-0.5 py-1 text-[10.5px] font-bold transition-transform active:scale-95",
                      isActive ? "text-[#E15A2B]" : "text-stone-500"
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                        isActive ? "bg-[#E15A2B]/12 text-[#E15A2B]" : "bg-transparent"
                      )}
                    >
                      <Icon className="h-[19px] w-[19px]" />
                      {item.href === "/dashboard/orders" && liveOrdersCount > 0 && (
                        <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E15A2B] px-1 text-[9px] font-extrabold text-white tabular-nums">
                          {liveOrdersCount > 99 ? "99+" : liveOrdersCount}
                        </span>
                      )}
                    </span>
                    <span className="truncate max-w-[64px] leading-tight">
                      {shortLabel}
                    </span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-1 text-[10.5px] font-bold transition-transform active:scale-95 cursor-pointer",
                  mobileSheetOpen ? "text-[#E15A2B]" : "text-stone-500"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    mobileSheetOpen ? "bg-[#E15A2B]/12 text-[#E15A2B]" : "bg-transparent"
                  )}
                >
                  <Menu className="h-[19px] w-[19px]" />
                </span>
                <span className="leading-tight">More</span>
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
