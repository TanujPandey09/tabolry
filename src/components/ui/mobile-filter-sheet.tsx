"use client";

import * as React from "react";
import { SlidersHorizontal, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MobileFilterButton({
  activeCount,
  onClick,
  label = "Filters",
  className,
}: {
  activeCount: number;
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors active:scale-[0.98] cursor-pointer",
        activeCount > 0
          ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
          : "border-[#E7E2DD] bg-white text-[#18181B]",
        className
      )}
    >
      <SlidersHorizontal className="h-3.5 w-3.5" />
      <span>{label}</span>
      {activeCount > 0 && (
        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E15A2B] px-1 text-[10px] font-bold text-white tabular-nums">
          {activeCount}
        </span>
      )}
    </button>
  );
}

/**
 * Flipkart / Apple-style native bottom filter sheet for mobile viewports.
 * Provides drag handle, sticky header, scrollable option groups, and safe-area sticky Reset + Apply footer.
 */
export function MobileFilterSheet({
  open,
  onOpenChange,
  title = "Filters",
  onReset,
  hasActiveFilters = false,
  applyLabel = "Apply Filters",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  applyLabel?: string;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-sheet)]">
      <div
        className="fixed inset-0 bg-[#18181B]/45 backdrop-blur-[2px] animate-in fade-in duration-150"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-[#E7E2DD] bg-white shadow-2xl animate-in slide-in-from-bottom duration-200"
      >
        {/* Drag Handle + Sticky Header */}
        <div className="shrink-0 border-b border-[#E7E2DD] px-4 pt-2.5 pb-3">
          <div className="flex justify-center pb-2">
            <span className="h-1 w-9 rounded-full bg-stone-300" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="min-w-0 truncate text-[length:var(--text-app-section)] font-bold text-[#18181B]">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={`Close ${title}`}
              className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAF8F5] active:scale-95 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Filter Groups */}
        <div className="flex-1 min-w-0 space-y-5 overflow-y-auto px-4 py-4">
          {children}
        </div>

        {/* Safe-Area Sticky Footer: Reset + Apply */}
        <div className="shrink-0 flex flex-wrap items-center gap-2.5 border-t border-[#E7E2DD] bg-[#FAF8F5] px-4 pt-3 pb-[max(0.875rem,var(--safe-bottom))]">
          {onReset && (
            <Button
              type="button"
              variant="outline"
              disabled={!hasActiveFilters}
              onClick={onReset}
              className="h-11 flex-1 bg-white text-sm font-semibold"
            >
              Reset
            </Button>
          )}
          <Button
            type="button"
            variant="brand"
            onClick={() => onOpenChange(false)}
            className="h-11 flex-[1.6] text-sm font-bold"
          >
            {applyLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
