"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Bell, CheckCheck, X } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface AdminNotificationItem {
  id: string;
  type: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  title: string;
  message: string;
  href: string | null;
  isRead: boolean;
  createdAt: string;
}

export function AdminNotificationBell() {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [filter, setFilter] = React.useState<"all" | "unread" | "critical">("all");
  const [items, setItems] = React.useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mobileSheetRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/notifications?filter=${filter}&limit=20`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setItems(json.notifications || []);
      setUnreadCount(json.unreadCount ?? 0);
    } catch {
      // ignore background poll errors
    }
  }, [filter]);

  React.useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30000);
    return () => clearInterval(timer);
  }, [load]);

  React.useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target) ?? false;
      const inMobileSheet = mobileSheetRef.current?.contains(target) ?? false;
      if (!inContainer && !inMobileSheet) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleMarkRead(id: string) {
    await fetch(`/api/admin/notifications/${id}`, { method: "PATCH" }).catch(() => {});
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function handleMarkAllRead() {
    await fetch("/api/admin/notifications", { method: "PATCH" }).catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  const panelBody = (
    <>
      <div className="shrink-0 border-b border-[var(--border)] bg-[#FAF8F5] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#18181B]">Platform Alerts</p>
            <p className="text-xs text-[#78716C]">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                title="Mark all as read"
                aria-label="Mark all notifications as read"
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[#57534E] hover:bg-stone-100 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-[#57534E] hover:bg-stone-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white p-1 text-xs font-semibold">
          {(
            [
              { id: "all", label: "All" },
              { id: "unread", label: "Unread" },
              { id: "critical", label: "Critical" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "min-h-[32px] whitespace-nowrap rounded-[4px] px-2 text-center transition-colors cursor-pointer",
                filter === tab.id
                  ? "bg-[#18181B] text-white"
                  : "text-[#57534E] hover:text-[#18181B]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 divide-y divide-[var(--border)] overflow-y-auto overscroll-contain lg:max-h-[360px]">
        {items.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-[#78716C]">
            No platform alerts in this view.
          </div>
        ) : (
          items.map((item) => {
            const content = (
              <div
                className={cn(
                  "px-4 py-3 text-left transition-colors hover:bg-[#FAF8F5]",
                  !item.isRead && "bg-[#FDF0E9]/45"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[#18181B]">{item.title}</p>
                  <span className="shrink-0 text-[10px] font-medium text-[#78716C] tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#57534E] line-clamp-2">{item.message}</p>
              </div>
            );

            return item.href ? (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  void handleMarkRead(item.id);
                  setOpen(false);
                }}
                className="block"
              >
                {content}
              </Link>
            ) : (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleMarkRead(item.id)}
                className="block w-full cursor-pointer"
              >
                {content}
              </button>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Platform notifications"
        aria-expanded={open}
        className="relative flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 lg:w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white text-[#57534E] hover:bg-[#FAF8F5] hover:text-[#18181B] cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E15A2B] px-1 text-[10px] font-bold text-white tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Desktop / Tablet Anchored Popover (sm+) */}
      {open && (
        <div
          role="dialog"
          aria-label="Platform notifications"
          className="hidden sm:flex sm:absolute sm:right-0 sm:top-11 sm:z-[60] sm:w-[380px] sm:min-w-[340px] sm:max-w-[calc(100vw-2rem)] sm:flex-col sm:overflow-hidden sm:rounded-[var(--radius-card)] sm:border sm:border-[var(--border)] sm:bg-white sm:shadow-2xl"
        >
          {panelBody}
        </div>
      )}

      {/* Mobile Full-Width Bottom Sheet (< sm) portaled to document.body */}
      {open &&
        mounted &&
        createPortal(
          <div className="sm:hidden">
            <div
              className="fixed inset-0 z-[var(--z-sheet)] bg-[#18181B]/45 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              ref={mobileSheetRef}
              role="dialog"
              aria-modal="true"
              aria-label="Platform notifications"
              className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[80dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[var(--border)] bg-white shadow-2xl pb-[var(--safe-bottom)]"
            >
              {panelBody}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
