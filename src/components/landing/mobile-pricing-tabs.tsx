"use client";

import * as React from "react";
import { ChevronDown } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { BILLING_CONFIG } from "@/lib/billing-config";

export function MobilePricingSwitcher({
  standardCard,
  payPerUseCard,
}: {
  standardCard: React.ReactNode;
  payPerUseCard: React.ReactNode;
}) {
  const [selected, setSelected] = React.useState<"standard" | "payg">("standard");

  return (
    <div>
      {/* Mobile Plan Switcher (< lg): 1 focused plan at a time for zero scroll bloat */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-label="Choose pricing plan"
          className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selected === "standard"}
            onClick={() => setSelected("standard")}
            className={cn(
              "flex min-h-[44px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition-all cursor-pointer",
              selected === "standard"
                ? "bg-[#18181B] text-white shadow-xs"
                : "text-stone-600"
            )}
          >
            <span className="text-xs font-bold leading-tight">Standard</span>
            <span
              className={cn(
                "text-[11px] font-medium tabular-nums",
                selected === "standard" ? "text-stone-300" : "text-stone-500"
              )}
            >
              ₹{BILLING_CONFIG.standard.monthlyPrice}/mo
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selected === "payg"}
            onClick={() => setSelected("payg")}
            className={cn(
              "flex min-h-[44px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition-all cursor-pointer",
              selected === "payg"
                ? "bg-[#E15A2B] text-white shadow-xs"
                : "text-stone-600"
            )}
          >
            <span className="text-xs font-bold leading-tight">Pay Per Use</span>
            <span
              className={cn(
                "text-[11px] font-medium tabular-nums",
                selected === "payg" ? "text-white/90" : "text-stone-500"
              )}
            >
              ₹{BILLING_CONFIG.payPerUse.tableRate}/table + ₹{BILLING_CONFIG.payPerUse.orderRate}
            </span>
          </button>
        </div>

        <div>{selected === "standard" ? standardCard : payPerUseCard}</div>
      </div>

      {/* Desktop 2-Column Plan Grid (lg+, Preserved) */}
      <div className="hidden gap-6 lg:grid lg:grid-cols-2">
        <div className="flex">{standardCard}</div>
        <div className="flex">{payPerUseCard}</div>
      </div>
    </div>
  );
}

export function MobileFaqAccordion({
  items,
}: {
  items: ReadonlyArray<{ q: string; a: string }>;
}) {
  const [showAllMobile, setShowAllMobile] = React.useState(false);

  return (
    <div>
      <div className="divide-y divide-[#E7E2DD] border-y border-[#E7E2DD]">
        {items.map((item, idx) => (
          <details
            key={item.q}
            className={cn(
              "group py-1",
              !showAllMobile && idx >= 5 && "hidden lg:block"
            )}
          >
            <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-3 py-3 text-[15px] font-bold leading-6 text-[#18181B] transition-colors hover:text-[#C94A1E] sm:gap-6 sm:py-4 sm:text-[16px]">
              <span>{item.q}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 group-open:rotate-180 group-open:text-[#C94A1E]" />
            </summary>
            <p className="max-w-[720px] pb-4 pr-2 text-[14.5px] leading-6 text-stone-600 sm:pb-5 sm:pr-8 sm:text-[15px] sm:leading-7">
              {item.a}
            </p>
          </details>
        ))}
      </div>

      {items.length > 5 && (
        <div className="mt-4 lg:hidden">
          <button
            type="button"
            onClick={() => setShowAllMobile((v) => !v)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-5 text-sm font-semibold text-[#18181B] transition-colors hover:bg-stone-50 cursor-pointer"
          >
            <span>
              {showAllMobile
                ? "Show fewer questions"
                : `Show all ${items.length} questions`}
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                showAllMobile && "rotate-180"
              )}
            />
          </button>
        </div>
      )}
    </div>
  );
}
