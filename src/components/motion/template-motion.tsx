"use client";

import * as React from "react";
import { Utensils } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useDemoTimeline, type DemoTimelineStep } from "./use-demo-timeline";

type TemplateId = "modern" | "classic" | "minimal";

interface TemplateDish {
  name: string;
  price: string;
  diet: "VEG" | "NON_VEG";
  tag?: string;
  image?: string;
}

interface TemplateStep extends DemoTimelineStep {
  id: TemplateId;
  label: string;
  tagline: string;
  restaurant: string;
  location: string;
  shellClass: string;
  headerClass: string;
  titleClass: string;
  cardClass: string;
  dishes: TemplateDish[];
  cartCount: number;
  cartTotal: string;
}

const TEMPLATE_STEPS: readonly TemplateStep[] = [
  {
    id: "modern",
    start: 0,
    duration: 4000,
    label: "Modern",
    tagline: "Photo-forward layout for casual dining & cafés.",
    restaurant: "Spice Garden",
    location: "Table 4 · Live menu",
    shellClass: "bg-slate-50 text-slate-900",
    headerClass: "bg-[#18181B] text-white",
    titleClass: "font-sans",
    cardClass: "rounded-xl border border-stone-200 bg-white p-2.5",
    dishes: [
      {
        name: "Paneer Tikka Masala",
        price: "₹190 · Half",
        diet: "VEG",
        tag: "Bestseller",
        image: "/assets/landing/hero-indian-table.jpg",
      },
      {
        name: "Butter Chicken",
        price: "₹260 · Half",
        diet: "NON_VEG",
        image: "/assets/landing/usecase-cafe.jpg",
      },
    ],
    cartCount: 2,
    cartTotal: "₹450",
  },
  {
    id: "classic",
    start: 4000,
    duration: 4000,
    label: "Classic",
    tagline: "Warm serif hospitality for family restaurants.",
    restaurant: "Royal Haveli",
    location: "Table 7 · Pure Veg",
    shellClass: "bg-[#FAF7F2] text-stone-900",
    headerClass: "bg-[#292524] text-[#FAF7F2]",
    titleClass: "font-serif",
    cardClass: "rounded-xl border border-stone-300/80 bg-[#FAF7F2] p-2.5",
    dishes: [
      {
        name: "Dal Makhani",
        price: "₹280 · Full",
        diet: "VEG",
        tag: "Chef's Special",
        image: "/assets/landing/usecase-thali.jpg",
      },
      {
        name: "Kadhai Paneer",
        price: "₹310 · Full",
        diet: "VEG",
        tag: "Jain",
        image: "/assets/landing/usecase-hotel.jpg",
      },
    ],
    cartCount: 2,
    cartTotal: "₹590",
  },
  {
    id: "minimal",
    start: 8000,
    duration: 4000,
    label: "Minimal",
    tagline: "Fast, scannable list for QSRs & high-volume counters.",
    restaurant: "Chai & Toast Co.",
    location: "Counter · Quick order",
    shellClass: "bg-white text-slate-900",
    headerClass: "border-b border-stone-200 bg-white text-slate-950",
    titleClass: "font-sans",
    cardClass: "border-b border-stone-100 py-2.5 last:border-b-0",
    dishes: [
      {
        name: "Ginger Cardamom Chai",
        price: "₹40 · Kulhad ₹60",
        diet: "VEG",
        tag: "Bestseller",
      },
      {
        name: "Crispy Chilli Potato",
        price: "₹160",
        diet: "VEG",
      },
      {
        name: "Fresh Lime Soda",
        price: "₹70",
        diet: "VEG",
      },
    ],
    cartCount: 3,
    cartTotal: "₹270",
  },
];

