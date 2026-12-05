"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, QrCode, Receipt, ShoppingBag, Utensils } from "@/components/ui/icons";

type StageId = "scan" | "order" | "prepare" | "settle";

interface WorkflowStage {
  id: StageId;
  step: string;
  label: string;
  title: string;
  summary: string;
  highlights: string[];
}

const STAGES: WorkflowStage[] = [
  {
    id: "scan",
    step: "01",
    label: "Scan",
    title: "Guest scans the table QR in their browser",
    summary:
      "No app download or login. The menu opens in English or the guest's preferred Indian regional language, locked to their physical table.",
    highlights: [
      "Table QR stays strictly Dine-In (zero collision with hostel or takeaway orders)",
      "22+ Indian languages with automatic RTL for Urdu, Kashmiri, and Sindhi",
      "Works on any Android or iPhone camera",
    ],
  },
  {
    id: "order",
    step: "02",
    label: "Order",
    title: "Choose Half/Full portions, add-ons, and add more rounds",
    summary:
      "Guests pick variants and optional add-ons, send Round 1 to the kitchen, and add extra rotis or desserts in Round 2 without re-entering their name or phone.",
    highlights: [
      "Server-validated Half/Full, Small/Large, and custom add-on pricing",
      "Multiple diners at the same table share one active table session",
      "Round 2+ joins the same running table bill automatically",
    ],
  },
  {
    id: "prepare",
    step: "03",
    label: "Prepare",
    title: "Kitchen receives each round as a clean KOT",
    summary:
      "New rounds appear inside the Table accordion with audio alerts. Chefs see individual KOT tickets so they never re-cook Round 1, while cashiers see the combined table items.",
    highlights: [
      "Live status updates (Confirmed, Preparing, Served) sync straight to the guest's phone",
      "Print 58mm or 80mm KOTs directly from the live orders screen",
      "Separate color-coded queue for Online Delivery & Takeaway orders",
    ],
  },
  {
    id: "settle",
    step: "04",
    label: "Settle",
    title: "Verify UPI or counter payment and close the table",
    summary:
      "Guests pay directly to your merchant UPI ID (0% Tablory commission) or at the counter. One click settles the running bill, prints the 58mm/80mm bill, or shares a clean WhatsApp receipt.",
    highlights: [
      "Combined running bill across all rounds on the table",
      "One-click Settle & Close resets the table cleanly for the next guest",
      "Clean plain-text WhatsApp receipt with itemized variants and totals",
    ],
  },
];

interface ConnectedWorkflowProps {
  qrDataUrl: string;
}

