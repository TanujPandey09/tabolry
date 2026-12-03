"use client";

import * as React from "react";
import { PauseIcon } from "@solar-icons/react/linear/pause";
import { PlayIcon } from "@solar-icons/react/linear/play";
import {
  Bell,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Table2,
  Utensils,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import {
  HERO_DEMO,
  HERO_DISHES,
  HERO_LANGS,
  HERO_PHASE_GROUPS,
  HERO_STEPS,
  MOTION,
  type HeroLang,
} from "./motion-config";
import { useDemoTimeline } from "./use-demo-timeline";

interface HeroProductMotionProps {
  qrDataUrl: string;
  className?: string;
  autoPlay?: boolean;
}

type TicketStatus = "Received" | "Preparing" | "Ready" | "Served";
type BillStatus = "open" | "verifying" | "settled";

const panelTransition: React.CSSProperties = {
  transition: `opacity ${MOTION.ui}ms ${MOTION.ease}, transform ${MOTION.ui}ms ${MOTION.ease}`,
};

function useAnimatedNumber(value: number, enabled: boolean, duration = MOTION.ui) {
  const [display, setDisplay] = React.useState(value);
  const displayRef = React.useRef(value);

  React.useEffect(() => {
    if (!enabled) {
      displayRef.current = value;
      setDisplay(value);
      return;
    }

    const from = displayRef.current;
    const to = value;
    if (from === to) return;

    const start = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (to - from) * eased);
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, enabled, value]);

  return display;
}

function panelClass(visible: boolean, hiddenTransform = "-translate-y-2") {
  return cn(
    "transition-[opacity,transform]",
    visible
      ? "translate-y-0 opacity-100"
      : cn("pointer-events-none opacity-0", hiddenTransform)
  );
}

function ticketTone(status: TicketStatus) {
  if (status === "Ready" || status === "Served") {
    return "border-emerald-300/25 bg-emerald-400/15 text-emerald-200";
  }
  if (status === "Preparing") {
    return "border-amber-300/25 bg-amber-400/15 text-amber-200";
  }
  return "border-orange-300/25 bg-orange-400/15 text-orange-200";
}

function billTone(status: BillStatus) {
  if (status === "settled") return "bg-emerald-100 text-emerald-800";
  if (status === "verifying") return "bg-amber-100 text-amber-800";
  return "bg-stone-100 text-stone-600";
}

function QuantityMark({ quantity }: { quantity: number }) {
  if (quantity <= 0) {
    return (
      <span className="flex h-8 w-[74px] shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-[10px] font-extrabold uppercase tracking-wide text-[#C94A1E]">
        Add
      </span>
    );
  }

  return (
    <span
      aria-label={`${quantity} selected`}
      className="flex h-8 w-[74px] shrink-0 items-center justify-between rounded-lg border border-[#E15A2B]/25 bg-white px-1 text-[#C94A1E]"
    >
      <span
        aria-hidden="true"
        className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FAF8F5]"
      >
        <Minus className="h-3 w-3" />
      </span>
      <span className="text-xs font-extrabold tabular-nums">{quantity}</span>
      <span
        aria-hidden="true"
        className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FAF8F5]"
      >
        <Plus className="h-3 w-3" />
      </span>
    </span>
  );
}

