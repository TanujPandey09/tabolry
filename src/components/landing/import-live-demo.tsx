"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowRight, RefreshCw, ScanLine } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface ExtractedDish {
  id: string;
  dish: string;
  category: string;
  price: string;
  /** Exact percentage bounding box in natural 896x1200 image coordinates */
  box: { top: string; left: string; width: string; height: string };
}

const EXTRACTED_DISHES: readonly ExtractedDish[] = [
  {
    id: "paneer-butter-masala",
    dish: "Paneer Butter Masala",
    category: "Main Course",
    price: "Half ₹180 / Full ₹310",
    box: { top: "45.8%", left: "23.8%", width: "25.2%", height: "4.3%" },
  },
  {
    id: "dal-makhani",
    dish: "Dal Makhani",
    category: "Main Course",
    price: "₹280",
    box: { top: "51.3%", left: "23.8%", width: "25.2%", height: "2.7%" },
  },
  {
    id: "butter-tandoori-roti",
    dish: "Butter Tandoori Roti",
    category: "Breads & Chinese",
    price: "₹35",
    box: { top: "45.8%", left: "51.2%", width: "25.4%", height: "2.8%" },
  },
  {
    id: "veg-hakka-noodles",
    dish: "Veg Hakka Noodles",
    category: "Breads & Chinese",
    price: "₹220",
    box: { top: "53.2%", left: "51.2%", width: "25.4%", height: "4.3%" },
  },
];

type DemoPhase = "upload" | "scan" | "extract" | "review";

