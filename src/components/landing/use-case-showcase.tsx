"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface UseCaseItem {
  readonly id: string;
  readonly index: string;
  readonly title: string;
  readonly body: string;
  readonly image: string;
  readonly alt: string;
  readonly capability: string;
  readonly exampleLabel: string;
  readonly exampleMetric: string;
}

export function UseCaseShowcase({ items }: { items: readonly UseCaseItem[] }) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const active = items[activeIndex] ?? items[0];

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIdx = (idx + 1) % items.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + items.length) % items.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = items.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveIndex(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  return (
    <>
      {/* Desktop 12-Column Interactive Editorial Showcase (lg+) */}
      <div className="mt-10 hidden lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-10">
        {/* Left: Interactive Venue Index (5 cols) */}
        <div
          role="tablist"
          aria-label="Restaurant service formats"
          aria-orientation="vertical"
          className="flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)] lg:col-span-5"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`usecase-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`usecase-panel-${item.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={cn(
                  "group relative flex w-full flex-col py-5 pl-5 pr-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]",
                  isActive ? "bg-[#FAF8F5]" : "bg-white hover:bg-[#FAF8F5]/60"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-0 left-0 w-[3px] transition-colors",
                    isActive ? "bg-[var(--brand)]" : "bg-transparent group-hover:bg-stone-300"
                  )}
                />
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span
                      className={cn(
                        "font-serif text-base italic tabular-nums",
                        isActive ? "text-[var(--brand)]" : "text-stone-400"
                      )}
                    >
                      {item.index}
                    </span>
                    <h3
                      className={cn(
                        "text-[17px] font-semibold tracking-[-0.02em] transition-colors",
                        isActive ? "text-[#18181B]" : "text-stone-700 group-hover:text-[#18181B]"
                      )}
                    >
                      {item.title}
                    </h3>
                  </div>
                </div>
                <p className="mt-1.5 pl-7 text-[14px] leading-6 text-stone-600">{item.body}</p>
                <div className="mt-2.5 pl-7">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[var(--radius-control)] border px-2 py-0.5 text-[11px] font-semibold tracking-[0.01em]",
                      isActive
                        ? "border-[#E15A2B]/30 bg-[#FDF0E9] text-[#C94A1E]"
                        : "border-[var(--border)] bg-white text-stone-600"
                    )}
                  >
                    {item.capability}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Architectural Hospitality Stage (7 cols) */}
        <div
          id={`usecase-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`usecase-tab-${active.id}`}
          className="flex flex-col lg:col-span-7"
        >
          <div className="relative flex-1 min-h-[440px] overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[#18181B]">
            <Image
              key={active.image}
              src={active.image}
              alt={active.alt}
              fill
              sizes="(min-width: 1280px) 720px, 58vw"
              className="object-cover transition-opacity duration-300"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#18181B]/85 via-[#18181B]/20 to-transparent"
              aria-hidden="true"
            />

            {/* Bottom Operational Example Readout */}
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 rounded-[var(--radius-control)] border border-white/15 bg-[#18181B]/85 px-4 py-3.5 text-white backdrop-blur-md">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-300">
                  Illustrative example · {active.capability}
                </p>
                <p className="mt-1 text-[15px] font-semibold text-white">
                  {active.exampleLabel}
                </p>
              </div>
              <span className="shrink-0 rounded-[var(--radius-control)] border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#FDE6D8]">
                {active.exampleMetric}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Stacked Editorial Cards (< lg) */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 md:grid-cols-2 lg:hidden">
        {items.map((item) => (
          <article
            key={item.id}
            className="min-w-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-white"
          >
            <div className="relative aspect-[16/10] bg-stone-100">
              <Image
                src={item.image}
                alt={item.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-sm italic text-[var(--brand)]">{item.index}</span>
                <h3 className="text-[17px] font-bold leading-snug tracking-[-0.02em] text-[#18181B]">
                  {item.title}
                </h3>
              </div>
              <p className="mt-1.5 text-[14px] leading-6 text-stone-600">{item.body}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-xs">
                <span className="font-medium text-stone-500">
                  Example: <strong className="font-semibold text-[#18181B]">{item.exampleLabel}</strong>
                </span>
                <span className="rounded-[var(--radius-control)] bg-[#FAF8F5] border border-[var(--border)] px-2 py-0.5 font-semibold text-[#57534E] tabular-nums">
                  {item.exampleMetric}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
