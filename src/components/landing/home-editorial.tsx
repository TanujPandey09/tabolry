import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Globe,
  Printer,
  QrCode,
  Receipt,
} from "@/components/ui/icons";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import { ImportLiveDemo } from "@/components/landing/import-live-demo";
import { TemplateShowcaseGrid } from "@/components/landing/template-showcase";
import {
  HeroReveal,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/landing-motion";
import { WorkflowMotion } from "@/components/motion/workflow-motion";
import { HERO_DEMO, HERO_DISHES } from "@/components/motion/motion-config";

const container = "mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8";

const serifAccent = "inline-block font-serif font-medium italic tracking-[-0.01em]";

const advantages = [
  "0% order commission",
  "22+ Indian languages",
  "No guest app",
  "Direct merchant UPI",
];

const useCases = [
  {
    title: "Family restaurants & dhabas",
    body: "Repeat rounds and shared plates pile up on paper slips. Tablory keeps one running table bill, so every course stays attached until the table closes.",
    image: "/assets/landing/hero-indian-table.jpg",
    alt: "Tandoori starters, dal makhani, and naan on a warmly lit family restaurant table",
  },
  {
    title: "Cafés & QSRs",
    body: "Handwritten chits slow the counter at peak hours. Tablory prints half/full portions and add-ons straight to a 58 mm or 80 mm kitchen ticket.",
    image: "/assets/landing/usecase-cafe.jpg",
    alt: "Masala chai, iced coffee, and sandwiches at an Indian café counter",
  },
  {
    title: "Regional & vegetarian restaurants",
    body: "One printed menu cannot speak to every regular. Tablory serves the same live menu in 22+ Indian languages, with Veg and Jain filters.",
    image: "/assets/landing/usecase-regional.jpg",
    alt: "Vegetarian Indian thali with roti, dal, and seasonal vegetables",
  },
  {
    title: "Hotels, hostels & PGs",
    body: "Room and hostel orders blur into dine-in service. A separate Tablory delivery QR captures room or flat details and keeps them out of table sessions.",
    image: "/assets/landing/usecase-hotel.jpg",
    alt: "Breakfast tray with poha, parathas, and chai in a hotel room",
  },
] as const;

const heroBillRows = [
  { name: HERO_DISHES.paneer.name["en-IN"], qty: HERO_DISHES.paneer.quantity, price: HERO_DISHES.paneer.price },
  { name: HERO_DISHES.naan.name["en-IN"], qty: HERO_DISHES.naan.quantity, price: HERO_DISHES.naan.price },
  { name: HERO_DISHES.dal.name["en-IN"], qty: HERO_DISHES.dal.quantity, price: HERO_DISHES.dal.price },
];

const templateMenu = {
  cartCount: 2,
  cartTotal: "₹350",
  dishes: [
    {
      name: "Paneer Tikka Masala",
      portion: "Half",
      price: "₹190",
      description: "Char-grilled paneer in spiced tomato gravy",
      tag: "Bestseller",
      qty: 1,
      image: "/assets/landing/dish-paneer-tikka-masala.jpg",
    },
    {
      name: "Dal Makhani",
      portion: "Full",
      price: "₹160",
      description: "Slow-simmered black lentils with butter",
      tag: "Chef's special",
      qty: 1,
      image: "/assets/landing/dish-dal-makhani.jpg",
    },
    {
      name: "Butter Naan",
      portion: "Each",
      price: "₹55",
      description: "Tandoor-baked leavened flatbread",
      tag: "Tandoor",
      qty: 0,
      image: "/assets/landing/dish-butter-naan.jpg",
    },
  ],
};

export function HomeHero({ qrDataUrl, demoUrl }: { qrDataUrl: string; demoUrl: string }) {
  return (
    <section className="relative overflow-hidden bg-[#FAF8F5]">
      <div className={`${container} relative pb-9 pt-5 sm:pb-12 sm:pt-12 lg:pb-14 lg:pt-16`}>
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-center lg:gap-12 xl:gap-16">
          <div className="lg:col-span-5">
            <HeroReveal delay={0}>
              <h1 className="text-balance text-[2.1rem] min-[375px]:text-[2.35rem] font-semibold leading-[1.04] tracking-[-0.045em] text-[#18181B] sm:text-[3.9rem] lg:text-[4.5rem]">
                Every table.
                <br />
                <span className={`${serifAccent} text-[#E15A2B]`}>One live bill.</span>
              </h1>
            </HeroReveal>
            <HeroReveal delay={0.08}>
              <p className="mt-3.5 max-w-[520px] text-pretty text-[15px] leading-6 text-stone-700 sm:hidden">
                Digital menus, table ordering and live kitchen tickets for Indian restaurants. Every
                order stays on one running bill, with payments going directly to your merchant UPI.
              </p>
              <p className="mt-6 hidden max-w-[520px] text-pretty text-[18px] leading-8 text-stone-700 sm:block">
                QR menu and table-ordering software built for Indian restaurants. Guests scan, browse
                menus in 22+ Indian languages, and order without an app. Every round stays on one live
                bill, with payments going directly to your merchant UPI account.
              </p>
            </HeroReveal>
            <HeroReveal delay={0.14}>
              <div className="mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:items-center sm:gap-3">
                <TrackedTrialLink
                  href="/register"
                  eventParams={{ placement: "hero" }}
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#E15A2B] px-6 text-[15px] font-bold text-white shadow-[0_12px_28px_-16px_rgba(225,90,43,0.9)] transition-all duration-200 hover:bg-[#C94A1E] active:scale-[0.98]"
                >
                  Start 14-day free trial
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </TrackedTrialLink>
                <TrackedDemoLink
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  eventParams={{ placement: "hero" }}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-6 text-[15px] font-semibold text-[#18181B] transition-all duration-200 hover:border-stone-400 hover:bg-stone-50 active:scale-[0.98]"
                >
                  Explore the live menu
                </TrackedDemoLink>
              </div>
            </HeroReveal>
            <HeroReveal delay={0.2}>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-medium text-stone-600 sm:mt-6 sm:gap-x-6 sm:text-[15px]">
                <span className="hidden items-center gap-2 sm:inline-flex">
                  <Check className="h-4 w-4 text-[#C94A1E]" />
                  14-day free trial
                </span>
                <span className="inline-flex items-center gap-1.5 sm:gap-2">
                  <Check className="h-3.5 w-3.5 text-[#C94A1E] sm:h-4 sm:w-4" />
                  No guest app
                </span>
                <span className="inline-flex items-center gap-1.5 sm:gap-2">
                  <Check className="h-3.5 w-3.5 text-[#C94A1E] sm:h-4 sm:w-4" />
                  0% order commission
                </span>
              </div>
            </HeroReveal>
          </div>

          <HeroReveal delay={0.1} className="relative min-w-0 lg:col-span-7">
            <div className="relative aspect-[4/3.6] overflow-hidden rounded-[1.5rem] border border-stone-200/80 bg-[#18181B] shadow-[0_28px_70px_-42px_rgba(24,24,27,0.55)] sm:aspect-[16/11] sm:rounded-[1.75rem]">
              <Image
                src="/assets/landing/hero-indian-table.jpg"
                alt="Indian restaurant table with curries, breads, and a QR ordering card"
                fill
                priority
                sizes="(min-width: 1280px) 720px, (min-width: 1024px) 58vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18181B]/80 via-[#18181B]/15 to-transparent" aria-hidden="true" />
              <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#18181B]/80 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm sm:left-5 sm:top-5 sm:px-3.5 sm:py-1.5 sm:text-[11px]">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                Spice Garden · Table 04 Live
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-4 sm:bottom-4 sm:left-4 sm:right-4">
                <div className="w-full max-w-[300px] rounded-2xl border border-white/20 bg-white/96 p-3 shadow-xl backdrop-blur-md sm:p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">Live table bill</p>
                      <p className="mt-0.5 font-serif text-lg leading-none text-[#18181B] sm:text-xl">Table 04</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      Open
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1 border-t border-stone-100 pt-2 text-[12.5px] text-stone-700 sm:mt-3 sm:space-y-1.5 sm:pt-2.5 sm:text-[13px]">
                    {heroBillRows.map((item) => (
                      <div key={item.name} className="flex items-center justify-between gap-3">
                        <span className="truncate">
                          {item.name}
                          {item.qty > 1 ? <span className="text-stone-500"> × {item.qty}</span> : null}
                        </span>
                        <span className="shrink-0 font-semibold text-[#18181B] tabular-nums">
                          ₹{item.price * item.qty}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-stone-100 pt-2 sm:mt-2.5 sm:pt-2.5">
                    <p className="text-[11px] font-semibold text-stone-500">Running total · 2 rounds</p>
                    <p className="text-lg font-extrabold tracking-[-0.03em] text-[#18181B] tabular-nums sm:text-xl">₹{HERO_DEMO.tableTotal}</p>
                  </div>
                </div>

                <div className="hidden shrink-0 flex-col items-center rounded-2xl border border-white/20 bg-white p-3 text-center shadow-xl sm:flex">
                  <Image
                    src={qrDataUrl}
                    alt="QR code for the Spice Garden demo menu"
                    width={80}
                    height={80}
                    unoptimized
                    className="h-20 w-20"
                  />
                  <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-stone-600">Scan Table 04</p>
                </div>
              </div>
            </div>
          </HeroReveal>
        </div>
      </div>

      <div className="border-y border-stone-200 bg-white">
        <div className={`${container} py-3.5 sm:py-4`}>
          <StaggerGroup
            className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13.5px] font-semibold text-[#18181B] sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-8 sm:gap-y-3 sm:text-[15px]"
            stagger={0.05}
          >
            {advantages.map((item) => (
              <StaggerItem key={item}>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#E15A2B]" aria-hidden="true" />
                  <span>{item}</span>
                </span>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </div>
    </section>
  );
}

export function ProductStory() {
  return (
    <section id="product" className="scroll-mt-20 border-y border-stone-200 bg-white py-14 sm:py-20 lg:py-24">
      <div className={container}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:items-center lg:gap-16">
          <div>
            <Reveal>
              <h2 className="max-w-[560px] text-[2.25rem] font-semibold leading-[1.03] tracking-[-0.045em] text-[#18181B] sm:text-[3.5rem] lg:text-[3rem] xl:text-[3.5rem]">
                Less paperwork.
                <br />{" "}
                <span className={`${serifAccent} text-[#C94A1E]`}>More hospitality.</span>
              </h2>
              <p className="mt-5 max-w-[520px] text-[16px] leading-7 text-stone-600 sm:mt-6">
                From the first starter to the last cup of chai, keep your restaurant service organized
                without juggling paper slips and separate bills.
              </p>
            </Reveal>

            <StaggerGroup className="mt-8 divide-y divide-stone-200 border-t border-stone-200 sm:mt-9" stagger={0.08}>
              {[
                {
                  icon: Receipt,
                  title: "Keep every order organized.",
                  body: "Additional orders stay connected to the right table.",
                },
                {
                  icon: Printer,
                  title: "Give your kitchen clarity.",
                  body: "Items, portions and add-ons arrive together in each ticket.",
                },
                {
                  icon: QrCode,
                  title: "Keep payments in your hands.",
                  body: "Receive payments directly through your merchant UPI.",
                },
              ].map((item) => (
                <StaggerItem key={item.title}>
                  <div className="group flex gap-4 py-4.5 sm:py-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FAF8F5] text-[#C94A1E] transition-transform duration-200 group-hover:scale-105">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-bold text-[#18181B]">{item.title}</h3>
                      <p className="mt-1 text-[15px] leading-6 text-stone-600">{item.body}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>

          <Reveal delay={0.1}>
            <div className="group relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-stone-100 sm:rounded-[1.75rem] lg:aspect-square xl:aspect-[5/4]">
              <Image
                src="/assets/landing/service-indian-hospitality.jpg"
                alt="Restaurant staff member taking an order from guests at a warm Bengaluru café"
                fill
                sizes="(min-width: 1280px) 645px, (min-width: 1024px) 56vw, 100vw"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function WorkflowSection({ qrDataUrl, demoUrl }: { qrDataUrl: string; demoUrl: string }) {
  return (
    <section id="workflow" className="scroll-mt-20 bg-[#FAF8F5] py-14 sm:py-24 lg:py-28">
      <div className={container}>
        <Reveal>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-[2rem] font-semibold leading-[1.06] tracking-[-0.04em] text-[#18181B] sm:text-[2.75rem] lg:text-[3rem]">
                Follow one table through service.
              </h2>
              <p className="mt-3.5 text-[16px] leading-7 text-stone-600 sm:mt-4">
                From the first QR scan to a verified UPI payment, each step updates the same table
                session. No duplicate entry. No lost round.
              </p>
            </div>
            <TrackedDemoLink
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              eventParams={{ placement: "how_it_works" }}
              className="group inline-flex shrink-0 items-center gap-1.5 text-[15px] font-bold text-[#C94A1E] transition-colors hover:text-[#E15A2B]"
            >
              Open the guest demo
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </TrackedDemoLink>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mt-8 sm:mt-10">
          <WorkflowMotion qrDataUrl={qrDataUrl} />
        </Reveal>
      </div>
    </section>
  );
}

function TemplatePhone({
  variant,
  className,
}: {
  variant: "modern" | "classic" | "minimal";
  className?: string;
}) {
  const isModern = variant === "modern";
  const isClassic = variant === "classic";

  return (
    <div className={className}>
      <div className="mx-auto w-full max-w-[248px] sm:max-w-[270px]">
        <div className="rounded-[2rem] border border-stone-300 bg-[#18181B] p-1.5 shadow-[0_28px_60px_-40px_rgba(24,24,27,0.65)]">
          <div className="flex h-[430px] flex-col overflow-hidden rounded-[1.55rem] bg-white">
            <div className={`px-4 pb-3 pt-2.5 ${isModern ? "bg-[#18181B] text-white" : isClassic ? "bg-[#F7EEDF] text-stone-900" : "bg-white text-[#18181B]"}`}>
              <div className="flex items-center justify-between text-[9px] font-semibold opacity-60">
                <span>9:41</span>
                <span className="h-1 w-12 rounded-full bg-current opacity-25" />
                <span>5G</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <p className={`${isClassic ? "font-serif" : ""} text-lg font-bold leading-tight tracking-[-0.02em]`}>
                    Spice Garden
                  </p>
                  <p className="mt-0.5 text-[9px] font-medium opacity-60">Table 04 · Dine-in</p>
                </div>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${isModern ? "bg-white/10" : "bg-white"}`}>
                  <QrCode className="h-4 w-4 text-[#E15A2B]" />
                </span>
              </div>
            </div>

            <div className={`flex-1 overflow-hidden ${isModern ? "bg-[#F8F5F0]" : isClassic ? "bg-[#FAF7F2]" : "bg-white"} px-3 py-3`}>
              {isModern ? (
                <>
                  <div className="mb-2.5 flex gap-1.5 overflow-hidden">
                    {["Main Course", "Breads", "Drinks"].map((tab, index) => (
                      <span
                        key={tab}
                        className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${
                          index === 0 ? "bg-[#18181B] text-white" : "bg-white text-stone-500"
                        }`}
                      >
                        {tab}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {templateMenu.dishes.map((dish) => (
                      <div
                        key={dish.name}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-stone-200/70 bg-white p-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                            <p className="truncate text-[10.5px] font-bold leading-tight text-[#18181B]">
                              {dish.name}
                            </p>
                          </div>
                          <p className="mt-0.5 text-[9px] text-stone-500">
                            {dish.portion} · {dish.tag}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="text-[10.5px] font-extrabold tabular-nums text-[#18181B]">
                              {dish.price}
                            </span>
                            {dish.qty > 0 && (
                              <span className="rounded bg-[#E15A2B]/10 px-1.5 py-0.5 text-[8.5px] font-bold text-[#C94A1E]">
                                ×{dish.qty}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                          <Image src={dish.image} alt={dish.name} fill sizes="56px" className="object-cover" />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : isClassic ? (
                <>
                  <p className="border-b border-stone-300/80 pb-1.5 font-serif text-[11px] font-semibold text-stone-800">
                    Main Course &amp; Breads
                  </p>
                  <div className="divide-y divide-stone-200/90">
                    {templateMenu.dishes.map((dish) => (
                      <div key={dish.name} className="py-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                            <p className="truncate font-serif text-[12px] font-semibold leading-tight text-stone-900">
                              {dish.name}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10.5px] font-bold tabular-nums text-stone-900">
                            {dish.price}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 pl-3.5">
                          <p className="truncate text-[9px] text-stone-500">
                            {dish.portion} · {dish.description}
                          </p>
                          {dish.qty > 0 && (
                            <span className="shrink-0 text-[8.5px] font-bold text-[#3E322C]">
                              ×{dish.qty}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[10px] font-bold text-[#18181B]">Main Course &amp; Breads</span>
                    <span className="text-[9px] font-semibold text-stone-500">EN · हिन्दी</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {templateMenu.dishes.map((dish) => (
                      <div key={dish.name} className="flex items-center justify-between gap-2 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                            <p className="truncate text-[11px] font-bold text-[#18181B]">{dish.name}</p>
                          </div>
                          <p className="mt-0.5 pl-3.5 text-[9px] text-stone-500">
                            {dish.portion} · {dish.tag}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {dish.qty > 0 && (
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[8.5px] font-bold text-[#18181B]">
                              ×{dish.qty}
                            </span>
                          )}
                          <span className="text-[11px] font-bold tabular-nums text-[#18181B]">{dish.price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className={`px-3 pb-3 ${isModern ? "bg-[#F8F5F0]" : isClassic ? "bg-[#FAF7F2]" : "bg-white"}`}>
              <div className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-white ${isModern ? "bg-[#E15A2B]" : isClassic ? "bg-[#3E322C]" : "bg-[#18181B]"}`}>
                <span className="text-[9.5px] font-bold">{templateMenu.cartCount} items in cart</span>
                <span className="text-[10.5px] font-extrabold tabular-nums">{templateMenu.cartTotal}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 text-center">
          <p className="text-sm font-bold text-[#18181B]">{isModern ? "Modern" : isClassic ? "Classic" : "Minimal"}</p>
          <p className="mt-1 text-xs leading-5 text-stone-500">
            {isModern
              ? "Photo-forward for casual dining."
              : isClassic
                ? "Warm serif for family restaurants."
                : "Fast, scannable list for QSRs."}
          </p>
        </div>
      </div>
    </div>
  );
}

export function TemplateSection({ demoUrl }: { demoUrl: string }) {
  return (
    <section id="templates" className="scroll-mt-20 border-y border-stone-200 bg-white py-14 sm:py-24 lg:py-28">
      <div className={container}>
        <Reveal>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,0.7fr)] lg:items-end lg:gap-8">
            <h2 className="max-w-[700px] text-[2rem] font-semibold leading-[1.06] tracking-[-0.04em] text-[#18181B] sm:text-[2.75rem] lg:text-[3rem]">
              Three fronts.
              <br />
              <span className={`${serifAccent} text-[#C94A1E]`}>One menu.</span>
            </h2>
            <p className="max-w-[460px] text-[16px] leading-7 text-stone-600 lg:justify-self-end">
              Modern, Classic, and Minimal are not separate menus. They are three guest-facing
              layouts on the same live catalogue, so switching a template never means re-entering a dish.
            </p>
          </div>
        </Reveal>

        <TemplateShowcaseGrid
          modern={<TemplatePhone variant="modern" />}
          classic={<TemplatePhone variant="classic" />}
          minimal={<TemplatePhone variant="minimal" />}
        />

        <Reveal delay={0.08}>
          <div className="mt-10 flex flex-col gap-4 border-t border-stone-200 pt-5 text-[15px] text-stone-600 sm:mt-14 sm:flex-row sm:items-center sm:justify-between">
            <p>Same dishes, prices, portions, dietary indicators, and regional languages across every template.</p>
            <TrackedDemoLink
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              eventParams={{ placement: "templates" }}
              className="group inline-flex shrink-0 items-center gap-1.5 font-bold text-[#C94A1E] transition-colors hover:text-[#E15A2B]"
            >
              See the live guest menu
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </TrackedDemoLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function ImportSection() {
  return (
    <section id="menu-import" className="scroll-mt-20 bg-[#FAF8F5] py-14 sm:py-24 lg:py-28">
      <div className={container}>
        {/* 1. Heading and concise supporting description above the demonstration */}
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="text-[2rem] font-semibold leading-[1.06] tracking-[-0.04em] text-[#18181B] sm:text-[2.75rem] lg:text-[3rem]">
              Your printed menu is already
              <span className={`${serifAccent} text-[#C94A1E]`}> a good start.</span>
            </h2>
            <p className="mt-4 text-[16px] leading-7 text-stone-600">
              Upload a photo, scan, or PDF of your existing menu. Tablory’s AI-powered menu import
              extracts dishes, categories, portions, and prices into editable rows. Review, correct,
              and publish when you’re ready.
            </p>
          </div>
        </Reveal>

        {/* 2. Synchronized live printed-menu-to-digital extraction demonstration */}
        <Reveal delay={0.08}>
          <ImportLiveDemo />
        </Reveal>

        {/* 3. Three compact steps below the demonstration */}
        <StaggerGroup className="mt-8 grid gap-6 border-t border-stone-200 pt-7 md:grid-cols-3 md:gap-8" stagger={0.08}>
          {[
            { title: "Upload what you already have", body: "A phone photo, scan, or PDF in English or a supported Indian language." },
            { title: "Review every row", body: "Check the dish name, portion, price, and category before anything goes live." },
            { title: "Publish to every table", body: "Your QR codes keep working while the menu updates instantly." },
          ].map((step, index) => (
            <StaggerItem key={step.title}>
              <div className="flex items-start gap-3.5">
                <span className="font-serif text-2xl italic leading-none text-[#E15A2B]">0{index + 1}</span>
                <div>
                  <h3 className="text-[15px] font-bold text-[#18181B]">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{step.body}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* 4. Primary Import CTA beneath the steps */}
        <Reveal delay={0.1}>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <TrackedTrialLink
              href="/register"
              eventParams={{ placement: "menu_import" }}
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#18181B] px-6 text-[15px] font-bold text-white transition-all duration-200 hover:bg-[#2a2a2f] active:scale-[0.98]"
            >
              Import your menu
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </TrackedTrialLink>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-stone-500">
              <Clock className="h-4 w-4" />
              Changes go live immediately
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function UseCaseSection() {
  return (
    <section className="border-y border-stone-200 bg-white py-11 sm:py-20 lg:py-24">
      <div className={container}>
        <Reveal>
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,0.5fr)] lg:items-end lg:gap-6">
            <h2 className="max-w-[760px] text-[1.85rem] font-semibold leading-[1.08] tracking-[-0.04em] text-[#18181B] sm:text-[2.75rem] lg:text-[3rem]">
              For the way India{" "}
              <span className={`${serifAccent} ml-0.5 text-[#C94A1E]`}>actually dines.</span>
            </h2>
            <p className="max-w-[420px] text-[15px] leading-6 text-stone-600 sm:text-[16px] sm:leading-7 lg:justify-self-end">
              Street-side café, family thali house, or boutique stay: the same menu engine adapts to
              the service style in front of you.
            </p>
          </div>
        </Reveal>

        <StaggerGroup className="mt-6 grid grid-cols-1 gap-6 sm:mt-10 md:grid-cols-2 md:gap-8" stagger={0.08}>
          {useCases.map((useCase) => (
            <StaggerItem key={useCase.title}>
              <article className="group">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-stone-100 sm:aspect-video">
                  <Image
                    src={useCase.image}
                    alt={useCase.alt}
                    fill
                    sizes="(min-width: 1280px) 608px, (min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="mt-3 text-[17px] font-bold leading-snug tracking-[-0.02em] text-[#18181B] sm:mt-4 sm:text-[19px]">
                  {useCase.title}
                </h3>
                <p className="mt-1 max-w-[560px] text-[14.5px] leading-6 text-stone-600 sm:mt-1.5 sm:text-[15px]">
                  {useCase.body}
                </p>
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal delay={0.08}>
          <div className="mt-10 flex flex-col gap-4 border-t border-stone-200 pt-5 text-[15px] text-stone-600 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#C94A1E]" />
              One menu, served in the language your guests prefer.
            </p>
            <Link href="/contact" className="group inline-flex items-center gap-1.5 font-bold text-[#C94A1E] transition-colors hover:text-[#E15A2B]">
              Talk through your service style
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