export function ImportLiveDemo() {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [phase, setPhase] = React.useState<DemoPhase>("review");
  const [extractedCount, setExtractedCount] = React.useState<number>(EXTRACTED_DISHES.length);
  const [activeIndex, setActiveIndex] = React.useState<number>(-1);
  const [runId, setRunId] = React.useState(0);
  const [mobileView, setMobileView] = React.useState<"original" | "extracted">("extracted");
  const hasPlayedRef = React.useRef(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setPhase("review");
        setExtractedCount(EXTRACTED_DISHES.length);
        setActiveIndex(-1);
      }
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        setInView(visible);
        if (visible && !hasPlayedRef.current && !reducedMotion) {
          hasPlayedRef.current = true;
          setRunId((n) => n + 1);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  React.useEffect(() => {
    if (reducedMotion || runId === 0 || !inView) return;

    setPhase("upload");
    setExtractedCount(0);
    setActiveIndex(-1);

    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => setPhase("scan"), 900));
    EXTRACTED_DISHES.forEach((_, idx) => {
      timers.push(
        setTimeout(() => {
          setPhase("extract");
          setActiveIndex(idx);
          setExtractedCount(idx + 1);
        }, 2300 + idx * 1200)
      );
    });
    timers.push(
      setTimeout(() => {
        setPhase("review");
        setActiveIndex(-1);
        setExtractedCount(EXTRACTED_DISHES.length);
      }, 7500)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [runId, inView, reducedMotion]);

  function handleReplay() {
    if (reducedMotion) return;
    hasPlayedRef.current = true;
    setRunId((n) => n + 1);
  }

  const progressPercent =
    phase === "upload"
      ? 12
      : phase === "scan"
        ? 30
        : phase === "extract"
          ? 30 + Math.round((extractedCount / EXTRACTED_DISHES.length) * 60)
          : 100;

  const statusLabel =
    phase === "upload"
      ? "Menu photo loaded"
      : phase === "scan"
        ? "Scanning printed menu…"
        : phase === "extract"
          ? `Extracting item ${extractedCount} of ${EXTRACTED_DISHES.length}…`
          : "4 of 8 items shown from menu";

  return (
    <div ref={rootRef} className="mt-6 sm:mt-9">
      {/* Mobile Before/After Segmented Tabs (< lg): Show 1 panel at a time */}
      <div className="mb-4 flex items-center justify-between gap-2 lg:hidden">
        <div
          role="tablist"
          aria-label="Menu import view"
          className="grid flex-1 grid-cols-2 rounded-xl border border-stone-200 bg-white p-1 text-xs font-bold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "original"}
            onClick={() => setMobileView("original")}
            className={cn(
              "min-h-[40px] rounded-lg px-2 transition-colors cursor-pointer",
              mobileView === "original"
                ? "bg-[#18181B] text-white"
                : "text-stone-600"
            )}
          >
            Original Menu
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "extracted"}
            onClick={() => setMobileView("extracted")}
            className={cn(
              "min-h-[var(--touch-target-min)] rounded-lg px-2 transition-colors cursor-pointer",
              mobileView === "extracted"
                ? "bg-[#18181B] text-white"
                : "text-stone-600"
            )}
          >
            Extracted Items
          </button>
        </div>

        {!reducedMotion && (
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay menu import demonstration"
            className="inline-flex h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Replay
          </button>
        )}
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,5fr)_auto_minmax(0,7fr)] lg:items-stretch lg:gap-6">
      {/* Left: Printed menu photograph with 1:1 coordinate-locked overlay wrapper */}
      <div
        className={cn(
          "relative min-w-0 max-w-full h-[360px] overflow-hidden rounded-2xl border border-stone-200 bg-[#EFE9DF] sm:h-[430px]",
          mobileView !== "original" && "hidden lg:block"
        )}
      >
        {/* Inner wrapper preserves exact 896:1200 photo coordinates regardless of container aspect */}
        <div className="absolute left-1/2 top-1/2 w-full -translate-x-1/2 -translate-y-1/2 aspect-[896/1200]">
          <Image
            src="/assets/landing/printed-indian-menu.jpg"
            alt="A printed Indian restaurant menu showing Main Course and Breads & Chinese dishes"
            fill
            loading="eager"
            sizes="(min-width: 1024px) 520px, 100vw"
            className="object-cover"
          />

          {/* Restrained terracotta scanning line during Scan phase */}
          {phase === "scan" && !reducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[20%] top-[40%] h-[2px] bg-[#E15A2B] shadow-[0_0_8px_rgba(225,90,43,0.45)] transition-transform duration-[1300ms] ease-in-out translate-y-[120px]"
            />
          )}

          {/* Pixel-exact synchronized bounding boxes locked to natural photo coordinates */}
          {EXTRACTED_DISHES.map((item, idx) => {
            const isDetected = idx < extractedCount;
            const isActive = idx === activeIndex;
            if (!isDetected) return null;
            return (
              <div
                key={item.id}
                aria-hidden="true"
                style={{
                  top: item.box.top,
                  left: item.box.left,
                  width: item.box.width,
                  height: item.box.height,
                }}
                className={cn(
                  "pointer-events-none absolute rounded-[3px] border transition-all duration-300",
                  isActive
                    ? "border-[#E15A2B] bg-[#E15A2B]/20 ring-2 ring-[#E15A2B]/25"
                    : "border-[#E15A2B]/70 bg-[#E15A2B]/10"
                )}
              />
            );
          })}
        </div>
      </div>

      {/* Center transformation connector */}
      <div aria-hidden="true" className="hidden items-center justify-center lg:flex">
        <span
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full border bg-white text-[#C94A1E] shadow-sm transition-all duration-300",
            phase === "extract"
              ? "border-[#E15A2B] translate-x-1"
              : "border-stone-200 translate-x-0"
          )}
        >
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>

      {/* Right: Extracted digital menu review interface (matched height) */}
      <div
        className={cn(
          "flex min-w-0 max-w-full min-h-[360px] flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 sm:h-[430px] sm:p-6",
          mobileView !== "extracted" && "hidden lg:flex"
        )}
      >
        <div className="min-w-0">
          <div className="flex min-w-0 items-center justify-between gap-3 border-b border-stone-200 pb-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FAF8F5] text-[#C94A1E]">
                <ScanLine className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#18181B]">Sample extraction preview</p>
                <p className="truncate text-xs text-stone-500">{statusLabel}</p>
              </div>
            </div>

            {!reducedMotion && (
              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay menu import demonstration"
                className="hidden lg:inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-600 transition-colors hover:border-stone-300 hover:text-[#18181B] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Replay
              </button>
            )}
          </div>

          {/* Compact extraction progress bar */}
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-[#E15A2B] transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Synchronized extracted rows */}
          <div className="mt-2 divide-y divide-stone-100">
            {EXTRACTED_DISHES.map((row, idx) => {
              const revealed = idx < extractedCount;
              const isActive = idx === activeIndex;
              return (
                <div
                  key={row.id}
                  className={cn(
                    "flex items-center justify-between gap-4 py-3 transition-colors duration-300",
                    isActive && "bg-[#FAF8F5] -mx-2 px-2 rounded-lg"
                  )}
                >
                  {revealed ? (
                    <>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold text-[#18181B]">{row.dish}</p>
                        <p className="mt-0.5 text-[13px] text-stone-500">
                          {row.category} ·{" "}
                          <span className="font-medium text-stone-700 tabular-nums">{row.price}</span>
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
                        Ready for review
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1 space-y-2 py-0.5">
                        <div className="h-4 w-40 rounded bg-stone-100" />
                        <div className="h-3 w-28 rounded bg-stone-100" />
                      </div>
                      <div className="h-6 w-24 shrink-0 rounded-full bg-stone-100" />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs font-medium text-stone-500">
          <span>Every dish, portion &amp; price is editable</span>
          <span className="font-semibold text-[#18181B]">Review before publish</span>
        </div>
      </div>
      </div>
    </div>
  );
}
