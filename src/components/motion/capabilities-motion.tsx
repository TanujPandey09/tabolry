"use client";

import * as React from "react";
import { PauseIcon } from "@solar-icons/react/linear/pause";
import { PlayIcon } from "@solar-icons/react/linear/play";
import {
  CheckCircle2,
  CreditCard,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Table2,
  Utensils,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { HERO_DEMO, HERO_DISHES, HERO_LANGS, type HeroLang } from "./motion-config";
import { useDemoTimeline, type DemoTimelineStep } from "./use-demo-timeline";

type CapabilityId = "menu" | "kitchen" | "bills" | "payments";

interface CapabilityStep extends DemoTimelineStep {
  id: CapabilityId;
  label: string;
  summary: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CAPABILITY_STEPS: readonly CapabilityStep[] = [
  {
    id: "menu",
    start: 0,
    duration: 3600,
    label: "Menu & ordering",
    summary: "Half/Full portions, add-ons, view-only mode.",
    caption: "The guest menu updates without reprinting a single card.",
    icon: ShoppingBag,
  },
  {
    id: "kitchen",
    start: 3600,
    duration: 3600,
    label: "Live kitchen",
    summary: "New rounds reach the kitchen as clean KOTs.",
    caption: "The kitchen sees one clean ticket for every round.",
    icon: Utensils,
  },
  {
    id: "bills",
    start: 7200,
    duration: 3600,
    label: "Table bills",
    summary: "Every round stays on one running bill.",
    caption: "Two rounds. One table session. No re-entry.",
    icon: Table2,
  },
  {
    id: "payments",
    start: 10800,
    duration: 3600,
    label: "Direct payments",
    summary: "Merchant UPI, thermal print, WhatsApp receipt.",
    caption: "Payment lands directly with the restaurant.",
    icon: CreditCard,
  },
];

function Money({ value }: { value: number }) {
  return <span className="tabular-nums">{formatCurrency(value, "INR")}</span>;
}

function MenuRow({
  image,
  name,
  detail,
  price,
  mode,
}: {
  image?: string;
  name: string;
  detail: string;
  price: number;
  mode: "ordering" | "view";
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-stone-200 bg-white px-2.5 py-2">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          className="h-8 w-8 shrink-0 rounded-md object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#E15A2B]/10 text-[#C94A1E]">
          <Utensils className="h-4 w-4" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-bold text-[#18181B]">{name}</p>
        <p className="text-[10px] font-medium text-stone-500">{detail}</p>
      </div>
      <span className="shrink-0 text-[11px] font-bold text-[#18181B] tabular-nums">
        <Money value={price} />
      </span>
      <span
        className={cn(
          "shrink-0 rounded-md border px-1.5 py-0.5 text-[9px] font-bold",
          mode === "ordering"
            ? "border-[#E15A2B] bg-white text-[#C94A1E]"
            : "border-stone-200 bg-stone-50 text-stone-500"
        )}
      >
        {mode === "ordering" ? "Add" : "View"}
      </span>
    </div>
  );
}

export function CapabilitiesMotion({
  className,
  autoPlay = true,
  showControls = false,
}: {
  className?: string;
  autoPlay?: boolean;
  showControls?: boolean;
}) {
  const {
    stepIndex,
    step,
    playing,
    rootRef,
    progressRef,
    toggle,
    pause,
    replay,
    goToStep,
  } = useDemoTimeline({
    steps: CAPABILITY_STEPS,
    autoPlay,
    reducedMotionFallbackStepId: "menu",
  });

  const [menuMode, setMenuMode] = React.useState<"ordering" | "view">("ordering");
  const [lang, setLang] = React.useState<HeroLang>("en-IN");

  const activeId = step.id;

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (index + 1) % CAPABILITY_STEPS.length;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + CAPABILITY_STEPS.length) % CAPABILITY_STEPS.length;
    }
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = CAPABILITY_STEPS.length - 1;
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
      aria-label="Animated restaurant operations overview"
      className={cn("w-full", className)}
    >
      <p className="sr-only">
        A live restaurant operations view. The guest menu accepts an order, the kitchen receives
        KOT #104 and KOT #105, Table 4 keeps one running bill, and the counter receives a verified
        UPI payment.
      </p>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_20px_50px_-38px_rgba(24,24,27,0.45)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-[#FAF8F5] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#18181B] text-[9px] font-extrabold tracking-wide text-white">
              SG
            </span>
            <p className="truncate text-xs font-extrabold text-[#18181B]">{HERO_DEMO.restaurant}</p>
            <span className="text-stone-300" aria-hidden="true">
              /
            </span>
            <p className="text-xs font-semibold text-stone-600">Dinner service</p>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-800">
              4 tables live
            </span>
          </div>
          <p className="text-[10px] font-semibold tabular-nums text-stone-500">
            {HERO_DEMO.sentAt} · {activeId === "payments" ? "0 open" : "2 open"}
          </p>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)]">
          <div
            role="tablist"
            aria-label="Restaurant capabilities"
            aria-orientation="vertical"
            className="border-b border-stone-200 p-2 lg:border-b-0 lg:border-r"
          >
            {CAPABILITY_STEPS.map((item, index) => {
              const selected = index === stepIndex;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  aria-label={`${item.label}: ${item.summary}`}
                  onClick={() => goToStep(index)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors",
                    selected ? "bg-white shadow-sm" : "hover:bg-white/70"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors",
                      selected
                        ? "bg-[#E15A2B] text-white"
                        : "bg-stone-100 text-stone-500"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#18181B]">{item.label}</span>
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#E15A2B]"
                        />
                      )}
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-4 text-stone-500">
                      {item.summary}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-3 sm:p-4">
            <div
              role="tabpanel"
              aria-label={step.label}
              className="flex min-h-[338px] flex-col rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5"
            >
              {activeId === "menu" && (
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#18181B]">Guest menu</p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        {HERO_DEMO.table} · Live menu
                      </p>
                    </div>
                    <div className="inline-flex shrink-0 rounded-md border border-stone-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuMode("ordering");
                          pause();
                        }}
                        aria-pressed={menuMode === "ordering"}
                        className={cn(
                          "min-h-6 rounded px-2 py-1 text-[9px] font-bold leading-none transition-colors",
                          menuMode === "ordering"
                            ? "bg-[#18181B] text-white"
                            : "text-stone-600 hover:text-[#18181B]"
                        )}
                      >
                        Ordering
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuMode("view");
                          pause();
                        }}
                        aria-pressed={menuMode === "view"}
                        className={cn(
                          "min-h-6 rounded px-2 py-1 text-[9px] font-bold leading-none transition-colors",
                          menuMode === "view"
                            ? "bg-[#18181B] text-white"
                            : "text-stone-600 hover:text-[#18181B]"
                        )}
                      >
                        View-only
                      </button>
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label="Preview menu language"
                    className="mt-2.5 flex flex-wrap gap-1"
                  >
                    {HERO_LANGS.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        aria-pressed={lang === item.code}
                        onClick={() => {
                          setLang(item.code);
                          pause();
                        }}
                        className={cn(
                          "rounded-md border px-1.5 py-0.5 text-[9px] font-bold transition-colors",
                          lang === item.code
                            ? "border-[#18181B] bg-[#18181B] text-white"
                            : "border-stone-200 bg-white text-stone-600 hover:text-[#18181B]"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2.5 space-y-2">
                    <MenuRow
                      image={HERO_DISHES.paneer.image}
                      name={HERO_DISHES.paneer.name[lang]}
                      detail={`${HERO_DISHES.paneer.portion[lang]} · Veg`}
                      price={HERO_DISHES.paneer.price}
                      mode={menuMode}
                    />
                    <MenuRow
                      name={HERO_DISHES.naan.name[lang]}
                      detail={`${HERO_DISHES.naan.portion[lang]} · Tandoor`}
                      price={HERO_DISHES.naan.price}
                      mode={menuMode}
                    />
                  </div>

                  <div className="mt-auto pt-3">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#18181B] px-3 py-2.5 text-white">
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-stone-300">
                          Round 1
                        </p>
                        <p className="text-sm font-extrabold tabular-nums">
                          <Money value={HERO_DEMO.roundOneTotal} />
                        </p>
                      </div>
                      <span className="rounded-full bg-[#E15A2B] px-2 py-0.5 text-[9px] font-bold">
                        {menuMode === "ordering" ? "Send to kitchen" : "View-only"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeId === "kitchen" && (
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#18181B]">Live orders</p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        {HERO_DEMO.table} · 2 open tickets
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-900">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      Cooking
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-extrabold text-[#18181B]">
                          {HERO_DEMO.roundOneLabel}
                        </p>
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                          Preparing
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] font-semibold text-stone-500">
                        {HERO_DEMO.table} · {HERO_DEMO.sentAt}
                      </p>
                      <div className="mt-2 space-y-0.5 text-[10px] text-stone-600">
                        <p>1× Paneer Tikka Masala (Half)</p>
                        <p>2× Butter Naan</p>
                      </div>
                      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-stone-100">
                        <div className="h-full w-2/3 rounded-full bg-amber-500" />
                      </div>
                    </div>

                    <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-extrabold text-[#18181B]">
                          {HERO_DEMO.roundTwoLabel}
                        </p>
                        <span className="rounded-full border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[9px] font-bold text-orange-800">
                          New
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] font-semibold text-stone-500">
                        {HERO_DEMO.table} · 8:02 PM
                      </p>
                      <div className="mt-2 space-y-0.5 text-[10px] text-stone-600">
                        <p>1× Dal Makhani (Half)</p>
                      </div>
                      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-stone-100">
                        <div className="h-full w-1/4 rounded-full bg-[#E15A2B]" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-3">
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[10px] font-semibold leading-4 text-emerald-800">
                      Status changes reach the guest phone and the counter instantly.
                    </div>
                  </div>
                </div>
              )}

              {activeId === "bills" && (
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#18181B]">
                        {HERO_DEMO.table} · Running bill
                      </p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        One session · two rounds
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                      Open
                    </span>
                  </div>

                  <div className="mt-3 divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white">
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-[11px]">
                      <div>
                        <p className="font-bold text-[#18181B]">Round 1 · {HERO_DEMO.roundOneLabel}</p>
                        <p className="mt-0.5 text-[10px] text-stone-500">Paneer Tikka Masala · Butter Naan</p>
                      </div>
                      <span className="font-bold text-[#18181B] tabular-nums">
                        <Money value={HERO_DEMO.roundOneTotal} />
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-[11px]">
                      <div>
                        <p className="font-bold text-[#18181B]">Round 2 · {HERO_DEMO.roundTwoLabel}</p>
                        <p className="mt-0.5 text-[10px] text-stone-500">Dal Makhani · Half</p>
                      </div>
                      <span className="font-bold text-[#18181B] tabular-nums">
                        <Money value={HERO_DEMO.roundTwoTotal} />
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3">
                    <div className="flex items-end justify-between gap-2 border-t border-stone-200 pt-3">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">
                          Table total
                        </p>
                        <p className="text-lg font-extrabold text-[#18181B] tabular-nums">
                          <Money value={HERO_DEMO.tableTotal} />
                        </p>
                      </div>
                      <span className="inline-flex min-h-9 items-center rounded-lg bg-[#18181B] px-3 text-[10px] font-bold text-white">
                        Settle & close
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeId === "payments" && (
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#18181B]">Payment received</p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        {HERO_DEMO.table} · {HERO_DEMO.tableTotal}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl border border-stone-200 bg-white p-3.5">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">
                      Amount settled
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-[#18181B] tabular-nums">
                      <Money value={HERO_DEMO.tableTotal} />
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-200 pt-2.5">
                      <div>
                        <p className="text-[11px] font-bold text-[#18181B]">Direct UPI</p>
                        <p className="mt-0.5 text-[10px] text-stone-500">royaltandoor@okaxis</p>
                      </div>
                      <span className="rounded-full bg-[#E15A2B]/10 px-2 py-0.5 text-[9px] font-bold text-[#C94A1E]">
                        0% commission
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-2">
                      <Receipt className="h-4 w-4 shrink-0 text-[#E15A2B]" />
                      <div>
                        <p className="text-[10px] font-bold text-[#18181B]">Print 58mm bill</p>
                        <p className="text-[9px] text-stone-500">Thermal receipt</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-2">
                      <ShoppingBag className="h-4 w-4 shrink-0 text-[#E15A2B]" />
                      <div>
                        <p className="text-[10px] font-bold text-[#18181B]">WhatsApp receipt</p>
                        <p className="text-[9px] text-stone-500">Sent to guest</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-3">
                    <div className="rounded-lg bg-emerald-50 px-2.5 py-2 text-[10px] font-semibold leading-4 text-emerald-800">
                      Table 4 closes cleanly. The next guests start a fresh session.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {showControls && (
        <div className="border-t border-stone-200 bg-[#FAF8F5] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  playing ? "bg-emerald-500" : "bg-stone-300"
                )}
              />
              <p className="min-w-0 text-[11px] font-semibold leading-4 text-stone-700">
                {step.caption}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause capabilities demonstration" : "Play capabilities demonstration"}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950 sm:min-h-8"
              >
                {playing ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                onClick={replay}
                aria-label="Replay capabilities demonstration"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950 sm:min-h-8"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replay
              </button>
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <div aria-hidden="true" className="h-0.5 flex-1 overflow-hidden rounded-full bg-stone-200">
              <div
                ref={progressRef}
                className="h-full origin-left rounded-full bg-[#E15A2B]"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-[#C94A1E]">
              {step.label} · 14s
            </span>
          </div>

          <p className="mt-1.5 text-[10px] leading-4 text-stone-500">
            Demo data only. Pauses offscreen and when the tab is hidden. Click any capability to
            hold it.
          </p>
        </div>
        )}
      </div>
    </div>
  );
}