export function HeroProductMotion({
  qrDataUrl,
  className,
  autoPlay = true,
}: HeroProductMotionProps) {
  const {
    stepIndex,
    step,
    playing,
    reducedMotion,
    rootRef,
    progressRef,
    toggle,
    pause,
    replay,
  } = useDemoTimeline({
    steps: HERO_STEPS,
    autoPlay,
    reducedMotionFallbackStepId: "bill",
  });

  const [lang, setLang] = React.useState<HeroLang>("en-IN");

  const stepId = step?.id ?? "discover";
  const isDiscover = stepId === "discover";
  const orderStarted = stepIndex >= 1;
  const orderSent = stepIndex >= 2;
  const showTicket = stepIndex >= 2;
  const showBill = stepIndex >= 5;
  const isPreparing = stepId === "preparing";
  const isReady = stepId === "ready";
  const isBill = stepId === "bill";
  const isVerifying = stepId === "verifying";
  const isSettled = stepId === "settled";

  const activeGroupIndex = Math.max(
    0,
    HERO_PHASE_GROUPS.findIndex((group) =>
      (group.stepIds as readonly string[]).includes(stepId)
    )
  );
  const activeGroup = HERO_PHASE_GROUPS[activeGroupIndex] ?? HERO_PHASE_GROUPS[0];

  const ticketStatus: TicketStatus = isSettled
    ? "Served"
    : isVerifying
      ? "Served"
      : isReady || isBill
        ? "Ready"
        : isPreparing
          ? "Preparing"
          : "Received";

  const ticketMessage = isSettled
    ? "Served and added to the same table bill."
    : isVerifying
      ? "Served. Counter is verifying the payment."
      : isBill
        ? "Ready to serve at Table 4."
        : isReady
          ? "Chef marked the round ready."
          : isPreparing
            ? "Chef is preparing the dishes."
            : "Sent to the live kitchen screen.";

  const billStatus: BillStatus = isSettled ? "settled" : isVerifying ? "verifying" : "open";
  const billStatusLabel = isSettled ? "Settled" : isVerifying ? "Verifying" : "Open";

  const menuSubtotal = showBill
    ? HERO_DEMO.tableTotal
    : orderStarted
      ? HERO_DEMO.roundOneTotal
      : 0;
  const animatedMenuSubtotal = useAnimatedNumber(menuSubtotal, !reducedMotion, 320);
  const animatedTableTotal = useAnimatedNumber(
    showBill ? HERO_DEMO.tableTotal : 0,
    !reducedMotion,
    420
  );

  const footerLabel = isSettled
    ? "Table bill · settled"
    : isVerifying
      ? "Table bill · verifying"
      : showBill
        ? "2 rounds · same table"
        : isReady
          ? "Round 1 ready"
          : isPreparing
            ? "Round 1 in kitchen"
            : orderSent
              ? "Round 1 sent"
              : orderStarted
                ? "Round 1 draft"
                : "Guest menu · Table 4";

  const footerChip = isSettled
    ? "Paid"
    : isVerifying
      ? "Verifying"
      : showBill
        ? "Running"
        : isReady
          ? "Ready"
          : isPreparing
            ? "Preparing"
            : orderSent
              ? "In kitchen"
              : orderStarted
                ? "Draft"
                : "Ready";

  const footerChipTone = isSettled
    ? "bg-emerald-400/15 text-emerald-300"
    : isVerifying || isPreparing
      ? "bg-amber-400/15 text-amber-300"
      : showBill || orderSent
        ? "bg-white/10 text-white"
        : "bg-white/10 text-stone-300";

  function selectLanguage(nextLang: HeroLang) {
    setLang(nextLang);
    pause();
  }

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Animated demonstration of Table 4 ordering from scan to settlement"
      className={cn("w-full", className)}
    >
      <p className="sr-only">
        Table 4 scans the QR stand and opens the live menu. The guest adds one Paneer Tikka
        Masala and two Butter Naan for a ₹300 first round. The kitchen receives KOT #104 and moves
        it from Preparing to Ready. A second round with Dal Makhani joins the same table bill for
        ₹460. The counter verifies the UPI payment and settles Table 4.
      </p>

      <div className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-[#18181B]">
        <div className="relative h-[280px] w-full sm:h-[400px] lg:h-[540px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/landing/hero-indian-table.jpg"
            alt="Warm Indian restaurant dining table with Paneer Tikka and breads"
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18181B]/88 via-[#18181B]/28 to-[#18181B]/10" />
          <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#18181B]/55 to-transparent" />

          <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5">
            <div className="w-[92px] rounded-xl border border-stone-200/90 bg-[#FAF8F5] p-2 text-center shadow-lg sm:w-[136px] sm:p-3">
              <p className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#C94A1E] sm:text-[10px]">
                Table 4
              </p>
              <div className="relative mt-1.5 overflow-hidden rounded-lg border border-stone-200 bg-white p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="Table 4 QR code"
                  className="mx-auto h-16 w-16 object-contain sm:h-24 sm:w-24"
                  decoding="async"
                />
                <span className="pointer-events-none absolute left-1 top-1 h-2.5 w-2.5 rounded-tl border-l-2 border-t-2 border-[#E15A2B]" />
                <span className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 rounded-tr border-r-2 border-t-2 border-[#E15A2B]" />
                <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 rounded-bl border-b-2 border-l-2 border-[#E15A2B]" />
                <span className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 rounded-br border-b-2 border-r-2 border-[#E15A2B]" />
                {isDiscover && (
                  <span className="qr-scan-beam pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#E15A2B] to-transparent" />
                )}
              </div>
              <p className="mt-1.5 text-[8px] font-semibold text-stone-700 sm:text-[10px]">
                {isDiscover ? "Scanning…" : "Table 4 active"}
              </p>
            </div>
          </div>

          <div
            aria-hidden={!showTicket}
            style={panelTransition}
            className={cn(
              "absolute left-3 top-3 z-20 sm:left-5 sm:top-5",
              panelClass(showTicket)
            )}
          >
            <div className="w-[156px] rounded-xl border border-white/15 bg-[#18181B]/92 px-2.5 py-2 text-white shadow-lg backdrop-blur-md sm:w-[252px] sm:px-3.5 sm:py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/10 text-[#F3B18C] sm:h-6 sm:w-6">
                    <Bell className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold leading-tight sm:text-[11px]">
                      {HERO_DEMO.roundOneLabel}
                    </p>
                    <p className="text-[8px] font-medium leading-tight text-stone-300 sm:text-[9px]">
                      Table 4 · Round 1
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide sm:text-[9px]",
                    ticketTone(ticketStatus)
                  )}
                >
                  {ticketStatus}
                </span>
              </div>

              <div className="mt-2 hidden space-y-1 border-t border-white/10 pt-2 text-[10px] sm:block">
                <p className="flex justify-between gap-2">
                  <span>
                    <strong className="tabular-nums">1×</strong> Paneer Tikka (Half)
                  </span>
                  <span className="font-semibold tabular-nums">₹190</span>
                </p>
                <p className="flex justify-between gap-2">
                  <span>
                    <strong className="tabular-nums">2×</strong> Butter Naan
                  </span>
                  <span className="font-semibold tabular-nums">₹110</span>
                </p>
              </div>

              <p className="mt-2 truncate text-[9px] text-stone-300 sm:hidden">
                1× Paneer Tikka · 2× Butter Naan
              </p>

              <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[9px] sm:text-[10px]">
                <span className="text-stone-300">
                  {HERO_DEMO.roundOneItems} items · {HERO_DEMO.sentAt}
                </span>
                <span className="font-extrabold tabular-nums">
                  {formatCurrency(HERO_DEMO.roundOneTotal, "INR")}
                </span>
              </div>

              <div className="mt-2 flex items-start gap-1.5 text-[9px] leading-4 text-stone-300 sm:text-[10px]">
                {ticketStatus === "Ready" || ticketStatus === "Served" ? (
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                ) : (
                  <Clock className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
                )}
                <span>{ticketMessage}</span>
              </div>
            </div>
          </div>

          <div
            aria-hidden={!showBill}
            style={panelTransition}
            className={cn(
              "absolute right-3 top-3 z-20 sm:right-5 sm:top-5",
              panelClass(showBill)
            )}
          >
            <div className="w-[124px] rounded-xl border border-stone-200/90 bg-white/96 px-2.5 py-2 shadow-xl backdrop-blur-md sm:w-[200px] sm:px-3.5 sm:py-3">
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-stone-500 sm:text-[10px]">
                  <Table2 className="h-3 w-3 text-[#E15A2B] sm:h-3.5 sm:w-3.5" />
                  Table 4
                </span>
                <span
                  className={cn(
                    "rounded px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide sm:text-[9px]",
                    billTone(billStatus)
                  )}
                >
                  {billStatusLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] font-bold text-[#18181B] sm:text-xs">
                Running bill
              </p>

              <div className="mt-2 space-y-1 border-t border-stone-200 pt-2 text-[9px] sm:text-[10px]">
                <div className="flex justify-between gap-2">
                  <span className="text-stone-500">Round 1 · #104</span>
                  <span className="font-semibold text-[#18181B] tabular-nums">₹300</span>
                </div>
                <div
                  style={panelTransition}
                  className={cn(
                    "flex justify-between gap-2",
                    panelClass(showBill, "translate-y-1")
                  )}
                >
                  <span className="text-stone-500">Round 2 · #105</span>
                  <span className="font-semibold text-[#18181B] tabular-nums">₹160</span>
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2 border-t border-stone-200 pt-2">
                <span className="text-[8px] font-bold uppercase tracking-wider text-stone-500 sm:text-[9px]">
                  Total
                </span>
                <span className="text-xs font-extrabold text-[#18181B] tabular-nums sm:text-sm">
                  {formatCurrency(animatedTableTotal, "INR")}
                </span>
              </div>

              {isVerifying && (
                <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-stone-200">
                  <span className="motion-verify-fill block h-full w-full origin-left rounded-full bg-[#E15A2B]" />
                </div>
              )}

              {isSettled && (
                <div className="mt-2 flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-1 text-[8px] font-bold text-emerald-800 sm:text-[9px]">
                  <CheckCircle2 className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                  <span className="sm:hidden">Payment verified</span>
                  <span className="hidden sm:inline">Payment verified · Table closed</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-[#FAF8F5] p-3.5 sm:p-4 lg:absolute lg:bottom-5 lg:right-5 lg:z-20 lg:w-[344px] lg:rounded-2xl lg:border lg:border-stone-200/90 lg:bg-white lg:p-4 lg:shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 pb-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <Utensils className="h-4 w-4 shrink-0 text-[#E15A2B]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#18181B]">
                  {HERO_DEMO.restaurant}
                </p>
                <p className="text-[10px] font-medium text-stone-500">
                  Table 4 · Dine-In Menu
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Preview menu language"
              className="inline-flex shrink-0 items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5"
            >
              {HERO_LANGS.map((language) => (
                <button
                  key={language.code}
                  type="button"
                  aria-pressed={lang === language.code}
                  onClick={() => selectLanguage(language.code)}
                  className={cn(
                    "min-h-6 rounded-md px-1.5 py-1 text-[9px] font-bold leading-none transition-colors sm:text-[10px]",
                    lang === language.code
                      ? "bg-[#18181B] text-white"
                      : "text-stone-600 hover:text-[#18181B]"
                  )}
                >
                  {language.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2.5 space-y-2">
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-2 transition-colors duration-300",
                orderStarted
                  ? "border-[#E15A2B]/25 bg-[#FAF8F5]"
                  : "border-stone-200/80 bg-white"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_DISHES.paneer.image}
                alt={HERO_DISHES.paneer.name["en-IN"]}
                className="h-12 w-12 shrink-0 rounded-lg object-cover sm:h-14 sm:w-14"
                loading="lazy"
                decoding="async"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border border-emerald-600"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  </span>
                  <span className="truncate text-[9px] font-bold text-[#C94A1E] sm:text-[10px]">
                    {HERO_DISHES.paneer.tag[lang]}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs font-bold text-[#18181B]">
                  {HERO_DISHES.paneer.name[lang]}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-stone-500 tabular-nums sm:text-[11px]">
                  {HERO_DISHES.paneer.portion[lang]} ·{" "}
                  {formatCurrency(HERO_DISHES.paneer.price, "INR")}
                </p>
              </div>
              <QuantityMark quantity={orderStarted ? HERO_DISHES.paneer.quantity : 0} />
            </div>

            <div
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-2 transition-colors duration-300",
                orderStarted
                  ? "border-[#E15A2B]/25 bg-[#FAF8F5]"
                  : "border-stone-200/80 bg-white"
              )}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#E15A2B]/10 text-[#C94A1E] sm:h-14 sm:w-14">
                <Utensils className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border border-emerald-600"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  </span>
                  <span className="truncate text-[9px] font-bold text-[#C94A1E] sm:text-[10px]">
                    {HERO_DISHES.naan.tag[lang]}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs font-bold text-[#18181B]">
                  {HERO_DISHES.naan.name[lang]}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-stone-500 tabular-nums sm:text-[11px]">
                  {HERO_DISHES.naan.portion[lang]} ·{" "}
                  {formatCurrency(HERO_DISHES.naan.price, "INR")}
                </p>
              </div>
              <QuantityMark quantity={orderStarted ? HERO_DISHES.naan.quantity : 0} />
            </div>
          </div>

          <div
            className={cn(
              "mt-3 flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-white transition-colors duration-500",
              isSettled ? "bg-emerald-700" : "bg-[#18181B]"
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-stone-300">
                {footerLabel}
              </p>
              <p className="text-xs font-extrabold tabular-nums">
                {formatCurrency(animatedMenuSubtotal, "INR")}
              </p>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold",
                footerChipTone
              )}
            >
              {footerChip}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                playing ? "bg-emerald-500" : "bg-stone-300"
              )}
            />
            <p className="min-w-0 text-[11px] font-semibold leading-4 text-stone-700 sm:text-xs">
              {step?.caption}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause hero demonstration" : "Play hero demonstration"}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF8F5] px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950 sm:min-h-9"
            >
              {playing ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={replay}
              aria-label="Replay hero demonstration from the beginning"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950 sm:min-h-9"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Replay
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="flex flex-1 items-center gap-1"
          >
            {HERO_PHASE_GROUPS.map((group, index) => (
              <span
                key={group.id}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors duration-300",
                  index <= activeGroupIndex ? "bg-[#E15A2B]" : "bg-stone-200"
                )}
              />
            ))}
          </div>
          <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-[#C94A1E]">
            {activeGroup.label}
          </span>
        </div>

        <div aria-hidden="true" className="mt-2 h-0.5 overflow-hidden rounded-full bg-stone-100">
          <div
            ref={progressRef}
            className="h-full origin-left rounded-full bg-[#E15A2B]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>

        <p className="mt-2 text-[10px] leading-4 text-stone-500">
          12-second loop · demo data only · pauses offscreen, when the tab is hidden, and whenever
          you change the menu language.
          {reducedMotion ? " Reduced-motion is on, so the sequence starts paused." : ""}
        </p>
      </div>
    </div>
  );
}
