"use client";

import * as React from "react";
import Image from "next/image";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  ScanLine,
  Smartphone,
  Utensils,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";

type StoryStepId = 0 | 1 | 2 | 3;
type TicketStatus = "RECEIVED" | "PREPARING" | "SERVED";

interface StoryDish {
  id: string;
  name: string;
  price: number;
  isVeg: boolean;
  note: string;
}

const STORY_DISHES: StoryDish[] = [
  { id: "paneer", name: "Paneer Tikka Angara", price: 260, isVeg: true, note: "Smoked tandoori" },
  { id: "dal", name: "Dal Makhani Handi", price: 220, isVeg: true, note: "Slow-simmered" },
  { id: "naan", name: "Garlic Butter Naan", price: 55, isVeg: true, note: "Crisp clay oven" },
];

const CHAPTERS = [
  {
    id: 0 as StoryStepId,
    number: "01",
    time: "7:42 PM",
    title: "Scan at the table",
    summary:
      "Guests sit at Table 4 and point their phone camera at the printed QR stand. No app download or login needed.",
    icon: QrCode,
    guestTag: "Table 4 Tent Card",
    appTag: "Scan Logged",
  },
  {
    id: 1 as StoryStepId,
    number: "02",
    time: "7:43 PM",
    title: "Browse & send order",
    summary:
      "Your live menu opens in their mobile browser. Updated prices and sold-out tags appear immediately without reprinting cards.",
    icon: Smartphone,
    guestTag: "Guest Phone Menu",
    appTag: "Menu Synced",
  },
  {
    id: 2 as StoryStepId,
    number: "03",
    time: "7:44 PM",
    title: "Prepare & update kitchen",
    summary:
      "The order arrives on your Tablory Live Orders screen with the exact table number. Staff move it from Received to Preparing to Served.",
    icon: Utensils,
    guestTag: "Guest Status View",
    appTag: "Live Kitchen Ticket",
  },
  {
    id: 3 as StoryStepId,
    number: "04",
    time: "8:18 PM",
    title: "Settle via your UPI or counter",
    summary:
      "Guests pay directly to your merchant UPI ID or at the counter. Staff verify payment in your dashboard with zero Tablory order commission.",
    icon: IndianRupee,
    guestTag: "Direct UPI / Counter",
    appTag: "Staff Verification",
  },
] as const;

