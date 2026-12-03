"use client";

import * as React from "react";
import { Check, Globe, ShoppingBag } from "@/components/ui/icons";

type DemoLang = "en-IN" | "hi-IN" | "bn-IN" | "gu-IN" | "ta-IN" | "ur-IN";

interface DemoDish {
  id: string;
  diet: "VEG" | "NON_VEG";
  tags: string[];
  variants: Array<{ id: string; label: Record<DemoLang, string>; price: number }>;
  name: Record<DemoLang, string>;
  desc: Record<DemoLang, string>;
}

const LANGS: Array<{ code: DemoLang; label: string; native: string; rtl?: boolean }> = [
  { code: "en-IN", label: "English", native: "English" },
  { code: "hi-IN", label: "Hindi", native: "हिन्दी" },
  { code: "bn-IN", label: "Bengali", native: "বাংলা" },
  { code: "gu-IN", label: "Gujarati", native: "ગુજરાતી" },
  { code: "ta-IN", label: "Tamil", native: "தமிழ்" },
  { code: "ur-IN", label: "Urdu", native: "اردو", rtl: true },
];

const DEMO_DISHES: DemoDish[] = [
  {
    id: "paneer-tikka",
    diet: "VEG",
    tags: ["Bestseller", "Jain"],
    variants: [
      {
        id: "half",
        price: 190,
        label: {
          "en-IN": "Half",
          "hi-IN": "हाफ",
          "bn-IN": "হাফ",
          "gu-IN": "હાફ",
          "ta-IN": "அரை",
          "ur-IN": "ہاف",
        },
      },
      {
        id: "full",
        price: 340,
        label: {
          "en-IN": "Full",
          "hi-IN": "फुल",
          "bn-IN": "ফুল",
          "gu-IN": "ફુલ",
          "ta-IN": "முழு",
          "ur-IN": "فل",
        },
      },
    ],
    name: {
      "en-IN": "Paneer Tikka Masala",
      "hi-IN": "पनीर टिक्का मसाला",
      "bn-IN": "পনির টিক্কা মশালা",
      "gu-IN": "પનીર ટિક્કા મસાલા",
      "ta-IN": "பனீர் டிக்கா மசாலா",
      "ur-IN": "پنیر تکہ مصالحہ",
    },
    desc: {
      "en-IN": "Char-grilled cottage cheese simmered in spiced tomato gravy.",
      "hi-IN": "तंदूर में भुना पनीर, मसालेदार टमाटर ग्रेवी के साथ।",
      "bn-IN": "তন্দুরে ভাজা পনির, মশলাদার টমেটো গ্রেভিতে রান্না।",
      "gu-IN": "તંદૂરમાં શેકેલું પનીર, મસાલેદાર ટામેટાની ગ્રેવી સાથે.",
      "ta-IN": "தந்தூரில் சுட்ட பனீர், மசாலா தக்காளி கிரேவியுடன்.",
      "ur-IN": "تندور میں بھنا ہوا پنیر، مصالحہ دار ٹماٹر گریوی کے ساتھ۔",
    },
  },
  {
    id: "dal-makhani",
    diet: "VEG",
    tags: ["Chef's Special"],
    variants: [
      {
        id: "half",
        price: 160,
        label: {
          "en-IN": "Half",
          "hi-IN": "हाफ",
          "bn-IN": "হাফ",
          "gu-IN": "હાફ",
          "ta-IN": "அரை",
          "ur-IN": "ہاف",
        },
      },
      {
        id: "full",
        price: 280,
        label: {
          "en-IN": "Full",
          "hi-IN": "फुल",
          "bn-IN": "ফুল",
          "gu-IN": "ફુલ",
          "ta-IN": "முழு",
          "ur-IN": "فل",
        },
      },
    ],
    name: {
      "en-IN": "Dal Makhani",
      "hi-IN": "दाल मखनी",
      "bn-IN": "ডাল মাখনি",
      "gu-IN": "દાળ મખની",
      "ta-IN": "தால் மக்கனி",
      "ur-IN": "دال مکھنی",
    },
    desc: {
      "en-IN": "Slow-cooked black lentils finished with butter and cream.",
      "hi-IN": "धीमी आंच पर पकी काली दाल, मक्खन और क्रीम के साथ।",
      "bn-IN": "ধীরে রান্না করা কালো ডাল, মাখন ও ক্রিম দিয়ে পরিবেশিত।",
      "gu-IN": "ધીમા તાપે રાંધેલી કાળી દાળ, માખણ અને ક્રીમ સાથે.",
      "ta-IN": "மெதுவாக சமைத்த கருப்பு உளுந்து, வெண்ணெய் மற்றும் கிரீமுடன்.",
      "ur-IN": "دھیمی آنچ پر پکی کالی دال، مکھن اور کریم کے ساتھ۔",
    },
  },
  {
    id: "masala-chai",
    diet: "VEG",
    tags: ["Bestseller"],
    variants: [
      {
        id: "regular",
        price: 40,
        label: {
          "en-IN": "Regular",
          "hi-IN": "रेगुलर",
          "bn-IN": "রেগুলার",
          "gu-IN": "રેગ્યુલર",
          "ta-IN": "சாதாரண",
          "ur-IN": "ریگولر",
        },
      },
      {
        id: "kulhad",
        price: 60,
        label: {
          "en-IN": "Kulhad",
          "hi-IN": "कुल्हड़",
          "bn-IN": "ভাঁড়",
          "gu-IN": "કુલ્હડ",
          "ta-IN": "மண்குவளை",
          "ur-IN": "کلہڑ",
        },
      },
    ],
    name: {
      "en-IN": "Ginger Cardamom Chai",
      "hi-IN": "अदरक इलायची चाय",
      "bn-IN": "আদা এলাচ চা",
      "gu-IN": "આદુ એલચી ચા",
      "ta-IN": "இஞ்சி ஏலக்காய் தேநீர்",
      "ur-IN": "ادرک الائچی چائے",
    },
    desc: {
      "en-IN": "Freshly brewed Assam tea with crushed ginger and green cardamom.",
      "hi-IN": "ताज़ा अदरक और हरी इलायची के साथ उबली असम चाय।",
      "bn-IN": "তাজা আদা ও সবুজ এলাচ দিয়ে ফোটানো আসাম চা।",
      "gu-IN": "તાજા આદુ અને લીલી એલચી સાથે ઉકાળેલી આસામ ચા.",
      "ta-IN": "புதிய இஞ்சி மற்றும் ஏலக்காயுடன் காய்ச்சிய அசாம் தேநீர்.",
      "ur-IN": "تازہ ادرک اور سبز الائچی کے ساتھ ابلی ہوئی آسام چائے۔",
    },
  },
];

