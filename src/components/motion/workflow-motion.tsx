"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Utensils,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import {
  HERO_DEMO,
  HERO_DISHES,
  HERO_LANGS,
  type HeroLang,
} from "./motion-config";
import { useDemoTimeline, type DemoTimelineStep } from "./use-demo-timeline";

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 5.14v14l11-7-11-7z" />
    </svg>
  );
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

type WorkflowStageId = "scan" | "order" | "prepare" | "bill" | "settle";
type MobilePanelId = "guest" | "kitchen" | "counter";

const STAGE_TO_PANEL: Record<WorkflowStageId, MobilePanelId> = {
  scan: "guest",
  order: "guest",
  prepare: "kitchen",
  bill: "guest",
  settle: "counter",
};

interface WorkflowStage extends DemoTimelineStep {
  id: WorkflowStageId;
  stepNum: string;
  label: string;
  summary: string;
}

const WORKFLOW_STAGES: readonly WorkflowStage[] = [
  {
    id: "scan",
    stepNum: "01",
    start: 0,
    duration: 2800,
    label: "Scan QR",
    summary: "Guest scans Table 4 QR in their mobile browser. Kitchen and counter are ready.",
  },
  {
    id: "order",
    stepNum: "02",
    start: 2800,
    duration: 2800,
    label: "Place order",
    summary:
      "Guest orders Paneer Tikka Masala (₹190) and 2× Butter Naan (₹110). KOT #104 fires and bill opens at ₹300.",
  },
  {
    id: "prepare",
    stepNum: "03",
    start: 5600,
    duration: 2800,
    label: "Kitchen prep",
    summary:
      "Kitchen marks KOT #104 preparing and ready. Guest sees live status while counter holds ₹300.",
  },
  {
    id: "bill",
    stepNum: "04",
    start: 8400,
    duration: 2800,
    label: "Add round 2",
    summary:
      "Guest adds Dal Makhani (₹160). KOT #105 joins the same Table 4 session and running bill updates to ₹460.",
  },
  {
    id: "settle",
    stepNum: "05",
    start: 11200,
    duration: 2800,
    label: "UPI settle",
    summary:
      "Staff verifies direct merchant UPI payment (0% commission). Counter marks ₹460 paid and Table 4 closes.",
  },
];

export interface WorkflowMotionProps {
  qrDataUrl: string;
  className?: string;
  autoPlay?: boolean;
  showControls?: boolean;
  showStageControls?: boolean;
}

