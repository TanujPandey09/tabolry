"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  layout?: "scroll" | "grid";
  className?: string;
}

/**
 * Touch-friendly segmented control supporting horizontal scroll or equal-width grid
 * without overflowing narrow 320px viewports.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel = "View filter",
  layout = "scroll",
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "max-w-full rounded-[var(--radius-control)] border border-[#E7E2DD] bg-[#FAF8F5] p-1",
        layout === "scroll"
          ? "flex items-center gap-1 overflow-x-auto scrollbar-none"
          : "grid auto-cols-fr grid-flow-col gap-1",
        className
      )}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-[var(--touch-target-min)] sm:min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer disabled:pointer-events-none disabled:opacity-50",
              isActive
                ? "bg-white text-[#18181B] shadow-xs ring-1 ring-black/5"
                : "text-[#57534E] hover:text-[#18181B]"
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {typeof opt.count === "number" && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                  isActive
                    ? "bg-[#FDF0E9] text-[#E15A2B]"
                    : "bg-[#EFECE8] text-[#57534E]"
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
