"use client";

import * as React from "react";
import { ArrowRight, Check } from "@/components/ui/icons";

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
  const [showHindi, setShowHindi] = React.useState(false);

  return (
    <div className="grid gap-6 lg:grid-cols-11 lg:items-center">
      {/* Left: Authentic Printed Indian Restaurant Menu Photograph */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 lg:col-span-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/landing/printed-indian-menu.jpg"
          alt="Printed Indian restaurant paper menu card on a wooden dining table"
          className="aspect-[4/3] w-full object-cover"
        />
        <div className="border-t border-stone-200 bg-[#FAF8F5] px-4 py-3 text-xs text-stone-600">
          Your existing printed menu card or PDF — Hindi, Bengali, Gujarati, Marathi, Tamil, Urdu,
          or English.
        </div>
      </div>

      {/* Center Transition Arrow */}
      <div className="flex justify-center lg:col-span-1">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-[#E15A2B]">
          <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
        </div>
      </div>

      {/* Right: Structured Digital Menu Ready for Review & Publish */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <span className="text-xs font-bold text-[#18181B]">
            Ready-to-publish digital menu
          </span>
          <button
            type="button"
            onClick={() => setShowHindi((v) => !v)}
            className="rounded-lg border border-stone-200 bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            {showHindi ? "Switch to English" : "Switch to हिन्दी"}
          </button>
        </div>

        <div className="mt-3.5 divide-y divide-stone-100">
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

        <p className="mt-4 border-t border-stone-100 pt-3 text-xs text-stone-600">
          Review every dish, price, portion, and dietary indicator before publishing to your table
          QR codes.
        </p>
      </div>
    </div>
  );
}