export function WorkflowMotion({
  qrDataUrl,
  className,
  autoPlay = true,
}: WorkflowMotionProps) {
  const { stepIndex, step, playing, rootRef, toggle, replay, goToStep } = useDemoTimeline({
    steps: WORKFLOW_STAGES,
    autoPlay,
    reducedMotionFallbackStepId: "bill",
  });

  const [lang, setLang] = React.useState<HeroLang>("en-IN");
  const [mobilePanel, setMobilePanel] = React.useState<MobilePanelId>("guest");

  const activeStage = (step ?? WORKFLOW_STAGES[0]) as WorkflowStage;
  const stageId = activeStage.id;

  // Auto-select the most relevant operational panel whenever the 5-stage step advances
  React.useEffect(() => {
    setMobilePanel(STAGE_TO_PANEL[stageId]);
  }, [stageId]);

  function handleMobilePanelSelect(panel: MobilePanelId) {
    setMobilePanel(panel);
    if (playing) toggle();
  }

  function handlePrevStage() {
    goToStep((stepIndex - 1 + WORKFLOW_STAGES.length) % WORKFLOW_STAGES.length);
  }

  function handleNextStage() {
    goToStep((stepIndex + 1) % WORKFLOW_STAGES.length);
  }

  const isScan = stageId === "scan";
  const isOrder = stageId === "order";
  const isPrepare = stageId === "prepare";
  const isBill = stageId === "bill";
  const isSettle = stageId === "settle";

  const hasRoundOne = stepIndex >= 1;
  const hasRoundTwo = stepIndex >= 3;
  const currentTotal = isScan
    ? 0
    : hasRoundTwo
      ? HERO_DEMO.tableTotal
      : HERO_DEMO.roundOneTotal;

  return (
    <div ref={rootRef} className={cn("w-full", className)}>
      {/* Mobile Unified 5-Step Progress + Segmented Panel Switcher (< lg) */}
      <div className="space-y-3.5 lg:hidden">
        {/* 5-Segment Progress Bar + Current Stage Title */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#C94A1E] tabular-nums">
              Step {stepIndex + 1} of {WORKFLOW_STAGES.length} · {activeStage.label}
            </span>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause workflow demonstration" : "Play workflow demonstration"}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 text-[11px] font-semibold text-stone-700"
            >
              {playing ? <PauseIcon className="h-3 w-3" /> : <PlayIcon className="h-3 w-3" />}
              {playing ? "Pause" : "Play"}
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Workflow steps">
            {WORKFLOW_STAGES.map((stage, index) => (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={index === stepIndex}
                aria-label={`Step ${index + 1}: ${stage.label}`}
                onClick={() => goToStep(index)}
                className="group py-1.5 cursor-pointer"
              >
                <span
                  className={cn(
                    "block h-1.5 w-full rounded-full transition-colors duration-200",
                    index === stepIndex
                      ? "bg-[#E15A2B]"
                      : index < stepIndex
                        ? "bg-[#18181B]"
                        : "bg-stone-200"
                  )}
                />
              </button>
            ))}
          </div>
          <p className="text-sm leading-6 text-stone-600">{activeStage.summary}</p>
        </div>

        {/* Guest | Kitchen | Counter Segmented Tabs (Shared Live Session) */}
        <div
          role="tablist"
          aria-label="Live workflow screen"
          className="grid grid-cols-3 gap-1 rounded-xl border border-stone-200 bg-white p-1 text-xs font-bold"
        >
          {(
            [
              { id: "guest" as const, label: "Guest", icon: QrCode },
              { id: "kitchen" as const, label: "Kitchen", icon: Utensils },
              { id: "counter" as const, label: "Counter", icon: Receipt },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobilePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleMobilePanelSelect(tab.id)}
                className={cn(
                  "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg transition-colors cursor-pointer",
                  active
                    ? tab.id === "kitchen"
                      ? "bg-[#18181B] text-white"
                      : "bg-[#FDF0E9] text-[#C94A1E]"
                    : "text-stone-600"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop 5-Stage Connected Stepper (lg+, Preserved) */}
      <div className="hidden flex-col gap-5 border-b border-stone-200 pb-5 lg:flex lg:flex-row lg:items-center lg:justify-between">
        <ol
          role="tablist"
          aria-label="Service workflow stages"
          className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-2 lg:flex lg:flex-1 lg:items-center lg:gap-0"
        >
          {WORKFLOW_STAGES.map((stage, index) => {
            const isCurrent = index === stepIndex;
            const isCompleted = index < stepIndex;
            return (
              <li key={stage.id} className="flex items-center lg:flex-1 lg:last:flex-none">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => goToStep(index)}
                  className="group flex items-center gap-2.5 text-left focus:outline-none"
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-200",
                      isCurrent
                        ? "bg-[#E15A2B] text-white"
                        : isCompleted
                          ? "bg-[#18181B] text-white"
                          : "border border-stone-300 bg-white text-stone-500 group-hover:border-stone-400"
                    )}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : stage.stepNum}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap text-[13px] font-semibold transition-colors",
                      isCurrent
                        ? "text-[#18181B]"
                        : isCompleted
                          ? "text-stone-700"
                          : "text-stone-400 group-hover:text-stone-600"
                    )}
                  >
                    {stage.label}
                  </span>
                </button>
                {index < WORKFLOW_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "mx-3 hidden h-px flex-1 transition-colors duration-300 lg:block",
                      isCompleted ? "bg-[#18181B]" : "bg-stone-200"
                    )}
                  />
                )}
              </li>
            );
          })}
        </ol>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause workflow demonstration" : "Play workflow demonstration"}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-300 hover:text-[#18181B]"
          >
            {playing ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={replay}
            aria-label="Replay workflow demonstration"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-300 hover:text-[#18181B]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>
      </div>

      {/* Desktop Live Stage Caption */}
      <p className="mt-4 hidden text-sm font-medium text-stone-600 lg:block">
        {activeStage.summary}
      </p>

      {/* Purpose-Specific 28% / 40% / 32% Operational Surfaces (1 active panel on mobile; all 3 on lg+) */}
      <div className="mt-4 grid grid-cols-1 gap-7 lg:mt-6 lg:grid-cols-[28fr_40fr_32fr] lg:items-start">
        {/* 1. GUEST INTERFACE (~28%) — Realistic Portrait Mobile Viewport */}
        <section
          aria-label="Guest mobile ordering interface"
          className={cn("min-w-0", mobilePanel !== "guest" && "hidden lg:block")}
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
              <QrCode className="h-3.5 w-3.5 text-[#E15A2B]" />
              Guest menu
            </span>
            <span className="text-xs text-stone-500">Table 4</span>
          </div>

          <div
            className={cn(
              "mx-auto flex min-h-[348px] w-full max-w-[310px] flex-col justify-between overflow-hidden rounded-[1.75rem] border bg-white transition-colors duration-300 lg:max-w-none",
              isScan || isOrder ? "border-[#E15A2B]" : "border-stone-300"
            )}
          >
            <div>
              {/* Mobile Top Bar */}
              <div className="border-b border-stone-100 bg-[#FAF8F5] px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg font-medium leading-tight text-[#18181B]">
                      Spice Garden
                    </p>
                    <p className="text-xs text-stone-500">Table 4 · Dine-in</p>
                  </div>
                  {qrDataUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={qrDataUrl}
                      alt="Table 4 QR"
                      className="h-9 w-9 rounded-md border border-stone-200 bg-white p-0.5"
                    />
                  ) : null}
                </div>

                <div className="mt-2.5 flex gap-1.5">
                  {HERO_LANGS.slice(0, 3).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLang(item.code)}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                        lang === item.code
                          ? "bg-[#18181B] text-white"
                          : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dish List */}
              <div className="divide-y divide-stone-100 px-4">
                <div className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                      <p className="truncate text-sm font-semibold text-[#18181B]">
                        {HERO_DISHES.paneer.name[lang]}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Half · ₹{HERO_DISHES.paneer.price}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold",
                      hasRoundOne
                        ? "bg-emerald-50 text-emerald-800"
                        : "border border-stone-200 text-stone-700"
                    )}
                  >
                    {hasRoundOne ? "×1" : "Add"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                      <p className="truncate text-sm font-semibold text-[#18181B]">
                        {HERO_DISHES.naan.name[lang]}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Each · ₹{HERO_DISHES.naan.price}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold",
                      hasRoundOne
                        ? "bg-emerald-50 text-emerald-800"
                        : "border border-stone-200 text-stone-700"
                    )}
                  >
                    {hasRoundOne ? "×2" : "Add"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                      <p className="truncate text-sm font-semibold text-[#18181B]">
                        {HERO_DISHES.dal.name[lang]}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Full · ₹{HERO_DISHES.dal.price}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold",
                      hasRoundTwo
                        ? "bg-orange-50 text-[#C94A1E]"
                        : "border border-stone-200 text-stone-500"
                    )}
                  >
                    {hasRoundTwo ? "×1" : "Add"}
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile Bottom Status Bar */}
            <div className="border-t border-stone-100 p-3">
              <div
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors",
                  isSettle
                    ? "bg-emerald-700 text-white"
                    : isPrepare
                      ? "bg-amber-600 text-white"
                      : hasRoundOne
                        ? "bg-[#E15A2B] text-white"
                        : "bg-stone-100 text-stone-700"
                )}
              >
                <span>
                  {isScan
                    ? "Browse & order"
                    : isOrder
                      ? "Round 1 sent"
                      : isPrepare
                        ? "Preparing in kitchen"
                        : isBill
                          ? "Round 2 added"
                          : "Paid via UPI"}
                </span>
                <span className="font-bold tabular-nums">₹{currentTotal}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. KITCHEN INTERFACE (~40%) — Wider Operational Display */}
        <section
          aria-label="Live kitchen display"
          className={cn("min-w-0", mobilePanel !== "kitchen" && "hidden lg:block")}
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
              <Utensils className="h-3.5 w-3.5 text-[#E15A2B]" />
              Kitchen display
            </span>
            <span className="text-xs text-stone-500">
              {isScan ? "Queue clear" : hasRoundTwo ? "2 active tickets" : "1 active ticket"}
            </span>
          </div>

          <div
            className={cn(
              "flex min-h-[348px] flex-col justify-between rounded-2xl border bg-[#18181B] p-5 text-white transition-colors duration-300",
              isPrepare ? "border-[#E15A2B]" : "border-stone-800"
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <p className="text-sm font-bold text-white">Live Kitchen Queue</p>
                  <p className="text-xs text-stone-400">Table 4 dine-in session</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-stone-200">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isScan ? "bg-stone-400" : isSettle ? "bg-emerald-400" : "bg-[#E15A2B]"
                    )}
                  />
                  {isScan ? "Waiting" : isSettle ? "All served" : "Live"}
                </span>
              </div>

              {isScan ? (
                <div className="flex h-[150px] flex-col items-center justify-center text-center lg:h-[204px]">
                  <Utensils className="h-5 w-5 text-stone-500" />
                  <p className="mt-2.5 text-sm font-semibold text-stone-200">No open tickets</p>
                  <p className="mt-1 text-xs text-stone-400">Queue is clear · Ready for Table 4</p>
                </div>
              ) : (
                <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                  {/* KOT #104 */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">KOT #104</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          isOrder
                            ? "bg-[#E15A2B]/25 text-[#F2A689]"
                            : isPrepare
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/20 text-emerald-300"
                        )}
                      >
                        {isOrder ? "New" : isPrepare ? "Preparing" : "Ready"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-400">Round 1 · 8:14 PM</p>
                    <ul className="mt-3 space-y-2 border-t border-white/10 pt-3 text-sm text-stone-200">
                      <li className="flex items-center justify-between gap-2">
                        <span>Paneer Tikka Masala (Half)</span>
                        <span className="font-bold text-white tabular-nums">×1</span>
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Butter Naan</span>
                        <span className="font-bold text-white tabular-nums">×2</span>
                      </li>
                    </ul>
                  </div>

                  {/* KOT #105 or Realistic Empty Queue Slot */}
                  {hasRoundTwo ? (
                    <div className="rounded-xl border border-[#E15A2B]/40 bg-[#E15A2B]/10 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">KOT #105</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            isSettle
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-[#E15A2B] text-white"
                          )}
                        >
                          {isSettle ? "Served" : "New"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-300">Round 2 · 8:28 PM</p>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-sm text-stone-100">
                        <span>Dal Makhani (Full)</span>
                        <span className="font-bold text-white tabular-nums">×1</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] p-4 text-center">
                      <span className="text-xs font-semibold text-stone-500">Ticket slot #2</span>
                      <span className="mt-1 text-[11px] text-stone-500">No pending KOT</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <Printer className="h-3.5 w-3.5" />
                58mm / 80mm thermal print ready
              </span>
              <span className="text-stone-300">Auto-routed</span>
            </div>
          </div>
        </section>

        {/* 3. COUNTER INTERFACE (~32%) — Compact Running Bill */}
        <section
          aria-label="Counter running bill"
          className={cn("min-w-0", mobilePanel !== "counter" && "hidden lg:block")}
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
              <Receipt className="h-3.5 w-3.5 text-[#E15A2B]" />
              Counter bill
            </span>
            <span className="text-xs text-stone-500">
              {isScan ? "No bill" : isSettle ? "Paid & closed" : "Open"}
            </span>
          </div>

          <div
            className={cn(
              "flex min-h-[348px] flex-col justify-between rounded-2xl border bg-white p-5 transition-colors duration-300",
              isBill || isSettle ? "border-[#E15A2B]" : "border-stone-200"
            )}
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3.5">
                <div>
                  <p className="font-serif text-xl text-[#18181B]">Table 4</p>
                  <p className="text-xs text-stone-500">Running table bill</p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                    isScan
                      ? "bg-stone-100 text-stone-500"
                      : isSettle
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-[#FAF8F5] text-[#18181B]"
                  )}
                >
                  {isSettle && <Check className="h-3 w-3" />}
                  {isScan ? "Idle" : isSettle ? "Paid" : "Open"}
                </span>
              </div>

              {isScan ? (
                <div className="flex h-[156px] flex-col items-center justify-center text-center">
                  <p className="text-sm font-semibold text-stone-700">No active bill</p>
                  <p className="mt-1 text-xs text-stone-500">Opens when Round 1 is placed</p>
                </div>
              ) : (
                <div className="mt-3 divide-y divide-stone-100 text-sm">
                  <div className="flex items-start justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold text-[#18181B]">Round 1 · KOT #104</p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Paneer Tikka Masala, 2× Butter Naan
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-[#18181B] tabular-nums">
                      ₹{HERO_DEMO.roundOneTotal}
                    </span>
                  </div>

                  {hasRoundTwo && (
                    <div className="flex items-start justify-between gap-3 py-3">
                      <div>
                        <p className="font-semibold text-[#18181B]">Round 2 · KOT #105</p>
                        <p className="mt-0.5 text-xs text-stone-500">Dal Makhani (Full)</p>
                      </div>
                      <span className="shrink-0 font-bold text-[#18181B] tabular-nums">
                        ₹{HERO_DEMO.roundTwoTotal}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-stone-200 pt-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs font-semibold text-stone-500">Total due</p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {isSettle ? "Direct merchant UPI" : "0% order commission"}
                  </p>
                </div>
                <p className="text-3xl font-extrabold tracking-[-0.03em] text-[#18181B] tabular-nums">
                  ₹{currentTotal}
                </p>
              </div>

              {isSettle && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5" />
                    Staff-verified UPI
                  </span>
                  <span>Session closed</span>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Mobile Step Navigation Bar: Previous | Replay | Next (< lg) */}
      <div className="mt-4 flex items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={handlePrevStage}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 text-xs font-semibold text-[#18181B] active:bg-stone-50 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Previous
        </button>

        <button
          type="button"
          onClick={replay}
          aria-label="Replay workflow demonstration"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-600 active:bg-stone-50 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Replay
        </button>

        <button
          type="button"
          onClick={handleNextStage}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#18181B] px-4 text-xs font-semibold text-white active:bg-[#2a2a2f] cursor-pointer"
        >
          Next
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
