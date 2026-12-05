"use client";

import * as React from "react";
import { PauseIcon } from "@solar-icons/react/linear/pause";
import { PlayIcon } from "@solar-icons/react/linear/play";
import {
  Receipt,
  RefreshCw,
  Utensils,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { HERO_DEMO, HERO_DISHES } from "./motion-config";
import { useDemoTimeline, type DemoTimelineStep } from "./use-demo-timeline";

type StoryLang = "en-IN" | "hi-IN" | "gu-IN" | "ur-IN";

interface StoryLanguage {
  code: StoryLang;
  label: string;
  short: string;
  rtl?: boolean;
}

interface StoryDish {
  id: string;
  name: Record<StoryLang, string>;
  portion: Record<StoryLang, string>;
  tag: Record<StoryLang, string>;
  price: number;
  quantity: number;
  image?: string;
}

interface StoryStep extends DemoTimelineStep {
  id: StoryLang;
  label: string;
  caption: string;
}

const STORY_LANGUAGES: readonly StoryLanguage[] = [
  { code: "en-IN", label: "English", short: "EN" },
  { code: "hi-IN", label: "हिन्दी", short: "हिं" },
  { code: "gu-IN", label: "ગુજરાતી", short: "ગુ" },
  { code: "ur-IN", label: "اردو", short: "اردو", rtl: true },
];

const STORY_STEPS: readonly StoryStep[] = [
  {
    id: "en-IN",
    start: 0,
    duration: 2800,
    label: "English",
    caption: "The guest reads in English. The kitchen still gets one clean English ticket.",
  },
  {
    id: "hi-IN",
    start: 2800,
    duration: 2800,
    label: "हिन्दी",
    caption: "The guest switches to Hindi. The ticket and bill stay consistent for staff.",
  },
  {
    id: "gu-IN",
    start: 5600,
    duration: 2800,
    label: "ગુજરાતી",
    caption: "The guest switches to Gujarati. No second menu has to be printed.",
  },
  {
    id: "ur-IN",
    start: 8400,
    duration: 2800,
    label: "اردو",
    caption: "The guest switches to Urdu. The kitchen view remains one clean ticket.",
  },
];

const STORY_DISHES: readonly StoryDish[] = [
  {
    id: "paneer",
    name: {
      "en-IN": HERO_DISHES.paneer.name["en-IN"],
      "hi-IN": HERO_DISHES.paneer.name["hi-IN"],
      "gu-IN": HERO_DISHES.paneer.name["gu-IN"],
      "ur-IN": "پنیر تکہ مصالحہ",
    },
    portion: {
      "en-IN": HERO_DISHES.paneer.portion["en-IN"],
      "hi-IN": HERO_DISHES.paneer.portion["hi-IN"],
      "gu-IN": HERO_DISHES.paneer.portion["gu-IN"],
      "ur-IN": "ہاف",
    },
    tag: {
      "en-IN": HERO_DISHES.paneer.tag["en-IN"],
      "hi-IN": HERO_DISHES.paneer.tag["hi-IN"],
      "gu-IN": HERO_DISHES.paneer.tag["gu-IN"],
      "ur-IN": "بیسٹ سیلر",
    },
    price: HERO_DISHES.paneer.price,
    quantity: HERO_DISHES.paneer.quantity,
    image: HERO_DISHES.paneer.image,
  },
  {
    id: "naan",
    name: {
      "en-IN": HERO_DISHES.naan.name["en-IN"],
      "hi-IN": HERO_DISHES.naan.name["hi-IN"],
      "gu-IN": HERO_DISHES.naan.name["gu-IN"],
      "ur-IN": "بٹر نان",
    },
    portion: {
      "en-IN": HERO_DISHES.naan.portion["en-IN"],
      "hi-IN": HERO_DISHES.naan.portion["hi-IN"],
      "gu-IN": HERO_DISHES.naan.portion["gu-IN"],
      "ur-IN": "ہر ایک",
    },
    tag: {
      "en-IN": HERO_DISHES.naan.tag["en-IN"],
      "hi-IN": HERO_DISHES.naan.tag["hi-IN"],
      "gu-IN": HERO_DISHES.naan.tag["gu-IN"],
      "ur-IN": "تندور",
    },
    price: HERO_DISHES.naan.price,
    quantity: HERO_DISHES.naan.quantity,
  },
];

function Money({ value }: { value: number }) {
  return <span className="tabular-nums">{formatCurrency(value, "INR")}</span>;
}

export function StoryMotion({
  className,
  autoPlay = true,
}: {
  className?: string;
  autoPlay?: boolean;
}) {
  const {
    step,
    playing,
    rootRef,
    progressRef,
    toggle,
    replay,
    goToStep,
  } = useDemoTimeline({
    steps: STORY_STEPS,
    autoPlay,
    reducedMotionFallbackStepId: "hi-IN",
  });

  const lang = step.id;
  const language = STORY_LANGUAGES.find((item) => item.code === lang) ?? STORY_LANGUAGES[0];
  const direction = language.rtl ? "rtl" : "ltr";
  const total = STORY_DISHES.reduce((sum, dish) => sum + dish.price * dish.quantity, 0);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Animated multilingual guest story"
      className={cn("w-full", className)}
    >
      <p className="sr-only">
        The guest changes the menu language on their phone from English to Hindi, Gujarati, and
        Urdu. The kitchen ticket and the Table 4 bill stay in English and keep the same items and
        total.
      </p>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        <div className="flex justify-center lg:col-span-5">
          <div className="w-full max-w-[318px]">
            <div className="rounded-[30px] border-[6px] border-[#18181B] bg-[#18181B] p-1.5 shadow-[0_28px_60px_-40px_rgba(24,24,27,0.65)]">
              <div className="overflow-hidden rounded-[22px] bg-[#FAF8F5]">
                <div className="flex items-center justify-between px-4 pb-1 pt-2 text-[9px] font-semibold text-stone-500">
                  <span>9:41</span>
                  <span className="h-1.5 w-10 rounded-full bg-stone-300" />
                  <span>5G</span>
                </div>

                <div className="border-b border-stone-200 px-4 pb-3 pt-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold leading-tight text-[#18181B]">
                        {HERO_DEMO.restaurant}
                      </p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        {HERO_DEMO.table} · Live menu
                      </p>
                    </div>
                    <span className="rounded-full bg-[#18181B] px-2 py-0.5 text-[9px] font-bold text-white">
                      {language.short}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Guest menu language"
                    className="mt-2.5 flex gap-1 overflow-x-auto pb-1"
                  >
                    {STORY_LANGUAGES.map((item, index) => (
                      <button
                        key={item.code}
                        type="button"
                        aria-pressed={lang === item.code}
                        onClick={() => goToStep(index)}
                        className={cn(
                          "shrink-0 rounded-md border px-1.5 py-0.5 text-[9px] font-bold transition-colors",
                          lang === item.code
                            ? "border-[#18181B] bg-[#18181B] text-white"
                            : "border-stone-200 bg-white text-stone-600 hover:text-[#18181B]"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  key={lang}
                  dir={direction}
                  className={cn("space-y-2 p-3 motion-enter", language.rtl && "text-right")}
                >
                  {STORY_DISHES.map((dish) => (
                    <div
                      key={dish.id}
                      className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white p-2.5"
                    >
                      {dish.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={dish.image}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E15A2B]/10 text-[#C94A1E]">
                          <Utensils className="h-4 w-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-bold text-[#18181B]">
                          {dish.name[lang]}
                        </p>
                        <p className="mt-0.5 text-[10px] text-stone-500">
                          {dish.quantity}× · {dish.portion[lang]} · {dish.tag[lang]}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] font-bold text-[#18181B] tabular-nums">
                        <Money value={dish.price * dish.quantity} />
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[#18181B] px-3 py-2.5 text-white">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-stone-300">
                        Round 1
                      </p>
                      <p className="text-sm font-extrabold tabular-nums">
                        <Money value={total} />
                      </p>
                    </div>
                    <span className="rounded-full bg-[#E15A2B] px-2 py-0.5 text-[9px] font-bold">
                      Sent
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <div aria-hidden="true" className="h-0.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                <div
                  ref={progressRef}
                  className="h-full origin-left rounded-full bg-[#E15A2B]"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
              <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-[#C94A1E]">
                {step.label} · 11s
              </span>
            </div>

            <p className="mt-1 text-[10px] leading-4 text-stone-500">
              {playing ? "Auto-switching guest language." : "Paused. Pick a language."}
            </p>
          </div>
        </div>

        <div className="grid gap-3 lg:col-span-7 lg:grid-rows-2">
          <div className="rounded-xl border border-stone-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-stone-500">
                <Utensils className="h-3.5 w-3.5 text-[#E15A2B]" />
                Kitchen ticket
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-800">
                English
              </span>
            </div>

            <div className="mt-2.5 rounded-lg border border-stone-200 bg-[#FAF8F5] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold text-[#18181B]">
                  {HERO_DEMO.roundOneLabel}{" "}
                  <span className="font-semibold text-stone-500">· {HERO_DEMO.table}</span>
                </p>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                  Preparing
                </span>
              </div>
              <div className="mt-1.5 space-y-0.5 text-[10px] text-stone-600">
                <p>1× Paneer Tikka Masala (Half)</p>
                <p>2× Butter Naan</p>
              </div>
              <p className="mt-2 text-[9px] font-semibold text-stone-500">
                Sent {HERO_DEMO.sentAt} · staff view stays in English.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-stone-500">
                <Receipt className="h-3.5 w-3.5 text-[#E15A2B]" />
                Counter bill
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-800">
                Open
              </span>
            </div>

            <div className="mt-2.5 rounded-lg border border-stone-200 bg-[#FAF8F5] p-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-stone-500">
                  Round 1 · {HERO_DEMO.roundOneLabel}
                </span>
                <span className="font-bold text-[#18181B] tabular-nums">
                  <Money value={total} />
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2 border-t border-stone-200 pt-2">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-stone-500">
                    Table total
                  </p>
                  <p className="text-[10px] text-stone-500">Direct UPI · 0% commission</p>
                </div>
                <p className="text-base font-extrabold text-[#18181B] tabular-nums">
                  <Money value={total} />
                </p>
              </div>
            </div>

            <p className="mt-2 text-[9px] font-semibold leading-4 text-stone-500">
              Language changes on the guest phone only. The table, ticket, and bill stay the same.
            </p>
          </div>
        </div>
      </div>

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
              aria-label={playing ? "Pause language demonstration" : "Play language demonstration"}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950 sm:min-h-8"
            >
              {playing ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={replay}
              aria-label="Replay language demonstration"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950 sm:min-h-8"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Replay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