export function ConnectedWorkflow({ qrDataUrl }: ConnectedWorkflowProps) {
  const [active, setActive] = React.useState<StageId>("scan");
  const current = STAGES.find((s) => s.id === active) ?? STAGES[0];

  return (
    <MotionConfig reducedMotion="user">
    <div className="space-y-8">
      {/* Horizontal 4-stage selector with spring layoutId pill */}
      <div
        role="tablist"
        aria-label="Restaurant workflow stages"
        className="grid grid-cols-2 gap-2 border-y border-stone-200 py-3 sm:grid-cols-4 sm:gap-4"
      >
        {STAGES.map((stage) => {
          const isSelected = stage.id === active;
          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(stage.id)}
              className="relative flex items-center justify-between rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer"
            >
              {isSelected && (
                <motion.span
                  layoutId="workflow-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#18181B]"
                />
              )}
              <span className="relative z-10 flex items-baseline gap-2.5">
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    isSelected ? "text-[#E15A2B]" : "text-stone-400"
                  }`}
                >
                  {stage.step}
                </span>
                <span
                  className={`text-sm font-bold ${
                    isSelected ? "text-white" : "text-stone-700 hover:text-[#18181B]"
                  }`}
                >
                  {stage.label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Stage Content: Smooth AnimatePresence cross-fade */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12"
        >
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-[#18181B] sm:text-3xl">
            {current.title}
          </h3>
          <p className="text-[15px] leading-relaxed text-stone-600 sm:text-base">
            {current.summary}
          </p>
          <ul className="space-y-2.5 border-t border-stone-200 pt-4 text-sm text-stone-700">
            {current.highlights.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E15A2B]" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Authentic Product Visual per Stage */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
            {active === "scan" && (
              <div className="grid gap-5 sm:grid-cols-[0.85fr_1.15fr] sm:items-stretch">
                <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 text-center">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#C94A1E]">
                    Table 4 · Dine-In
                  </p>
                  <div className="mt-2.5 rounded-xl border border-stone-200 bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt="Table 4 QR Code"
                      className="h-36 w-36 object-contain"
                    />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-stone-700">
                    Scan with any phone camera
                  </p>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                        <QrCode className="h-4 w-4 text-[#E15A2B]" />
                        Spice Garden Kitchen
                      </span>
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Browser Menu
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="rounded-md bg-[#18181B] px-2.5 py-1 text-white">English</span>
                      <span className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-stone-700">
                        हिन्दी
                      </span>
                      <span className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-stone-700">
                        ગુજરાતી
                      </span>
                      <span className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-stone-700">
                        اردو
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-white p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-[#18181B]">
                      <span>Paneer Tikka Masala</span>
                      <span className="tabular-nums">₹190</span>
                    </div>
                    <p className="text-[11px] text-stone-500">Half ₹190 · Full ₹340 · Veg · Jain</p>
                  </div>
                </div>
              </div>
            )}

            {active === "order" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-[#E15A2B]" />
                    <span className="text-sm font-bold text-[#18181B]">
                      Table 4 · Running Order (Round 2)
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    No re-entering phone
                  </span>
                </div>
                <div className="divide-y divide-stone-100 text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-bold text-[#18181B]">Paneer Tikka Masala (Half)</p>
                      <p className="text-xs text-stone-500">Round 1 · + Extra Mint Chutney (₹20)</p>
                    </div>
                    <span className="font-bold text-[#18181B] tabular-nums">₹210</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-bold text-[#18181B]">Butter Garlic Naan × 3</p>
                      <p className="text-xs text-stone-500">Round 2 · Added to Table 4 session</p>
                    </div>
                    <span className="font-bold text-[#18181B] tabular-nums">₹180</span>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#FAF8F5] border border-stone-200 px-4 py-3 text-sm">
                  <span className="font-semibold text-stone-600">Combined Table Bill</span>
                  <span className="font-extrabold text-[#18181B] tabular-nums">₹390</span>
                </div>
              </div>
            )}

            {active === "prepare" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#E15A2B]" />
                    <span className="text-sm font-bold text-[#18181B]">
                      Live Kitchen · Table 4 Accordion (2 Orders)
                    </span>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    1 Cooking · 1 Served
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-[#18181B]">Round 1 · #103</span>
                      <span className="font-bold text-emerald-700">Served</span>
                    </div>
                    <p className="text-xs text-stone-700">1× Paneer Tikka Masala (Half)</p>
                  </div>
                  <div className="rounded-xl border border-[#E15A2B]/40 bg-white p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-[#18181B]">Round 2 · #104</span>
                      <span className="font-bold text-[#C94A1E]">Preparing</span>
                    </div>
                    <p className="text-xs text-stone-700">3× Butter Garlic Naan</p>
                  </div>
                </div>
              </div>
            )}

            {active === "settle" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-[#E15A2B]" />
                    <span className="text-sm font-bold text-[#18181B]">
                      Table 4 · Running Bill Settlement
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    0% Commission
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3 text-center">
                  <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3">
                    <p className="text-[11px] font-semibold text-stone-500">Combined Total</p>
                    <p className="mt-1 text-lg font-extrabold text-[#18181B] tabular-nums">₹390</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3">
                    <p className="text-[11px] font-semibold text-stone-500">Payment Mode</p>
                    <p className="mt-1 text-sm font-bold text-[#18181B]">Direct UPI</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-[11px] font-semibold text-emerald-700">Table Status</p>
                    <p className="mt-1 text-sm font-bold text-emerald-900">Settled &amp; Closed</p>
                  </div>
                </div>
                <p className="text-xs text-stone-600">
                  Print 58mm/80mm bill or share a clean WhatsApp receipt. Table 4 immediately resets
                  for the next dining party.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
