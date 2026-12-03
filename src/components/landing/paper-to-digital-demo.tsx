"use client";

import * as React from "react";
import { ArrowRight, Check, Sparkles } from "@/components/ui/icons";

const SAMPLE_ROWS = [
  {
    rawHindi: "पनीर बटर मसाला ........ हाफ ₹180 / फुल ₹310",
    nameEn: "Paneer Butter Masala",
    nameHi: "पनीर बटर मसाला",
    category: "Main Course",
    diet: "VEG",
    variants: "Half ₹180 · Full ₹310",
  },
  {
    rawHindi: "तंदूरी रोटी (बटर) .................. ₹35",
    nameEn: "Butter Tandoori Roti",
    nameHi: "बटर तंदूरी रोटी",
    category: "Breads",
    diet: "VEG",
    variants: "Single ₹35",
  },
  {
    rawHindi: "वेज हक्का नूडल्स ..... हाफ ₹130 / फुल ₹220",
    nameEn: "Veg Hakka Noodles",
    nameHi: "वेज हक्का नूडल्स",
    category: "Chinese",
    diet: "VEG",
    variants: "Half ₹130 · Full ₹220",
  },
];

export function PaperToDigitalDemo() {
  const [showOriginalScript, setShowOriginalScript] = React.useState(false);

  return (
    <div className="grid gap-5 lg:grid-cols-11 lg:items-center">
      {/* Paper Menu Card */}
      <div className="rounded-xl border border-stone-300 bg-[#FBF6EC] p-5 shadow-2xs lg:col-span-5">
        <div className="flex items-center justify-between border-b border-stone-300/80 pb-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
            Printed Paper Menu Photo / PDF
          </span>
          <span className="rounded bg-stone-200/80 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
            Hindi / Regional
          </span>
        </div>
        <div className="mt-4 space-y-3 font-serif text-sm text-stone-800">
          {SAMPLE_ROWS.map((row) => (
            <div
              key={row.nameEn}
              className="rounded-lg border border-dashed border-stone-300 bg-white/70 px-3 py-2"
            >
              {row.rawHindi}
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-stone-600">
          Upload a clear photo or PDF of your existing printed menu in Hindi, Bengali, Gujarati,
          Marathi, Tamil, Telugu, Urdu, or English.
        </p>
      </div>

      {/* Center Arrow */}
      <div className="flex justify-center lg:col-span-1">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-[#E15A2B] shadow-2xs">
          <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
        </div>
      </div>

      {/* Structured Digital Menu Output */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-2xs lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C94A1E]">
            <Sparkles className="h-3.5 w-3.5" />
            Structured Digital Menu (Review Before Publish)
          </span>
          <button
            type="button"
            onClick={() => setShowOriginalScript((v) => !v)}
            className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            {showOriginalScript ? "Show English" : "Show हिन्दी"}
          </button>
        </div>

        <div className="mt-3.5 space-y-2.5">
          {SAMPLE_ROWS.map((row) => (
            <div
              key={row.nameEn}
              className="flex items-center justify-between gap-3 rounded-lg border border-stone-200/80 bg-[#FAF8F5] px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-stone-950 truncate">
                  {showOriginalScript ? row.nameHi : row.nameEn}
                </p>
                <p className="text-[11px] text-stone-600">
                  {row.category} · {row.variants}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0">
                <Check className="h-3 w-3" />
                Ready
              </span>
            </div>
          ))}
        </div>

        <p className="mt-3.5 text-xs text-stone-600">
          Every extracted dish, price, portion, and dietary marker is shown in a review checklist so
          you verify and publish only accurate items.
        </p>
      </div>
    </div>
  );
}
