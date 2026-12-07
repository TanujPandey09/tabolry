"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Sparkles, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";

const TOUR_STORAGE_KEY = "tablory_dashboard_tour_done_v1";

interface TourStep {
  id: string;
  targetHref?: string;
  eyebrow: string;
  title: string;
  description: string;
  tip: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: "overview",
    targetHref: "/dashboard",
    eyebrow: "Step 1 of 5 · Command Center",
    title: "Welcome to your Tablory workspace",
    description:
      "Your dashboard brings together live table orders, QR scans, menu status, and daily service in one calm place.",
    tip: "Everything updates in real time — no page reloads needed during rush hour.",
  },
  {
    id: "menu",
    targetHref: "/dashboard/menu",
    eyebrow: "Step 2 of 5 · Digital Menu",
    title: "Add dishes or import your printed menu",
    description:
      "Upload a photo or PDF of your existing menu, or add dishes manually with half/full portions, Veg/Jain tags, and 22+ Indian languages.",
    tip: "Mark any dish out of stock in 1 tap — guest phones update immediately without reprinting QR codes.",
  },
  {
    id: "tables",
    targetHref: "/dashboard/tables",
    eyebrow: "Step 3 of 5 · Tables & QR",
    title: "Download & print table QR standees",
    description:
      "Create table-specific QR codes and download individual PNGs or a ready-to-print bulk PDF standee sheet for your dining floor.",
    tip: "Scan any QR with your own phone camera to preview the exact guest experience.",
  },
  {
    id: "orders",
    targetHref: "/dashboard/orders",
    eyebrow: "Step 4 of 5 · Live Service",
    title: "Manage live table orders & KOTs",
    description:
      "Incoming guest orders ring with an instant desk-bell alert. Print 58mm/80mm kitchen tickets, track extra rounds on one running bill, and settle tables cleanly.",
    tip: "Repeat orders from the same table automatically stay attached to one live bill.",
  },
  {
    id: "settings",
    targetHref: "/dashboard/settings",
    eyebrow: "Step 5 of 5 · Direct UPI",
    title: "Connect your merchant UPI (0% commission)",
    description:
      "Add your restaurant's UPI ID in Settings so guest payments go straight to your bank account with zero commission. Use 'Live Menu' at the top anytime to preview.",
    tip: "Need help? You can replay this tour anytime from the sidebar footer.",
  },
];

export function triggerDashboardTour() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tablory:start-dashboard-tour"));
  }
}

export function DashboardTour({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [stepIdx, setStepIdx] = React.useState(0);
  const [mounted, setMounted] = React.useState(false);
  const [spotlightRect, setSpotlightRect] = React.useState<DOMRect | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    try {
      const done = localStorage.getItem(TOUR_STORAGE_KEY);
      if (!done) {
        const timer = setTimeout(() => {
          setStepIdx(0);
          setOpen(true);
        }, 700);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) return;
    const onManualStart = () => {
      setStepIdx(0);
      setOpen(true);
    };
    window.addEventListener("tablory:start-dashboard-tour", onManualStart);
    return () => window.removeEventListener("tablory:start-dashboard-tour", onManualStart);
  }, [enabled]);

  const currentStep = TOUR_STEPS[stepIdx];

  const updateSpotlight = React.useCallback(() => {
    if (!open || !currentStep?.targetHref || typeof window === "undefined") {
      setSpotlightRect(null);
      return;
    }
    // Only spotlight desktop sidebar items on lg+ screens
    if (window.innerWidth < 1024) {
      setSpotlightRect(null);
      return;
    }
    const target = document.querySelector<HTMLElement>(
      `[data-tour-href="${currentStep.targetHref}"]`
    );
    if (target) {
      setSpotlightRect(target.getBoundingClientRect());
    } else {
      setSpotlightRect(null);
    }
  }, [open, currentStep]);

  React.useEffect(() => {
    updateSpotlight();
    if (!open) return;
    window.addEventListener("resize", updateSpotlight);
    window.addEventListener("scroll", updateSpotlight, true);
    return () => {
      window.removeEventListener("resize", updateSpotlight);
      window.removeEventListener("scroll", updateSpotlight, true);
    };
  }, [open, updateSpotlight]);

  const finishTour = React.useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") finishTour();
      if (e.key === "ArrowRight") {
        setStepIdx((prev) => (prev < TOUR_STEPS.length - 1 ? prev + 1 : prev));
      }
      if (e.key === "ArrowLeft") {
        setStepIdx((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, finishTour]);

  if (!enabled || !mounted || !open || !currentStep) return null;

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  // Position desktop popover beside the highlighted sidebar link, clamped inside viewport
  const cardStyle: React.CSSProperties | undefined = spotlightRect
    ? {
        position: "fixed",
        left: Math.min(spotlightRect.right + 18, window.innerWidth - 380),
        top: Math.max(20, Math.min(spotlightRect.top - 16, window.innerHeight - 320)),
      }
    : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tablory guided workspace tour"
      className="fixed inset-0 z-[95]"
    >
      {/* Calm Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-[#18181B]/45 backdrop-blur-[1.5px] transition-opacity"
        onClick={finishTour}
        aria-hidden="true"
      />

      {/* Desktop Spotlight Ring around Target Sidebar Item */}
      {spotlightRect && (
        <div
          aria-hidden="true"
          style={{
            top: spotlightRect.top - 4,
            left: spotlightRect.left - 4,
            width: spotlightRect.width + 8,
            height: spotlightRect.height + 8,
          }}
          className="pointer-events-none fixed z-[96] rounded-[8px] ring-2 ring-[#E15A2B] bg-white/10 shadow-[0_0_0_9999px_rgba(24,24,27,0.32)] transition-all duration-200"
        />
      )}

      {/* Tour Card (Anchored on Desktop, Centered/Bottom on Mobile) */}
      <div
        style={cardStyle}
        className={
          spotlightRect
            ? "z-[97] w-[356px] rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white p-5 shadow-2xl"
            : "fixed inset-x-4 bottom-6 z-[97] mx-auto max-w-[380px] rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white p-5 shadow-2xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2"
        }
      >
        <div className="flex items-start justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF0E9] px-2.5 py-1 text-[11px] font-bold text-[#C94A1E]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{currentStep.eyebrow}</span>
          </div>
          <button
            type="button"
            onClick={finishTour}
            aria-label="Close tour"
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] text-[#78716C] hover:bg-stone-100 hover:text-[#18181B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-3 font-serif text-lg font-medium leading-snug text-[#18181B]">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#57534E]">
          {currentStep.description}
        </p>

        <div className="mt-3 rounded-[var(--radius-control)] border border-[#E7E2DD] bg-[#FAF8F5] px-3 py-2 text-xs leading-5 text-[#44403C]">
          <strong className="font-semibold text-[#18181B]">Tip:</strong> {currentStep.tip}
        </div>

        {/* Step Progress Dots */}
        <div className="mt-4 flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={
                  idx === stepIdx
                    ? "h-1.5 w-5 rounded-full bg-[#E15A2B] transition-all"
                    : idx < stepIdx
                      ? "h-1.5 w-1.5 rounded-full bg-[#18181B]"
                      : "h-1.5 w-1.5 rounded-full bg-[#E7E2DD]"
                }
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {isFirst ? (
              <Button type="button" variant="ghost" size="sm" onClick={finishTour} className="text-xs text-[#78716C]">
                Skip
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            )}

            {isLast ? (
              <Button type="button" variant="brand" size="sm" onClick={finishTour}>
                Got it, let&apos;s go
              </Button>
            ) : (
              <Button
                type="button"
                variant="brand"
                size="sm"
                onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
