"use client";

import * as React from "react";
import { ArrowRight, Check, Globe, Utensils } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";

type HeroLang = "en-IN" | "hi-IN" | "gu-IN" | "bn-IN";

const HERO_LANGS: Array<{ code: HeroLang; label: string }> = [
  { code: "en-IN", label: "EN" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "gu-IN", label: "ગુજરાતી" },
  { code: "bn-IN", label: "বাংলা" },
];

const HERO_DISHES: Array<{
  id: string;
  image: string;
  halfPrice: number;
  fullPrice: number;
  tag: string;
  name: Record<HeroLang, string>;
  portion: Record<HeroLang, { half: string; full: string }>;
}> = [
  {
    id: "paneer-tikka",
    image:
      "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=240&q=80",
    halfPrice: 190,
    fullPrice: 340,
    tag: "Bestseller",
    name: {
      "en-IN": "Paneer Tikka Masala",
      "hi-IN": "पनीर टिक्का मसाला",
      "gu-IN": "પનીર ટિક્કા મસાલા",
      "bn-IN": "পনির টিক্কা মশালা",
    },
    portion: {
      "en-IN": { half: "Half", full: "Full" },
      "hi-IN": { half: "हाफ", full: "फुल" },
      "gu-IN": { half: "હાફ", full: "ફુલ" },
      "bn-IN": { half: "হাফ", full: "ফুল" },
    },
  },
  {
    id: "dal-makhani",
    image:
      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=240&q=80",
    halfPrice: 160,
    fullPrice: 280,
    tag: "Chef's Special",
    name: {
      "en-IN": "Dal Makhani",
      "hi-IN": "दाल मखनी",
      "gu-IN": "દાળ મખની",
      "bn-IN": "ডাল মাখনি",
    },
    portion: {
      "en-IN": { half: "Half", full: "Full" },
      "hi-IN": { half: "हाफ", full: "फुल" },
      "gu-IN": { half: "હાફ", full: "ફુલ" },
      "bn-IN": { half: "হাফ", full: "ফুল" },
    },
  },
];

interface EditorialHeroProps {
  qrDataUrl: string;
  demoUrl: string;
}

export function EditorialHero({ qrDataUrl, demoUrl }: EditorialHeroProps) {
  const [lang, setLang] = React.useState<HeroLang>("en-IN");

  return (
    <section className="overflow-x-clip bg-[#FAF8F5] pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left: Editorial Copy & Primary Actions */}
          <div className="min-w-0 lg:col-span-5">
            <h1 className="text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[#18181B] sm:text-[2.85rem] lg:text-[3.25rem]">
              Run your restaurant.
              <br className="hidden lg:block" /> Serve better.
            </h1>

            <p className="mt-5 max-w-lg text-[16px] leading-[1.6] text-stone-600 sm:text-[17px]">
              Manage your menus, table orders, kitchen and payments from one simple platform.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                size="lg"
                variant="brand"
                asChild
                className="h-12 rounded-xl px-6 text-[15px] font-bold"
              >
                <TrackedTrialLink href="/register" eventParams={{ placement: "hero" }}>
                  Start 14-day free trial
                  <ArrowRight className="h-4 w-4" />
                </TrackedTrialLink>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="h-12 rounded-xl border-stone-300 bg-white px-6 text-[15px] font-semibold text-[#18181B] hover:bg-stone-50"
              >
                <TrackedDemoLink
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  eventParams={{ placement: "hero" }}
                >
                  Explore live demo
                </TrackedDemoLink>
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200/90 pt-5 text-xs font-medium text-stone-600 sm:text-[13px]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#E15A2B]" />
                No guest app download
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#E15A2B]" />
                0% order commission
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#E15A2B]" />
                Direct merchant UPI
              </span>
            </div>
          </div>

          {/* Right: Art-Directed Hospitality + Product Composition */}
          <div className="min-w-0 lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-[#18181B]">
              {/* Authentic Indian Restaurant Table Photograph */}
              <div className="relative h-[220px] w-full sm:h-[360px] lg:h-[520px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/landing/hero-indian-table.jpg"
                  alt="Warm Indian restaurant dining table with Paneer Tikka, Dal Makhani, and garlic naan"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#18181B]/80 via-[#18181B]/25 to-[#18181B]/10" />

                {/* Compact Kitchen Order Notification — anchored top-left */}
                <div className="absolute left-3.5 top-3.5 sm:left-5 sm:top-5">
                  <div className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#18181B]/88 px-3.5 py-2 text-white backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <div className="text-left">
                      <p className="text-[11px] font-bold leading-tight tracking-wide text-white">
                        KOT #104 · Table 4
                      </p>
                      <p className="text-[10px] text-stone-300">
                        2 items sent to kitchen · Preparing
                      </p>
                    </div>
                  </div>
                </div>

                {/* Realistic Table QR Stand — anchored bottom-left on sm+ */}
                <div className="hidden sm:block sm:absolute sm:bottom-5 sm:left-5">
                  <div className="w-[144px] rounded-xl border border-stone-200/90 bg-[#FAF8F5] p-3 text-center shadow-lg">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#C94A1E]">
                      Table 4
                    </p>
                    <div className="mt-1.5 overflow-hidden rounded-lg bg-white p-1.5 border border-stone-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrDataUrl}
                        alt="Table 4 QR Code"
                        className="mx-auto h-24 w-24 object-contain"
                      />
                    </div>
                    <p className="mt-1.5 text-[10px] font-semibold text-stone-700">
                      Scan to view &amp; order
                    </p>
                  </div>
                </div>
              </div>

              {/* Readable Customer Mobile Menu — anchored bottom-right on lg+, cleanly stacked below photo on mobile */}
              <div className="bg-[#FAF8F5] p-3.5 sm:p-4 lg:absolute lg:bottom-5 lg:right-5 lg:w-[320px] lg:rounded-2xl lg:border lg:border-stone-200/90 lg:bg-white lg:p-4 lg:shadow-xl">
                <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Utensils className="h-4 w-4 shrink-0 text-[#E15A2B]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#18181B]">
                        Spice Garden
                      </p>
                      <p className="text-[10px] font-medium text-stone-500">
                        Table 4 · Dine-In Menu
                      </p>
                    </div>
                  </div>
                  <div
                    role="group"
                    aria-label="Preview menu language"
                    className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5"
                  >
                    <Globe className="mx-1 h-3 w-3 text-stone-400 hidden sm:block" />
                    {HERO_LANGS.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => setLang(l.code)}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                          lang === l.code
                            ? "bg-[#18181B] text-white"
                            : "text-stone-600 hover:text-[#18181B]"
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 space-y-2.5">
                  {HERO_DISHES.map((dish) => (
                    <div
                      key={dish.id}
                      className="flex items-center gap-3 rounded-xl border border-stone-200/80 bg-white p-2 lg:bg-[#FAF8F5]/60"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={dish.image}
                        alt={dish.name["en-IN"]}
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex h-3 w-3 items-center justify-center rounded-[2px] border border-emerald-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                          </span>
                          <span className="text-[10px] font-bold text-[#C94A1E]">
                            {dish.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#18181B]">
                          {dish.name[lang]}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-stone-600 tabular-nums">
                          {dish.portion[lang].half} ₹{dish.halfPrice} ·{" "}
                          {dish.portion[lang].full} ₹{dish.fullPrice}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#18181B] px-3 py-2 text-xs text-white">
                  <span className="font-semibold tabular-nums">2 items · ₹350</span>
                  <span className="font-bold text-amber-300">Running Table Bill</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
