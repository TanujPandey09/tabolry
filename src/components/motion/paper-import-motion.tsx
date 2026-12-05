"use client";

import * as React from "react";
import { PauseIcon } from "@solar-icons/react/linear/pause";
import { PlayIcon } from "@solar-icons/react/linear/play";
import {
  Check,
  CheckCircle2,
  RefreshCw,
  ScanLine,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useDemoTimeline, type DemoTimelineStep } from "./use-demo-timeline";

type ImportStepId = "read" | "extract" | "verify" | "translate" | "publish";

interface ImportStep extends DemoTimelineStep {
  id: ImportStepId;
  label: string;
  caption: string;
}

const IMPORT_STEPS: readonly ImportStep[] = [
  {
    id: "read",
    start: 0,
    duration: 1600,
    label: "Reading",
    caption: "Reading the printed card — dishes, prices, and categories.",
  },
  {
    id: "extract",
    start: 1600,
    duration: 1800,
    label: "Extracting",
    caption: "Four dishes are extracted into structured menu rows.",
  },
  {
    id: "verify",
    start: 3400,
    duration: 1800,
    label: "Verifying",
    caption: "Every row is checked for price, portion, and dietary details.",
  },
  {
    id: "translate",
    start: 5200,
    duration: 1800,
    label: "Translating",
    caption: "The same menu is ready in Hindi without re-entering anything.",
  },
  {
    id: "publish",
    start: 7000,
    duration: 1600,
    label: "Publishing",
    caption: "Published to Table 4. The QR now opens the live menu.",
  },
];

const SAMPLE_ROWS = [
  {
    nameEn: "Paneer Butter Masala",
    nameHi: "पनीर बटर मसाला",
    category: "Main Course",
    variants: "Half ₹180 · Full ₹310",
  },
  {
    nameEn: "Dal Makhani",
    nameHi: "दाल मखनी",
    category: "Main Course",
    variants: "Full ₹280",
  },
  {
    nameEn: "Butter Tandoori Roti",
    nameHi: "बटर तंदूरी रोटी",
    category: "Breads",
    variants: "₹35",
  },
  {
    nameEn: "Veg Hakka Noodles",
    nameHi: "वेज हक्का नूडल्स",
    category: "Chinese",
    variants: "Full ₹220",
  },
];

export function PaperImportMotion({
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
  } = useDemoTimeline({
    steps: IMPORT_STEPS,
    autoPlay,
    reducedMotionFallbackStepId: "publish",
  });

  const [showHindi, setShowHindi] = React.useState(false);

  React.useEffect(() => {
    if (stepIndex >= 3) setShowHindi(true);
  }, [stepIndex]);

  const visibleRows = stepIndex === 0 ? 0 : stepIndex === 1 ? 2 : SAMPLE_ROWS.length;
  const verified = stepIndex >= 2;
  const published = stepIndex >= 4;

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Animated printed menu import"
      className={cn("w-full", className)}
    >
      <p className="sr-only">
        A printed restaurant menu is scanned, four dishes are extracted and verified, the menu is
        translated into Hindi, and the finished menu is published to the Table 4 QR code.
      </p>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        <div className="relative min-h-[264px] overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 lg:col-span-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/landing/printed-indian-menu.jpg"
            alt="Printed Indian restaurant menu card on a wooden dining table"
            className="aspect-[4/3] h-full w-full object-cover lg:aspect-auto"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

          <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-stone-800 backdrop-blur">
            <ScanLine className="h-3.5 w-3.5 text-[#E15A2B]" />
            {step.label} printed menu
          </div>

          <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
            <p className="text-[11px] font-bold">Printed menu · Table 4</p>
            <p className="mt-0.5 text-[10px] text-white/75">
              No re-typing. The card is the source.
            </p>
          </div>

          <span
            aria-hidden="true"
            className="paper-scan-line pointer-events-none absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#E15A2B] to-transparent"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-stone-200 bg-white p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div>
              <p className="text-xs font-extrabold text-[#18181B]">Ready-to-publish menu</p>
              <p className="mt-0.5 text-[10px] text-stone-500">
                4 dishes · 3 categories · 2 languages
              </p>
            </div>
            <button
              type="button"
              aria-pressed={showHindi}
              onClick={() => {
                setShowHindi((value) => !value);
                pause();
              }}
              className="rounded-lg border border-stone-200 bg-[#FAF8F5] px-2.5 py-1 text-[10px] font-bold text-stone-700 transition-colors hover:bg-stone-100"
            >
              {showHindi ? "Switch to English" : "Switch to हिन्दी"}
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {SAMPLE_ROWS.map((row) => {
              const rowVisible = true;
              const rowVerified = verified;
              return (
                <div
                  key={row.nameEn}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border px-2.5 py-2 transition-all duration-300",
                    rowVisible
                      ? "border-stone-200 bg-white opacity-100"
                      : "border-dashed border-stone-200 bg-[#FAF8F5] opacity-45"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border",
                          rowVisible ? "border-emerald-600" : "border-stone-300"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            rowVisible ? "bg-emerald-600" : "bg-stone-300"
                          )}
                        />
                      </span>
                      <p
                        className={cn(
                          "truncate text-[11px] font-bold",
                          rowVisible ? "text-[#18181B]" : "text-stone-400"
                        )}
                      >
                        {rowVisible
                          ? showHindi
                            ? row.nameHi
                            : row.nameEn
                          : "Reading menu row…"}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[10px] text-stone-500">
                      {rowVisible ? `${row.category} · ${row.variants}` : "Waiting for the scan"}
                    </p>
                  </div>

                  {rowVerified ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                      <Check className="h-3 w-3" />
                      Verified
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "shrink-0 text-[9px] font-bold",
                        rowVisible ? "text-amber-700" : "text-stone-400"
                      )}
                    >
                      {rowVisible ? "Found" : "—"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3">
            <p className="text-[10px] leading-4 text-stone-500">
              {published ? "Published to Table 4 QR." : "Review every row before publishing."}
            </p>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold text-white",
                published ? "bg-emerald-800" : "bg-[#18181B]"
              )}
            >
              {published ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Published
                </>
              ) : (
                "Publish menu"
              )}
            </span>
          </div>
        </div>
      </div>

      {showControls && (
      <div className="mt-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5">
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
              aria-label={playing ? "Pause import demonstration" : "Play import demonstration"}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950 sm:min-h-8"
            >
              {playing ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={replay}
              aria-label="Replay import demonstration"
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
            {step.label} · 9s
          </span>
        </div>
      </div>
      )}
    </div>
  );
}
