"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Check } from "@/components/ui/icons";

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

export function PaperToDigitalDemo() {
  const [split, setSplit] = React.useState(52);
  const [showHindi, setShowHindi] = React.useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-stone-600">
          Drag the slider to compare your printed menu with the live digital menu
        </span>
        <button
          type="button"
          onClick={() => setShowHindi((v) => !v)}
          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-[#18181B] hover:bg-stone-50 cursor-pointer"
        >
          {showHindi ? "Digital menu: हिन्दी (Switch to English)" : "Digital menu: English (Switch to हिन्दी)"}
        </button>
      </div>

      {/* Interactive Before / After Reveal Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white select-none">
        {/* Base Layer (Right side revealed): Structured Digital Menu */}
        <div className="min-h-[340px] sm:min-h-[400px] bg-[#FAF8F5] p-5 sm:p-8 flex items-center justify-end">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <span className="text-xs font-extrabold text-[#18181B]">
                Live Digital Menu
              </span>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                Ready to publish
              </span>
            </div>
            <div className="mt-3 divide-y divide-stone-100">
              {SAMPLE_ROWS.map((row) => (
                <div
                  key={row.nameEn}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border border-emerald-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                      </span>
                      <p className="truncate text-sm font-bold text-[#18181B]">
                        {showHindi ? row.nameHi : row.nameEn}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
                      {row.category} · {row.variants}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    <Check className="h-3 w-3" />
                    Verified
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Clipped Top Layer (Left side): Authentic Printed Indian Restaurant Menu Photo */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/landing/printed-indian-menu.jpg"
            alt="Printed Indian restaurant paper menu card"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute left-4 top-4 rounded-lg bg-[#18181B]/85 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
            Printed Paper Menu
          </div>
        </div>

        {/* Right Label */}
        <div className="pointer-events-none absolute right-4 top-4 rounded-lg bg-white/90 border border-stone-200 px-3 py-1.5 text-xs font-bold text-[#18181B] backdrop-blur-sm">
          Tablory Digital Menu
        </div>

        {/* Vertical Divider & Tactile Drag Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#E15A2B]"
          style={{ left: `${split}%` }}
        >
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/2 -left-4 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#E15A2B] text-white shadow-md text-xs font-extrabold"
          >
            ↔
          </motion.div>
        </div>

        {/* Accessible Full-Area Range Input for Mouse, Touch, and Keyboard */}
        <input
          type="range"
          min={8}
          max={92}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Compare printed paper menu with digital menu"
          className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  );
}