export function DinnerStoryWalkthrough({
  qrDataUrl,
  demoUrl,
}: {
  qrDataUrl: string;
  demoUrl: string;
}) {
  const [activeStep, setActiveStep] = React.useState<StoryStepId>(0);
  const [autoPlay, setAutoPlay] = React.useState(true);
  const [cart, setCart] = React.useState<Record<string, number>>({
    paneer: 2,
    dal: 1,
    naan: 2,
  });
  const [ticketStatus, setTicketStatus] = React.useState<TicketStatus>("PREPARING");
  const [paymentMode, setPaymentMode] = React.useState<"UPI" | "CASH">("UPI");
  const [paymentVerified, setPaymentVerified] = React.useState(false);

  React.useEffect(() => {
    if (!autoPlay) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (((prev + 1) % CHAPTERS.length) as StoryStepId));
    }, 5200);

    return () => window.clearInterval(timer);
  }, [autoPlay]);

  function selectStep(step: StoryStepId, pauseAuto = true) {
    setActiveStep(step);
    if (pauseAuto) setAutoPlay(false);
  }

  function updateDishQty(dishId: string, delta: number) {
    setAutoPlay(false);
    setCart((prev) => {
      const current = prev[dishId] ?? 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [dishId]: next };
    });
  }

  const orderedItems = STORY_DISHES.filter((dish) => (cart[dish.id] ?? 0) > 0).map((dish) => ({
    ...dish,
    qty: cart[dish.id] ?? 0,
  }));

  const safeOrderItems =
    orderedItems.length > 0
      ? orderedItems
      : [{ ...STORY_DISHES[0], qty: 1 }];

  const orderTotal = safeOrderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalCount = safeOrderItems.reduce((sum, item) => sum + item.qty, 0);
  const currentChapter = CHAPTERS[activeStep];

  return (
    <div className="mt-5 grid gap-4 sm:mt-6 lg:grid-cols-12 lg:items-stretch lg:gap-6">
      {/* Mobile-only compact 4-step segmented selector + active chapter caption above the stage */}
      <div className="space-y-2.5 lg:hidden">
        <div
          role="tablist"
          aria-label="Dinner service story steps"
          className="grid grid-cols-4 gap-1.5 rounded-xl border border-stone-200 bg-white p-1"
        >
          {CHAPTERS.map((chapter) => {
            const isActive = activeStep === chapter.id;
            const shortLabel =
              chapter.id === 0
                ? "Scan"
                : chapter.id === 1
                  ? "Order"
                  : chapter.id === 2
                    ? "Kitchen"
                    : "Settle";
            return (
              <button
                key={chapter.number}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectStep(chapter.id, true)}
                className={cn(
                  "flex min-h-10 flex-col items-center justify-center rounded-lg px-1 py-1 text-center transition-colors",
                  isActive
                    ? "bg-[#E15A2B] text-white"
                    : "text-stone-600 hover:bg-stone-50 hover:text-stone-950"
                )}
              >
                <span className="text-[10px] font-extrabold leading-none opacity-85 tabular-nums">
                  {chapter.number}
                </span>
                <span className="mt-0.5 text-xs font-bold leading-tight">{shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#C94A1E]">
              {currentChapter.number} · {currentChapter.time}
            </span>
            <button
              type="button"
              onClick={() => setAutoPlay((prev) => !prev)}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-stone-200 bg-[#FAF8F5] px-2.5 text-[11px] font-bold text-stone-700"
            >
              <RefreshCw className={cn("h-3 w-3", autoPlay && "animate-spin")} />
              {autoPlay ? "Pause" : "Play"}
            </button>
          </div>
          <p className="mt-1 text-base font-bold text-stone-950">{currentChapter.title}</p>
          <p className="mt-1 text-sm leading-5 text-stone-600">{currentChapter.summary}</p>
        </div>
      </div>

      {/* Desktop Left column: 4-Chapter Interactive Story Timeline */}
      <div className="hidden flex-col justify-between gap-3 lg:col-span-5 lg:flex">
        <div className="space-y-2.5">
          {CHAPTERS.map((chapter) => {
            const isActive = activeStep === chapter.id;
            const Icon = chapter.icon;
            return (
              <button
                key={chapter.number}
                type="button"
                aria-current={isActive ? "step" : undefined}
                onClick={() => selectStep(chapter.id, true)}
                className={cn(
                  "group relative w-full overflow-hidden rounded-xl border text-left transition-all duration-200",
                  "px-4 py-3.5 sm:px-5 sm:py-4",
                  isActive
                    ? "border-[#E15A2B] bg-white shadow-[0_12px_30px_-20px_rgba(225,90,43,0.45)]"
                    : "border-stone-200 bg-[#FAF8F5]/70 hover:border-stone-300 hover:bg-white"
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums transition-colors",
                      isActive
                        ? "border-[#E15A2B] bg-[#E15A2B] text-white"
                        : "border-stone-200 bg-white text-stone-600 group-hover:border-stone-300 group-hover:text-stone-950"
                    )}
                  >
                    {chapter.number}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider",
                          isActive ? "text-[#C94A1E]" : "text-stone-500"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {chapter.time}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[11px] font-semibold",
                          isActive
                            ? "bg-orange-50 text-[#C94A1E]"
                            : "bg-stone-100 text-stone-500"
                        )}
                      >
                        {chapter.appTag}
                      </span>
                    </div>

                    <h3 className="mt-1 text-base font-bold text-stone-950">
                      {chapter.title}
                    </h3>
                    <p
                      className={cn(
                        "mt-1 text-sm leading-6 transition-colors",
                        isActive ? "text-stone-700" : "text-stone-500"
                      )}
                    >
                      {chapter.summary}
                    </p>
                  </div>
                </div>

                {isActive && autoPlay && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-orange-100"
                  >
                    <span
                      key={chapter.id}
                      className="story-progress-bar block h-full w-full origin-left bg-[#E15A2B]"
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-stone-600">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                autoPlay ? "animate-pulse bg-emerald-600" : "bg-stone-300"
              )}
            />
            <span className="font-medium">
              {autoPlay ? "Auto-playing Table 4 story" : "Interactive mode — click any step"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-stone-200 bg-[#FAF8F5] px-2.5 py-1 font-bold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950"
          >
            <RefreshCw className={cn("h-3 w-3", autoPlay && "animate-spin")} />
            {autoPlay ? "Pause tour" : "Auto-play"}
          </button>
        </div>
      </div>

      {/* Right column: Dual-Perspective Live Tablory App Stage */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_18px_42px_-30px_rgba(24,24,27,0.5)] lg:col-span-7">
        {/* Top Stage Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-950 px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1 text-xs font-bold tracking-wide text-amber-300">
              STEP {currentChapter.number} / 04
            </span>
            <p className="text-sm font-semibold text-stone-100">
              {currentChapter.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                selectStep((((activeStep + CHAPTERS.length - 1) % CHAPTERS.length) as StoryStepId))
              }
              className="inline-flex min-h-9 items-center rounded-md border border-stone-700 px-3 text-xs font-semibold text-stone-200 transition-colors hover:bg-white/10"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => selectStep((((activeStep + 1) % CHAPTERS.length) as StoryStepId))}
              className="inline-flex min-h-9 items-center gap-1 rounded-md bg-[#E15A2B] px-3 text-xs font-bold text-white transition-colors hover:bg-[#C94A1E]"
            >
              Next
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Split Interactive Canvas: Guest Experience vs Restaurant Tablory App */}
        <div className="grid flex-1 gap-3 bg-[#FAF8F5] p-3 sm:gap-4 sm:p-5 md:grid-cols-2">
          {/* PANE A: GUEST VIEW */}
          <div className="flex flex-col rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2.5 sm:px-3.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                What your guest sees
              </span>
              <span className="rounded bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-[#C94A1E]">
                {currentChapter.guestTag}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
              {activeStep === 0 && (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  {/* Realistic Table 4 QR Stand with real scannable QR */}
                  <div className="relative w-full max-w-[210px] overflow-hidden rounded-xl border border-stone-200 bg-white p-3.5 shadow-[0_14px_30px_-24px_rgba(24,24,27,0.55)]">
                    <div className="-mx-3.5 -mt-3.5 h-1.5 bg-[#E15A2B]" />
                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold">
                      <span className="text-stone-900">The Royal Tandoor</span>
                      <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[#C94A1E]">
                        Table 4
                      </span>
                    </div>

                    <div className="relative mx-auto mt-3 w-fit rounded-lg border border-stone-200 bg-white p-2">
                      {/* Camera scan corner brackets */}
                      <span className="pointer-events-none absolute -left-1 -top-1 h-3 w-3 rounded-tl border-l-2 border-t-2 border-[#E15A2B]" />
                      <span className="pointer-events-none absolute -right-1 -top-1 h-3 w-3 rounded-tr border-r-2 border-t-2 border-[#E15A2B]" />
                      <span className="pointer-events-none absolute -bottom-1 -left-1 h-3 w-3 rounded-bl border-b-2 border-l-2 border-[#E15A2B]" />
                      <span className="pointer-events-none absolute -bottom-1 -right-1 h-3 w-3 rounded-br border-b-2 border-r-2 border-[#E15A2B]" />

                      <div className="relative h-[120px] w-[120px] overflow-hidden">
                        <Image
                          src={qrDataUrl}
                          alt="Live scannable QR code for Table 4 demo menu"
                          width={120}
                          height={120}
                          unoptimized
                          className="h-[120px] w-[120px]"
                        />
                        <div
                          aria-hidden="true"
                          className="qr-scan-beam pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#E15A2B] to-transparent"
                        />
                      </div>
                    </div>

                    <p className="mt-2.5 text-[11px] font-extrabold tracking-wide text-stone-800">
                      SCAN TO VIEW MENU &amp; ORDER
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      Point your phone camera now — opens real demo
                    </p>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                    <TrackedDemoLink
                      href={demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventParams={{ placement: "dinner_story_walkthrough" }}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-bold text-stone-800 transition-colors hover:border-[#E15A2B] hover:text-[#C94A1E]"
                    >
                      Open guest menu
                      <ExternalLink className="h-3 w-3" />
                    </TrackedDemoLink>
                    <button
                      type="button"
                      onClick={() => selectStep(1)}
                      className="inline-flex items-center gap-1 rounded-md bg-stone-950 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-stone-800"
                    >
                      Simulate scan
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between rounded-lg bg-stone-950 px-3 py-2 text-white">
                      <div>
                        <p className="text-xs font-bold">The Royal Tandoor</p>
                        <p className="text-[11px] text-stone-300">Table 4 · Open in browser</p>
                      </div>
                      <span className="rounded bg-[#E15A2B] px-2 py-0.5 text-[11px] font-bold">
                        Live menu
                      </span>
                    </div>

                    <ul className="mt-3 divide-y divide-stone-100 rounded-lg border border-stone-200">
                      {STORY_DISHES.map((dish) => {
                        const qty = cart[dish.id] ?? 0;
                        return (
                          <li
                            key={dish.id}
                            className="flex items-center justify-between gap-2 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border border-emerald-700"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" />
                                </span>
                                <p className="truncate text-xs font-bold text-stone-900">
                                  {dish.name}
                                </p>
                              </div>
                              <p className="mt-0.5 text-[11px] text-stone-500">
                                {dish.note} ·{" "}
                                <span className="font-bold text-stone-800 tabular-nums">
                                  {formatCurrency(dish.price, "INR")}
                                </span>
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center rounded-md border border-stone-200 bg-[#FAF8F5] p-0.5">
                              <button
                                type="button"
                                onClick={() => updateDishQty(dish.id, -1)}
                                aria-label={`Remove ${dish.name}`}
                                className="flex h-7 w-7 items-center justify-center rounded text-stone-600 hover:bg-white"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-5 text-center text-xs font-bold text-stone-950 tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateDishQty(dish.id, 1)}
                                aria-label={`Add ${dish.name}`}
                                className="flex h-7 w-7 items-center justify-center rounded text-stone-600 hover:bg-white"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectStep(2)}
                    className="mt-3 flex min-h-10 w-full items-center justify-between rounded-lg bg-[#E15A2B] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#C94A1E]"
                  >
                    <span>
                      {totalCount} {totalCount === 1 ? "dish" : "dishes"} ·{" "}
                      {formatCurrency(orderTotal, "INR")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      Send to kitchen
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </div>
              )}

              {activeStep === 2 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="rounded-lg border border-stone-200 bg-[#FAF8F5] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-stone-900">Order #DEMO-104</span>
                        <span
                          className={cn(
                            "rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                            ticketStatus === "RECEIVED" && "bg-orange-50 text-[#C94A1E]",
                            ticketStatus === "PREPARING" && "bg-amber-50 text-amber-800",
                            ticketStatus === "SERVED" && "bg-emerald-50 text-emerald-700"
                          )}
                        >
                          {ticketStatus === "RECEIVED" && "Order received"}
                          {ticketStatus === "PREPARING" && "Preparing"}
                          {ticketStatus === "SERVED" && "Served"}
                        </span>
                      </div>

                      <p className="mt-2 text-xs leading-5 text-stone-600">
                        {ticketStatus === "RECEIVED" &&
                          "Your Table 4 order reached the kitchen screen."}
                        {ticketStatus === "PREPARING" &&
                          "The kitchen marked your dishes as preparing. Tap buttons on the right to see live updates."}
                        {ticketStatus === "SERVED" &&
                          "Your dishes have been marked served at Table 4."}
                      </p>

                      {/* Progress track */}
                      <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
                        {(["RECEIVED", "PREPARING", "SERVED"] as const).map((stepState, idx) => {
                          const currentIndex =
                            ticketStatus === "RECEIVED"
                              ? 0
                              : ticketStatus === "PREPARING"
                                ? 1
                                : 2;
                          const done = idx <= currentIndex;
                          return (
                            <div
                              key={stepState}
                              className={cn(
                                "rounded-md border px-1.5 py-1.5 transition-colors",
                                done
                                  ? "border-[#E15A2B]/30 bg-white text-stone-900"
                                  : "border-stone-200 bg-stone-100/60 text-stone-400"
                              )}
                            >
                              {stepState === "RECEIVED"
                                ? "Received"
                                : stepState === "PREPARING"
                                  ? "Preparing"
                                  : "Served"}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-lg border border-stone-200 p-3 text-xs">
                      <p className="font-bold text-stone-800">Ordered for Table 4</p>
                      {safeOrderItems.map((item) => (
                        <div key={item.id} className="flex justify-between text-stone-600">
                          <span>
                            <strong className="text-stone-900 tabular-nums">{item.qty}×</strong>{" "}
                            {item.name}
                          </span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {formatCurrency(item.price * item.qty, "INR")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectStep(3)}
                    className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-bold text-stone-800 transition-colors hover:bg-stone-50"
                  >
                    Proceed to bill settlement
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {activeStep === 3 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#FAF8F5] px-3 py-2.5">
                      <div>
                        <p className="text-xs font-bold text-stone-900">Table 4 Bill</p>
                        <p className="text-[11px] text-stone-500">Order #DEMO-104</p>
                      </div>
                      <p className="text-lg font-extrabold text-stone-950 tabular-nums">
                        {formatCurrency(orderTotal, "INR")}
                      </p>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPlay(false);
                          setPaymentMode("UPI");
                          setPaymentVerified(false);
                        }}
                        className={cn(
                          "rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors",
                          paymentMode === "UPI"
                            ? "border-[#E15A2B] bg-orange-50 text-[#C94A1E]"
                            : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                        )}
                      >
                        Direct UPI QR
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPlay(false);
                          setPaymentMode("CASH");
                          setPaymentVerified(false);
                        }}
                        className={cn(
                          "rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors",
                          paymentMode === "CASH"
                            ? "border-[#E15A2B] bg-orange-50 text-[#C94A1E]"
                            : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                        )}
                      >
                        Counter / Cash
                      </button>
                    </div>

                    {paymentMode === "UPI" ? (
                      <div className="mt-3 flex items-center gap-3 rounded-lg border border-stone-200 bg-white p-3">
                        <div className="shrink-0 rounded-md border border-stone-200 p-1">
                          <Image
                            src={qrDataUrl}
                            alt="Sample restaurant UPI payment QR illustration"
                            width={68}
                            height={68}
                            unoptimized
                            className="h-[68px] w-[68px]"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900">
                            Scan with GPay, PhonePe, Paytm
                          </p>
                          <p className="mt-0.5 truncate text-[11px] font-medium text-stone-500">
                            UPI: royaltandoor@okaxis
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                            Goes straight to your account
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-lg border border-stone-200 bg-[#FAF8F5] p-3">
                        <p className="text-xs font-bold text-stone-900">
                          Pay at reception counter
                        </p>
                        <p className="mt-1 text-xs leading-5 text-stone-600">
                          Guest selects cash or counter settlement; staff collect and mark Table 4
                          paid in Live Orders.
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="mt-3 text-[11px] leading-4 text-stone-500">
                    Sample settlement flow — Tablory records payment intent for staff verification.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* PANE B: YOUR RESTAURANT TABLORY APP */}
          <div className="flex flex-col rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2.5 sm:px-3.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Your Tablory App
              </span>
              <span className="inline-flex items-center gap-1.5 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                {currentChapter.appTag}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
              {activeStep === 0 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="rounded-lg border border-stone-200 bg-stone-950 p-3.5 text-white">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ScanLine className="h-4 w-4 text-[#E15A2B]" />
                          <span className="text-xs font-bold">Scan Activity</span>
                        </div>
                        <span className="text-[11px] text-stone-400">Live</span>
                      </div>
                      <p className="mt-2.5 text-sm font-bold text-white">
                        Table 4 scanned their QR code
                      </p>
                      <p className="mt-1 text-xs text-stone-300">
                        Guest opened <span className="font-semibold text-amber-300">Modern Card</span>{" "}
                        menu in mobile browser.
                      </p>
                    </div>

                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-stone-500">
                      Your active tables
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {[
                        { table: "Table 1", state: "Ready" },
                        { table: "Table 4", state: "Browsing", active: true },
                        { table: "Table 9", state: "Ready" },
                      ].map((t) => (
                        <div
                          key={t.table}
                          className={cn(
                            "rounded-lg border p-2.5 text-center",
                            t.active
                              ? "border-[#E15A2B] bg-orange-50/70"
                              : "border-stone-200 bg-[#FAF8F5]"
                          )}
                        >
                          <p className="text-xs font-bold text-stone-900">{t.table}</p>
                          <p
                            className={cn(
                              "mt-0.5 text-[11px] font-semibold",
                              t.active ? "text-[#C94A1E]" : "text-stone-500"
                            )}
                          >
                            {t.state}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-stone-200 bg-[#FAF8F5] px-3 py-2.5 text-xs leading-5 text-stone-600">
                    Each table has its own generated QR code (PNG + printable A5 PDF ready in your
                    dashboard).
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        Dashboard Menu Control
                      </p>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Instant sync
                      </span>
                    </div>

                    <div className="mt-2.5 divide-y divide-stone-100 rounded-lg border border-stone-200">
                      {[
                        { name: "Paneer Tikka Angara", price: "₹260", available: true },
                        { name: "Dal Makhani Handi", price: "₹220", available: true },
                        { name: "Malai Kofta", price: "₹250", available: false },
                      ].map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <span className="truncate font-semibold text-stone-800">{item.name}</span>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-bold text-stone-900 tabular-nums">
                              {item.price}
                            </span>
                            <span
                              className={cn(
                                "rounded px-1.5 py-0.5 text-[11px] font-bold",
                                item.available
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-stone-100 text-stone-500"
                              )}
                            >
                              {item.available ? "In stock" : "Sold out"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 rounded-lg border border-stone-200 bg-[#FAF8F5] p-3">
                      <p className="text-xs font-bold text-stone-900">
                        Why owners switch to Tablory
                      </p>
                      <p className="mt-1 text-xs leading-5 text-stone-600">
                        Change any price or hide sold-out dishes once in your dashboard — guests at
                        every table see the update right away without reprinting menus.
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] text-stone-500">
                    Try adjusting dish quantities on the left — your order ticket updates live.
                  </p>
                </div>
              )}

              {activeStep === 2 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Bell className="h-4 w-4 text-[#E15A2B]" />
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-800">
                          Live Orders Ticket
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#C94A1E]">Table 4</span>
                    </div>

                    <div className="mt-2.5 rounded-lg border border-stone-200 bg-[#FAF8F5] p-3.5">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                        <div>
                          <p className="text-sm font-extrabold text-stone-950">Table 4 · #DEMO-104</p>
                          <p className="text-[11px] text-stone-500">Round 1 · Just received</p>
                        </div>
                        <span className="text-sm font-extrabold text-stone-950 tabular-nums">
                          {formatCurrency(orderTotal, "INR")}
                        </span>
                      </div>

                      <ul className="mt-2.5 space-y-1.5 text-xs text-stone-700">
                        {safeOrderItems.map((item) => (
                          <li key={item.id} className="flex justify-between">
                            <span>
                              <strong className="text-stone-950 tabular-nums">{item.qty}×</strong>{" "}
                              {item.name}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {formatCurrency(item.price * item.qty, "INR")}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        Tap to update kitchen status
                      </p>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        {(["RECEIVED", "PREPARING", "SERVED"] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              setAutoPlay(false);
                              setTicketStatus(status);
                            }}
                            className={cn(
                              "rounded-md py-2 text-xs font-bold transition-colors",
                              ticketStatus === status
                                ? "bg-stone-950 text-white"
                                : "border border-stone-300 bg-white text-stone-600 hover:bg-stone-50"
                            )}
                          >
                            {status === "RECEIVED"
                              ? "Received"
                              : status === "PREPARING"
                                ? "Preparing"
                                : "Served"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] leading-4 text-stone-500">
                    Works on any existing phone, kitchen tablet, or billing counter PC.
                  </p>
                </div>
              )}

              {activeStep === 3 && (
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="rounded-lg border border-stone-200 bg-[#FAF8F5] p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-600">
                          Table 4 Settlement
                        </p>
                        <span
                          className={cn(
                            "rounded px-2 py-0.5 text-[11px] font-bold",
                            paymentVerified
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          )}
                        >
                          {paymentVerified ? "Verified & Paid" : "Awaiting staff check"}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 border-t border-stone-200 pt-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-stone-500">Order total</span>
                          <span className="font-bold text-stone-950 tabular-nums">
                            {formatCurrency(orderTotal, "INR")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone-500">Selected method</span>
                          <span className="font-bold text-stone-900">
                            {paymentMode === "UPI" ? "Direct Merchant UPI" : "Counter / Cash"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone-500">Tablory order commission</span>
                          <span className="font-bold text-emerald-700">₹0 (Flat plan only)</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        setPaymentVerified((prev) => !prev);
                      }}
                      className={cn(
                        "mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors",
                        paymentVerified
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "bg-stone-950 text-white hover:bg-stone-800"
                      )}
                    >
                      {paymentVerified ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Verified · Table 4 settled
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          Verify payment &amp; close Table 4
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-3 text-[11px] leading-4 text-stone-500">
                    Your UPI provider&apos;s own terms apply. Tablory never holds guest funds or
                    deducts a per-order cut.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
