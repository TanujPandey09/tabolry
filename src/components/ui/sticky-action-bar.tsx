import * as React from "react";
import { cn } from "@/lib/utils";

export interface StickyActionBarProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  /**
   * When true (default), offsets the bar above the DashboardShell mobile bottom tab bar
   * using --dashboard-mobile-nav-height on viewports below `lg`.
   * Set to false on public flows without the dashboard bottom nav (e.g. guest QR menu).
   */
  insideDashboard?: boolean;
}

/**
 * Responsive sticky bottom action bar that respects mobile bottom navigation height,
 * safe-area bottom insets, and deterministic stacking layers.
 */
export function StickyActionBar({
  children,
  className,
  innerClassName,
  insideDashboard = true,
}: StickyActionBarProps) {
  return (
    <div
      className={cn(
        "sticky z-[var(--z-sticky)] -mx-3 min-[360px]:-mx-4 border-t border-[#E7E2DD] bg-[#FAF8F5]/95 px-3 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:rounded-[var(--radius-card)] lg:border lg:bg-white lg:px-5 lg:py-3.5",
        insideDashboard
          ? "bottom-[var(--dashboard-mobile-nav-height)] lg:bottom-auto"
          : "bottom-0 pb-[calc(0.75rem+var(--safe-bottom))] lg:pb-3.5",
        className
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-wrap items-center justify-between gap-2.5",
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