export function TemplateMotion({
  className,
  autoPlay = true,
  showControls = false,
}: {
  className?: string;
  autoPlay?: boolean;
  showControls?: boolean;
}) {
  const { stepIndex, step, playing, rootRef, progressRef, goToStep } = useDemoTimeline({
    steps: TEMPLATE_STEPS,
    autoPlay,
    reducedMotionFallbackStepId: "modern",
  });

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (index + 1) % TEMPLATE_STEPS.length;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + TEMPLATE_STEPS.length) % TEMPLATE_STEPS.length;
    }
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = TEMPLATE_STEPS.length - 1;
    if (next === null) return;

    event.preventDefault();
    goToStep(next);
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]'
    );
    tabs?.[next]?.focus();
  }

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Animated menu template comparison"
      className={cn("w-full", className)}
    >
      <p className="sr-only">
        The same live menu shown in three templates. Modern is photo-forward for cafés, Classic uses
        warm serif styling for family restaurants, and Minimal is a fast list for high-volume
        counters.
      </p>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="min-w-0 lg:col-span-5">
          <div
            role="tablist"
            aria-label="Menu templates"
            aria-orientation="vertical"
            className="space-y-2.5"
          >
            {TEMPLATE_STEPS.map((item, index) => {
              const selected = index === stepIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  aria-label={`${item.label}: ${item.tagline}`}
                  onClick={() => goToStep(index)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    "w-full rounded-2xl border px-4 py-3.5 text-left transition-all",
                    selected
                      ? "border-[#E15A2B]/35 bg-white shadow-sm ring-1 ring-[#E15A2B]/10"
                      : "border-stone-200/70 bg-white/50 hover:border-stone-300 hover:bg-white"
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#18181B]">{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 rounded-full transition-colors",
                        selected ? "bg-[#E15A2B]" : "bg-stone-300"
                      )}
                    />
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-stone-500">
                    {item.tagline}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 border-t border-stone-200 pt-3 text-[11px] leading-5 text-stone-500">
            Same dishes, prices, and QR. Only the room changes.
          </p>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <div className="flex justify-center rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
            <div className="w-full max-w-[304px]">
              <div className="rounded-[30px] border-[6px] border-[#18181B] bg-[#18181B] p-1.5 shadow-[0_28px_60px_-40px_rgba(24,24,27,0.65)]">
                <div
                  key={step.id}
                  className={cn("overflow-hidden rounded-[22px] motion-enter", step.shellClass)}
                >
                  <div
                    className={cn(
                      "flex items-center justify-between px-4 pb-1 pt-2 text-[9px] font-semibold opacity-70",
                      step.headerClass
                    )}
                  >
                    <span>9:41</span>
                    <span className="h-1.5 w-10 rounded-full bg-current opacity-25" />
                    <span>5G</span>
                  </div>

                  <div className={cn("px-4 pb-3 pt-1", step.headerClass)}>
                    <p className={cn("text-base font-bold leading-tight", step.titleClass)}>
                      {step.restaurant}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-75">{step.location}</p>
                  </div>

                  <div className="flex items-center gap-1.5 border-b border-stone-200/80 px-3.5 py-2 text-[9px] font-bold">
                    <span className="rounded-full bg-[#E15A2B] px-2.5 py-0.5 text-white">
                      All Dishes
                    </span>
                    <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-stone-600">
                      Starters
                    </span>
                    <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-stone-600">
                      Mains
                    </span>
                  </div>

                  <div className="space-y-2 p-3">
                    {step.dishes.map((dish) => (
                      <div
                        key={dish.name}
                        className={cn("flex items-center justify-between gap-2.5", step.cardClass)}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border",
                                dish.diet === "VEG" ? "border-emerald-600" : "border-red-600"
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  dish.diet === "VEG" ? "bg-emerald-600" : "bg-red-600"
                                )}
                              />
                            </span>
                            {dish.tag && (
                              <span className="truncate text-[9px] font-bold text-[#C94A1E]">
                                {dish.tag}
                              </span>
                            )}
                          </div>
                          <p
                            className={cn(
                              "mt-0.5 truncate text-[11px] font-bold",
                              step.titleClass
                            )}
                          >
                            {dish.name}
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold text-stone-600 tabular-nums">
                            {dish.price}
                          </p>
                        </div>

                        {dish.image ? (
                          <div className="relative shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={dish.image}
                              alt=""
                              className="h-12 w-12 rounded-lg object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md border border-[#E15A2B] bg-white px-1.5 py-0.5 text-[8px] font-extrabold text-[#C94A1E] shadow-2xs">
                              + ADD
                            </span>
                          </div>
                        ) : (
                          <span className="shrink-0 rounded-lg border border-[#E15A2B] bg-white px-2 py-1 text-[9px] font-extrabold text-[#C94A1E]">
                            + ADD
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-stone-200/80 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#18181B] px-3 py-2 text-white">
                      <div>
                        <p className="text-[8px] font-semibold uppercase tracking-wider text-stone-300">
                          {step.cartCount} items
                        </p>
                        <p className="text-[11px] font-extrabold">View cart</p>
                      </div>
                      <span className="text-xs font-extrabold tabular-nums">{step.cartTotal}</span>
                    </div>
                  </div>
                </div>
              </div>

              {showControls && (
                <>
                  <div className="mt-3 flex items-center gap-2">
                    <div aria-hidden="true" className="h-0.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                      <div
                        ref={progressRef}
                        className="h-full origin-left rounded-full bg-[#E15A2B]"
                        style={{ transform: "scaleX(0)" }}
                      />
                    </div>
                    <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-[#C94A1E]">
                      {step.label} · 4s
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="text-[10px] leading-4 text-stone-500">
                      {playing ? "Auto-cycling templates." : "Paused. Pick a template."}
                    </p>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        playing ? "bg-emerald-500" : "bg-stone-300"
                      )}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {showControls && (
        <div className="mt-4 flex items-center gap-3 border-t border-stone-200 pt-3 text-[10px] leading-4 text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <Utensils className="h-3.5 w-3.5 text-[#E15A2B]" />
            Click a template to pause.
          </span>
          <span>Demo data only.</span>
        </div>
      )}
    </div>
  );
}