export function MultilingualMenuSimulator() {
  const [lang, setLang] = React.useState<DemoLang>("hi-IN");
  const [mode, setMode] = React.useState<"ORDERING" | "VIEW_ONLY">("ORDERING");
  const [selectedVariant, setSelectedVariant] = React.useState<Record<string, string>>({
    "paneer-tikka": "half",
    "dal-makhani": "full",
    "masala-chai": "kulhad",
  });
  const [cart, setCart] = React.useState<Record<string, number>>({
    "paneer-tikka:half": 1,
  });

  const activeLangMeta = LANGS.find((l) => l.code === lang) ?? LANGS[0];

  const totalItems = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalAmount = Object.entries(cart).reduce((sum, [key, qty]) => {
    const [dishId, varId] = key.split(":");
    const dish = DEMO_DISHES.find((d) => d.id === dishId);
    const variant = dish?.variants.find((v) => v.id === varId);
    return sum + (variant?.price || 0) * qty;
  }, 0);

  function addItem(dishId: string, varId: string) {
    const key = `${dishId}:${varId}`;
    setCart((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Controls Column */}
      <div className="space-y-5 lg:col-span-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            1. Pick a guest language
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  lang === l.code
                    ? "border-stone-950 bg-stone-950 text-white"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                {l.native}
                {l.code !== "en-IN" && (
                  <span className="ml-1.5 opacity-70">({l.label})</span>
                )}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Supports 22 Indian languages + English with automatic right-to-left (RTL) layout for
            Urdu, Kashmiri, and Sindhi.
          </p>
        </div>

        <div className="border-t border-stone-200 pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            2. Switch operating mode
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode("ORDERING")}
              className={`rounded-lg border p-3 text-left transition cursor-pointer ${
                mode === "ORDERING"
                  ? "border-[#E15A2B] bg-[#E15A2B]/5"
                  : "border-stone-200 bg-white hover:bg-stone-50"
              }`}
            >
              <p className="text-xs font-bold text-stone-950">Menu + Ordering</p>
              <p className="mt-1 text-[11px] leading-4 text-stone-600">
                Guests select Half/Full portions and place table orders.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMode("VIEW_ONLY")}
              className={`rounded-lg border p-3 text-left transition cursor-pointer ${
                mode === "VIEW_ONLY"
                  ? "border-[#E15A2B] bg-[#E15A2B]/5"
                  : "border-stone-200 bg-white hover:bg-stone-50"
              }`}
            >
              <p className="text-xs font-bold text-stone-950">View-Only Menu</p>
              <p className="mt-1 text-[11px] leading-4 text-stone-600">
                Hides cart &amp; checkout when waiters take orders verbally.
              </p>
            </button>
          </div>
        </div>

        <ul className="space-y-2 border-t border-stone-200 pt-4 text-sm text-stone-700">
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>Half / Full, Regular / Kulhad, and custom portion pricing</span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>Bestseller, Chef&apos;s Special, Spicy, and Jain dietary tags</span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>Manual translation edits stay protected when updating menus</span>
          </li>
        </ul>
      </div>

      {/* Live Preview Phone/Card */}
      <div className="lg:col-span-7">
        <div
          dir={activeLangMeta.rtl ? "rtl" : "ltr"}
          className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-stone-200 bg-stone-950 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-bold">Spice Garden Kitchen</p>
              <p className="text-[11px] text-stone-300">
                {mode === "ORDERING" ? "Table 4 · Dine-In Ordering" : "Digital View-Only Menu"}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
              <Globe className="h-3 w-3 text-amber-300" />
              {activeLangMeta.native}
            </span>
          </div>

          <div className="divide-y divide-stone-100 p-4">
            {DEMO_DISHES.map((dish) => {
              const activeVarId = selectedVariant[dish.id] || dish.variants[0].id;
              const activeVar =
                dish.variants.find((v) => v.id === activeVarId) || dish.variants[0];
              const lineQty = cart[`${dish.id}:${activeVar.id}`] || 0;

              return (
                <div key={dish.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-xs border border-emerald-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                        </span>
                        {dish.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-stone-950">
                        {dish.name[lang]}
                      </h3>
                      <p className="mt-0.5 text-xs leading-5 text-stone-600">
                        {dish.desc[lang]}
                      </p>

                      {/* Portion selector */}
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {dish.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setSelectedVariant((prev) => ({ ...prev, [dish.id]: v.id }))
                            }
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                              activeVar.id === v.id
                                ? "border-[#E15A2B] bg-[#E15A2B]/10 text-[#C94A1E]"
                                : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                            }`}
                          >
                            {v.label[lang]} · ₹{v.price}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold text-stone-950 tabular-nums">
                        ₹{activeVar.price}
                      </p>
                      {mode === "ORDERING" && (
                        <button
                          type="button"
                          onClick={() => addItem(dish.id, activeVar.id)}
                          className="mt-2 inline-flex min-h-9 items-center justify-center rounded-lg border border-[#E15A2B] bg-white px-3 text-xs font-bold text-[#C94A1E] hover:bg-[#E15A2B] hover:text-white transition cursor-pointer"
                        >
                          {lineQty > 0 ? `Added (${lineQty})` : "+ Add"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {mode === "ORDERING" ? (
            <div className="flex items-center justify-between border-t border-stone-200 bg-[#FAF8F5] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-700">
                <ShoppingBag className="h-4 w-4 text-[#E15A2B]" />
                <span>
                  {totalItems} {totalItems === 1 ? "item" : "items"} selected ·{" "}
                  <strong className="text-stone-950">₹{totalAmount}</strong>
                </span>
              </div>
              <span className="rounded-lg bg-[#E15A2B] px-3 py-1.5 text-xs font-bold text-white">
                Place Table Order
              </span>
            </div>
          ) : (
            <div className="border-t border-stone-200 bg-[#FAF8F5] px-4 py-2.5 text-center text-xs text-stone-600">
              View-only mode active — guests browse in their language and order with your staff.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
