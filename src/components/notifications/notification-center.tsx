"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell,
  Utensils,
  CreditCard,
  QrCode,
  Clock,
  Volume2,
  VolumeX,
  CheckCheck,
  ExternalLink,
  ShoppingBag,
  X,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { chimeEngine } from "@/lib/audio-chime";
import { cn } from "@/lib/utils";
import type { DashboardNotificationItem } from "@/app/api/notifications/route";

function formatTimeAgo(dateString: string): string {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 30) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

interface NotificationContextValue {
  notifications: DashboardNotificationItem[];
  readIds: Set<string>;
  soundOn: boolean;
  toggleSound: () => void;
  markAllRead: () => void;
  markSingleRead: (id: string) => void;
}

const NotificationContext = React.createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [notifications, setNotifications] = React.useState<DashboardNotificationItem[]>([]);
  const [soundOn, setSoundOn] = React.useState(true);
  const [readIds, setReadIds] = React.useState<Set<string>>(new Set());

  const initialLoadDone = React.useRef(false);
  const knownIdsRef = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    setSoundOn(chimeEngine.isEnabled());
    const unsubscribe = chimeEngine.subscribe(setSoundOn);
    try {
      const storedRead = localStorage.getItem("menuqr_read_notifications");
      if (storedRead) {
        setReadIds(new Set(JSON.parse(storedRead)));
      }
    } catch {
      // ignore storage parse error
    }
    return unsubscribe;
  }, []);

  const fetchNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      const items: DashboardNotificationItem[] = data.notifications || [];

      setNotifications(items);

      if (!initialLoadDone.current) {
        items.forEach((item) => knownIdsRef.current.add(item.id));
        initialLoadDone.current = true;
        return;
      }

      const newItems = items.filter((item) => !knownIdsRef.current.has(item.id));
      if (newItems.length > 0) {
        newItems.forEach((item) => knownIdsRef.current.add(item.id));

        const newest = newItems[0];
        if (newest.type === "NEW_ORDER") {
          chimeEngine.playOrderBell();
          toast.success(
            `New Order from ${newest.tableNumber ? `Table ${newest.tableNumber}` : "Guest"}`,
            {
              id: newest.id,
              description: newest.message,
              action: {
                label: "View in Orders",
                onClick: () => router.push("/dashboard/orders"),
              },
              duration: 8000,
            }
          );
        } else if (newest.type === "PAYMENT_RECEIVED") {
          chimeEngine.playPaymentChime();
          toast.success(`Payment Confirmed: ₹${newest.amount}`, {
            id: newest.id,
            description: newest.message,
            action: {
              label: "View in Orders",
              onClick: () => router.push("/dashboard/orders"),
            },
            duration: 7000,
          });
        } else if (newest.type === "TABLE_SCAN") {
          chimeEngine.playStatusPing();
          toast.info(`Table ${newest.tableNumber} QR Scanned`, {
            id: newest.id,
            description: "Guest browsing digital menu live",
            duration: 4000,
          });
        } else if (newest.type === "ORDER_STATUS") {
          chimeEngine.playStatusPing();
          toast.info(`Order #${newest.orderNumber} ${newest.status}`, {
            id: newest.id,
            description: newest.message,
            duration: 4000,
          });
        }
      }
    } catch {
      // background silent fail
    }
  }, [router]);

  React.useEffect(() => {
    // Initial fetch
    fetchNotifications();

    // Smart polling: Only poll when tab is actively visible and focused
    let interval: NodeJS.Timeout | null = null;

    const startPolling = () => {
      if (interval) clearInterval(interval);
      interval = setInterval(() => {
        if (typeof document !== "undefined" && document.visibilityState === "visible") {
          fetchNotifications();
        }
      }, 15000); // 15s visible-tab polling balances responsiveness and low server load
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchNotifications();
        startPolling();
      } else if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };

    startPolling();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchNotifications]);

  const toggleSound = React.useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      chimeEngine.setEnabled(next);
      toast.info(next ? "Audio alerts enabled" : "Audio alerts muted", {
        id: "audio-toggle",
      });
      return next;
    });
  }, []);

  const markAllRead = React.useCallback(() => {
    const allIds = new Set(notifications.map((n) => n.id));
    setReadIds(allIds);
    try {
      localStorage.setItem("menuqr_read_notifications", JSON.stringify(Array.from(allIds)));
    } catch {
      // ignore
    }
    toast.success("All notifications marked as read", { id: "mark-all-read" });
  }, [notifications]);

  const markSingleRead = React.useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem("menuqr_read_notifications", JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value = React.useMemo(
    () => ({
      notifications,
      readIds,
      soundOn,
      toggleSound,
      markAllRead,
      markSingleRead,
    }),
    [notifications, readIds, soundOn, toggleSound, markAllRead, markSingleRead]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

export function NotificationCenter() {
  const router = useRouter();
  const ctx = React.useContext(NotificationContext);
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [filter, setFilter] = React.useState<"ALL" | "ORDERS" | "PAYMENTS" | "SCANS">("ALL");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mobileSheetRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const notifications = ctx?.notifications ?? [];
  const readIds = ctx?.readIds ?? new Set<string>();
  const soundOn = ctx?.soundOn ?? true;
  const toggleSound = ctx?.toggleSound ?? (() => {});
  const markAllRead = ctx?.markAllRead ?? (() => {});
  const markSingleRead = ctx?.markSingleRead ?? (() => {});

  // Handle click outside to close dropdown / mobile sheet
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target) ?? false;
      const inMobileSheet = mobileSheetRef.current?.contains(target) ?? false;
      if (!inContainer && !inMobileSheet) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  function handleTestSound() {
    chimeEngine.playOrderBell();
    toast.success("Desk Bell Chime Test", {
      id: "desk-bell-test",
      description: "Audio is working and unlocked in your browser",
    });
  }

  const unreadCount = React.useMemo(() => {
    return notifications.filter((n) => !readIds.has(n.id)).length;
  }, [notifications, readIds]);

  const filteredList = React.useMemo(() => {
    if (filter === "ORDERS") return notifications.filter((n) => n.type === "NEW_ORDER");
    if (filter === "PAYMENTS") return notifications.filter((n) => n.type === "PAYMENT_RECEIVED");
    if (filter === "SCANS") return notifications.filter((n) => n.type === "TABLE_SCAN");
    return notifications;
  }, [notifications, filter]);

  // Lock body scroll on mobile bottom sheet & close on Escape
  React.useEffect(() => {
    if (!open) return;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = "hidden";
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      if (isMobile) document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const panelContent = (
    <>
      {/* Mobile Drag Handle */}
      <div className="flex shrink-0 justify-center pt-2.5 pb-1 lg:hidden" aria-hidden="true">
        <span className="h-1 w-9 rounded-full bg-stone-300" />
      </div>

      {/* Header */}
      <div className="shrink-0 border-b border-[#E7E2DD] bg-[#FAF8F5]/80 px-4 pt-2 pb-3 lg:pt-3.5">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E9] text-[#E15A2B]">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-[#18181B] leading-tight">
                Live Activity
              </h3>
              <p className="truncate text-xs text-[#78716C] tabular-nums">
                {unreadCount > 0 ? `${unreadCount} unread alerts` : "All caught up"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {/* Audio Chime Mute/Unmute */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? "Mute audio chimes" : "Enable audio chimes"}
              className={cn(
                "flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] lg:min-h-0 lg:min-w-0 lg:h-8 lg:w-8 items-center justify-center rounded-xl border transition cursor-pointer",
                soundOn
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-[#E7E2DD] bg-white text-[#78716C] hover:bg-stone-100"
              )}
              title={soundOn ? "Mute audio chimes" : "Enable audio chimes"}
            >
              {soundOn ? <Volume2 className="h-4 w-4 lg:h-3.5 lg:w-3.5" /> : <VolumeX className="h-4 w-4 lg:h-3.5 lg:w-3.5" />}
            </button>

            {/* Test Sound Button */}
            <button
              type="button"
              onClick={handleTestSound}
              className="inline-flex min-h-[var(--touch-target-min)] lg:min-h-0 lg:h-8 items-center justify-center rounded-xl border border-[#E7E2DD] bg-white px-2.5 text-xs lg:text-[11px] font-semibold text-[#18181B] hover:bg-stone-100 active:scale-95 cursor-pointer"
              title="Test desk bell audio"
            >
              Test
            </button>

            {/* Mark All Read */}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                aria-label="Mark all notifications as read"
                className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] lg:min-h-0 lg:min-w-0 lg:h-8 lg:w-8 items-center justify-center rounded-xl border border-[#E7E2DD] bg-white text-[#57534E] hover:bg-stone-100 active:scale-95 cursor-pointer"
                title="Mark all as read"
              >
                <CheckCheck className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
              </button>
            )}

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] items-center justify-center rounded-xl text-[#57534E] hover:bg-stone-100 active:scale-95 cursor-pointer lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl border border-[#E7E2DD] bg-white p-1 text-[11px] font-semibold text-[#57534E]">
          {(
            [
              { id: "ALL", label: `All (${notifications.length})` },
              { id: "ORDERS", label: "Orders" },
              { id: "PAYMENTS", label: "Paid" },
              { id: "SCANS", label: "Scans" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "min-h-[36px] lg:min-h-[28px] truncate rounded-lg px-1.5 text-center transition cursor-pointer tabular-nums",
                filter === tab.id
                  ? "bg-[#18181B] text-white"
                  : "hover:text-[#18181B]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications Scrollable List */}
      <div className="flex-1 divide-y divide-[#F2EFEA] overflow-y-auto overscroll-contain lg:max-h-[360px]">
        {filteredList.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF8F5] border border-[#E7E2DD] text-[#78716C]">
              <Bell className="h-5 w-5" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#18181B]">No notifications yet</p>
            <p className="mx-auto mt-1 max-w-[240px] text-xs leading-relaxed text-[#78716C]">
              Customer table orders, UPI payments, and QR scans appear here in real time.
            </p>
          </div>
        ) : (
          filteredList.map((item) => {
            const isUnread = !readIds.has(item.id);

            return (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  markSingleRead(item.id);
                  if (
                    item.type === "NEW_ORDER" ||
                    item.type === "PAYMENT_RECEIVED" ||
                    item.type === "ORDER_STATUS"
                  ) {
                    setOpen(false);
                    router.push("/dashboard/orders");
                  }
                }}
                className={cn(
                  "group flex min-h-[64px] w-full min-w-0 items-start gap-3 px-4 py-3.5 text-left transition cursor-pointer hover:bg-[#FAF8F5] active:bg-[#FAF8F5]",
                  isUnread && "bg-[#FDF0E9]/45"
                )}
              >
                {/* Leading Icon */}
                <div
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    item.type === "NEW_ORDER" && "bg-[#FDF0E9] text-[#E15A2B]",
                    item.type === "PAYMENT_RECEIVED" && "bg-emerald-50 text-emerald-700",
                    item.type === "ORDER_STATUS" && "bg-blue-50 text-blue-700",
                    item.type === "TABLE_SCAN" && "bg-stone-100 text-[#57534E]"
                  )}
                >
                  {item.type === "NEW_ORDER" && <Utensils className="h-4 w-4" />}
                  {item.type === "PAYMENT_RECEIVED" && <CreditCard className="h-4 w-4" />}
                  {item.type === "ORDER_STATUS" && <Clock className="h-4 w-4" />}
                  {item.type === "TABLE_SCAN" && <QrCode className="h-4 w-4" />}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {isUnread && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[#E15A2B]"
                          aria-label="Unread"
                        />
                      )}
                      <p className="truncate text-[13px] font-semibold text-[#18181B]">
                        {item.title}
                      </p>
                      {item.tableNumber && (
                        <span className="shrink-0 rounded-md bg-[#FAF8F5] border border-[#E7E2DD] px-1.5 py-0.5 text-[10px] font-bold text-[#57534E] tabular-nums">
                          T-{item.tableNumber}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-[#78716C] tabular-nums">
                      {formatTimeAgo(item.timestamp)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-[#57534E] line-clamp-2 break-words">
                    {item.message}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Safe-Area Footer Action */}
      <div className="shrink-0 border-t border-[#E7E2DD] bg-[#FAF8F5] px-4 pt-2.5 pb-[max(0.75rem,var(--safe-bottom))] lg:py-2.5">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            router.push("/dashboard/orders");
          }}
          className="flex min-h-[var(--touch-target-min)] lg:min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#18181B] px-4 text-xs font-semibold text-white active:scale-[0.99] transition-transform cursor-pointer lg:bg-transparent lg:text-[#E15A2B] lg:hover:underline"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Go to Kitchen Live Orders</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "relative flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] lg:min-h-0 lg:min-w-0 lg:h-9 lg:w-9 items-center justify-center rounded-xl border transition-all active:scale-95 cursor-pointer",
          open
            ? "border-stone-400 bg-stone-100 text-stone-900 shadow-xs"
            : "border-stone-200/90 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900 shadow-2xs"
        )}
        aria-label="View notifications"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Live Restaurant Notifications"
      >
        <Bell className="h-4 w-4" />

        {/* Unread Badge Counter */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E15A2B] px-1 text-[10px] font-bold text-white shadow-sm tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
            <span className="absolute inset-0 rounded-full bg-[#E15A2B] opacity-35 animate-ping pointer-events-none" />
          </span>
        )}
      </button>

      {/* Desktop Popover (lg+) */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live restaurant notifications"
          className="hidden lg:flex lg:absolute lg:right-0 lg:top-11 lg:z-[var(--z-dropdown)] lg:max-h-[540px] lg:w-[420px] lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border lg:border-stone-200/90 lg:bg-white lg:shadow-2xl lg:animate-in lg:fade-in-50 lg:slide-in-from-top-2"
        >
          {panelContent}
        </div>
      )}

      {/* Mobile & Tablet Native Bottom Sheet (< lg) portaled to document.body to escape header backdrop-filter */}
      {open &&
        mounted &&
        createPortal(
          <div className="lg:hidden">
            <div
              className="fixed inset-0 z-[var(--z-sheet)] bg-[#18181B]/45 backdrop-blur-[2px] animate-in fade-in duration-150"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              ref={mobileSheetRef}
              role="dialog"
              aria-modal="true"
              aria-label="Live restaurant notifications"
              className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[84dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[#E7E2DD] bg-white shadow-2xl animate-in slide-in-from-bottom duration-200"
            >
              {panelContent}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
