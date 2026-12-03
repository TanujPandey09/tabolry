"use client";

import * as React from "react";

interface TemplateSpec {
  id: "MODERN" | "CLASSIC" | "MINIMAL";
  name: string;
  tagline: string;
  restaurant: string;
  location: string;
  shellClass: string;
  headerBg: string;
  titleFont: string;
  cardClass: string;
  dishes: Array<{
    name: string;
    price: string;
    diet: "VEG" | "NON_VEG";
    tag?: string;
    image?: string;
  }>;
}

const TEMPLATES: TemplateSpec[] = [
  {
    id: "MODERN",
    name: "Modern",
    tagline: "Photo-forward layout for casual dining & cafés",
    restaurant: "Spice Garden",
    location: "Table 4 · Live Menu",
    shellClass: "bg-slate-50 text-slate-900",
    headerBg: "bg-[#18181B] text-white",
    titleFont: "font-sans",
    cardClass: "rounded-xl border border-stone-200 bg-white p-2.5",
    dishes: [
      {
        name: "Paneer Tikka Masala",
        price: "₹190 · Half",
        diet: "VEG",
        tag: "Bestseller",
        image:
          "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=160&q=80",
      },
      {
        name: "Butter Chicken",
        price: "₹260 · Half",
        diet: "NON_VEG",
        image:
          "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=160&q=80",
      },
    ],
  },
  {
    id: "CLASSIC",
    name: "Classic",
    tagline: "Warm serif hospitality for family restaurants",
    restaurant: "Royal Haveli",
    location: "Table 7 · Pure Veg",
    shellClass: "bg-[#FAF7F2] text-stone-900",
    headerBg: "bg-[#292524] text-[#FAF7F2]",
    titleFont: "font-serif",
    cardClass: "rounded-xl border border-stone-300/80 bg-[#FAF7F2] p-2.5",
    dishes: [
      {
        name: "Dal Makhani",
        price: "₹280 · Full",
        diet: "VEG",
        tag: "Chef's Special",
        image:
          "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=160&q=80",
      },
      {
        name: "Kadhai Paneer",
        price: "₹310 · Full",
        diet: "VEG",
        tag: "Jain",
        image:
          "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=160&q=80",
      },
    ],
  },
  {
    id: "MINIMAL",
    name: "Minimal",
    tagline: "Fast, scannable list for QSRs & high-volume counters",
    restaurant: "Chai & Toast Co.",
    location: "Counter · Quick Order",
    shellClass: "bg-white text-slate-900",
    headerBg: "bg-white text-slate-950 border-b border-stone-200",
    titleFont: "font-sans",
    cardClass: "border-b border-stone-100 py-2.5 last:border-b-0",
    dishes: [
      {
        name: "Ginger Cardamom Chai",
        price: "₹40 · Kulhad ₹60",
        diet: "VEG",
        tag: "Bestseller",
      },
      {
        name: "Crispy Chilli Potato",
        price: "₹160",
        diet: "VEG",
      },
      {
        name: "Fresh Lime Soda",
        price: "₹70",
        diet: "VEG",
      },
    ],
  },
];

export function MenuTemplateShowcase() {
  return (
    <div className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
      {TEMPLATES.map((tpl) => (
        <div
          key={tpl.id}
          className="w-[300px] shrink-0 snap-start sm:w-[320px] lg:w-auto flex flex-col"
        >
          {/* Realistic Mobile Phone Frame */}
          <div className="flex-1 rounded-[26px] border-[5px] border-[#18181B] bg-[#18181B] p-1 shadow-sm">
            <div
              className={`h-full overflow-hidden rounded-[20px] ${tpl.shellClass}`}
            >
              {/* Subtle Phone Top Bar */}
              <div className={`flex items-center justify-between px-4 pt-2 pb-1 text-[10px] font-semibold opacity-70 ${tpl.headerBg}`}>
                <span>9:41</span>
                <span className="h-1.5 w-10 rounded-full bg-current opacity-25" />
                <span>5G</span>
              </div>

              {/* Mobile Menu Header */}
              <div className={`px-4 pt-1 pb-3.5 ${tpl.headerBg}`}>
                <p className={`text-base font-bold leading-tight ${tpl.titleFont}`}>
                  {tpl.restaurant}
                </p>
                <p className="mt-0.5 text-[11px] opacity-75">{tpl.location}</p>
              </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 border-b border-stone-200/80 px-3.5 py-2 text-[10px] font-bold">
              <span className="rounded-full bg-[#E15A2B] px-2.5 py-0.5 text-white">
                All Dishes
              </span>
              <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-stone-600">
                Starters
              </span>
              <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-stone-600">
                Mains
              </span>
            </div>

            {/* Dishes */}
            <div className="p-3.5 space-y-2.5">
              {tpl.dishes.map((dish) => (
                <div
                  key={dish.name}
                  className={`flex items-center justify-between gap-2.5 ${tpl.cardClass}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex h-3 w-3 items-center justify-center rounded-[2px] border ${
                          dish.diet === "VEG" ? "border-emerald-600" : "border-red-600"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            dish.diet === "VEG" ? "bg-emerald-600" : "bg-red-600"
                          }`}
                        />
                      </span>
                      {dish.tag && (
                        <span className="text-[10px] font-bold text-[#C94A1E]">
                          {dish.tag}
                        </span>
                      )}
                    </div>
                    <p className={`mt-0.5 truncate text-xs font-bold ${tpl.titleFont}`}>
                      {dish.name}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-stone-600 tabular-nums">
                      {dish.price}
                    </p>
                  </div>

                  {dish.image ? (
                    <div className="relative shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="h-14 w-14 rounded-lg object-cover"
                      />
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md border border-[#E15A2B] bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#C94A1E] shadow-2xs">
                        + ADD
                      </span>
                    </div>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-[#E15A2B] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#C94A1E]">
                      + ADD
                    </span>
                  )}
                </div>
              ))}
            </div>
            </div>
          </div>

          {/* Template Caption */}
          <div className="mt-3 px-1">
            <p className="text-sm font-bold text-[#18181B]">{tpl.name}</p>
            <p className="mt-0.5 text-xs text-stone-600">{tpl.tagline}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
