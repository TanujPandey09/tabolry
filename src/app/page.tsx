import Link from "next/link";
import {
  QrCode,
  Smartphone,
  BarChart3,
  Check,
  Utensils,
  Zap,
  ShieldCheck,
  ArrowRight,
  ShoppingBag,
  Clock,
  CheckCircle2,
  IndianRupee,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Reveal } from "@/components/ui/motion";
import { HeroTableSimulator } from "@/components/landing/hero-table-simulator";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");

const FAQ_ITEMS = [
  {
    q: "Do diners need to download an app to scan and order?",
    a: "No. Guests scan the table QR code with any Android or iPhone camera and your digital menu opens directly in their mobile browser in under 3 seconds.",
  },
  {
    q: "Does Tablory charge commission on UPI payments or table orders?",
    a: "Zero commission. Payments go directly to your own verified merchant UPI ID or are collected in cash at your counter. You only pay a flat monthly software plan.",
  },
  {
    q: "If I change prices or mark a dish Sold Out, do I need to reprint QR codes?",
    a: "Never. Every table QR code is permanent. Any price edit, new dish, or out-of-stock toggle from your dashboard updates across all tables immediately.",
  },
  {
    q: "Do I need special POS hardware or printers to run the Kitchen Display?",
    a: "No extra hardware is required. Open the Live Orders screen on any existing phone, tablet, or counter laptop to receive audible chime alerts for every incoming table order.",
  },
];

const HOME_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Tablory",
    url: APP_URL,
    logo: `${APP_URL}/assets/favicon.png`,
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Tablory",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: APP_URL,
    description:
      "Mobile-first QR digital menus, table-level ordering, direct 0%-commission UPI settlement, and live kitchen display system for restaurants, cafes, and dhabas.",
    offers: [
      {
        "@type": "Offer",
        name: "14-Day Free Trial",
        price: "0",
        priceCurrency: "INR",
      },
      {
        "@type": "Offer",
        name: "Starter Plan",
        price: "499",
        priceCurrency: "INR",
      },
      {
        "@type": "Offer",
        name: "Growth Plan",
        price: "999",
        priceCurrency: "INR",
      },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F5] text-stone-900 selection:bg-[#E15A2B] selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }}
      />

      {/* Top Announcement */}
      <div className="bg-stone-950 px-3 py-2 text-center text-[11px] sm:text-xs font-medium text-stone-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
            <span>Go live with QR menus &amp; table ordering in 5 minutes — 14-Day Free Trial</span>
          </span>
          <Link
            href="/register"
            className="font-bold text-amber-400 underline underline-offset-2 hover:text-amber-300 whitespace-nowrap"
          >
            Start Free &rarr;
          </Link>
        </div>
      </div>

      {/* Main Navigation */}
      <SiteHeader />

      {/* Hero Section */}
      <section className="relative pt-8 pb-12 sm:pt-14 sm:pb-16 lg:pt-18 lg:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:gap-12 lg:grid-cols-12 lg:items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
              <h1 className="text-[2rem] leading-[1.1] font-black tracking-[-0.035em] text-stone-950 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06] text-balance">
                Every Table Has a Story.{" "}
                <span className="font-serif italic font-semibold text-[#E15A2B]">
                  Serve It Faster.
                </span>
              </h1>

              <p className="text-sm sm:text-base lg:text-lg leading-relaxed text-stone-600 max-w-xl mx-auto lg:mx-0">
                Turn every table QR scan into instant kitchen orders. Guests browse dish photos,
                order right from their seat, and pay via UPI or Cash—with zero app downloads and
                zero menu reprints.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                <Button
                  size="lg"
                  asChild
                  className="group w-full sm:w-auto bg-[#E15A2B] hover:bg-[#C94A1E] text-white font-bold h-12 px-6 rounded-xl transition-all active:scale-[0.98]"
                >
                  <Link href="/register" className="flex items-center justify-center gap-2">
                    <span>Create Your Digital Menu Free</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="w-full sm:w-auto font-semibold h-12 px-5 rounded-xl border-stone-300 bg-white hover:bg-stone-50 transition-all active:scale-[0.98]"
                >
                  <Link
                    href="/menu/spice-garden-demo"
                    target="_blank"
                    className="flex items-center justify-center gap-2"
                  >
                    <Smartphone className="h-4 w-4 text-[#E15A2B]" />
                    Preview Live Guest Menu
                  </Link>
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-y-2 gap-x-5 text-xs text-stone-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  14-Day Free Trial
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  No App Required
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  0% Commission Direct UPI
                </span>
              </div>
            </div>

            {/* Right Column: Interactive Table Simulator (Isolated Client Leaf) */}
            <div className="lg:col-span-6 relative" id="demo">
              <HeroTableSimulator />
            </div>
          </div>
        </div>
      </section>

      {/* Pilot Proof Strip — Single Divided Bar (Zero Card Clutter) */}
      <section className="border-y border-stone-200/85 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <p className="text-center text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-400 mb-5">
            Tested &amp; Trusted by restaurants, dhabas &amp; bistros across Western UP &amp; Delhi-NCR
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-stone-200/80 border border-stone-200/80 rounded-2xl overflow-hidden bg-[#FAF8F5]/60 text-center">
            {[
              { stat: "100%", label: "App-Free Browser Menu" },
              { stat: "₹0", label: "Hardware Investment" },
              { stat: "< 3s", label: "Fast Mobile Loading" },
              { stat: "14 Days", label: "Full Free Pilot Access" },
            ].map((item) => (
              <div key={item.label} className="px-4 py-4 sm:py-5">
                <span className="text-xl sm:text-2xl font-black text-stone-950 tabular-nums">
                  {item.stat}
                </span>
                <p className="text-xs text-stone-500 font-medium mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works — Dining Floor Timeline */}
      <section id="how-it-works" className="py-12 sm:py-16 border-b border-stone-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center space-y-2.5">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-stone-950 text-balance">
              Every Table Full. Zero Floor Chaos.
            </h2>
            <p className="text-sm sm:text-base text-stone-600">
              See how one QR scan turns a crowded Friday dinner rush into calm, faster service —
              from the moment guests sit down to the second they pay.
            </p>
          </div>

          <div className="mt-8 sm:mt-10 grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                time: "7:32 PM · Table 4 Arrives",
                icon: QrCode,
                title: "They Scan Instead of Waiting",
                desc: "No waving for a waiter or sharing torn paper menus. Guests scan your Table 4 tent and browse dish photos on their phone in 2 seconds.",
                outcome: "Zero wait time to start ordering",
              },
              {
                time: "7:34 PM · Kitchen Chimes",
                icon: Utensils,
                title: "Order Hits the Chef Directly",
                desc: "They tap Paneer Tikka & Dal Makhani. Your kitchen screen chimes instantly with Table 4's exact order — zero misheard items or lost KOT slips.",
                outcome: "Faster prep, fewer mistakes",
              },
              {
                time: "8:05 PM · Bill Settled",
                icon: ShieldCheck,
                title: "10-Second UPI & Happy Repeat Guests",
                desc: "No waiting 15 minutes for the bill folder. Guests pay via your direct UPI (0% fee), get a clean WhatsApp bill, and free up the table faster.",
                outcome: "100% revenue stays with you",
              },
            ].map((item, idx) => (
              <Reveal key={item.title} delay={idx * 70}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E15A2B] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {item.time}
                    </span>
                    <div className="mt-3.5 flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-950 text-white">
                        <item.icon className="h-4.5 w-4.5" />
                      </div>
                      <h3 className="text-base font-bold text-stone-900 leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-stone-600">{item.desc}</p>
                  </div>
                  <div className="mt-5 flex items-center gap-1.5 border-t border-stone-100 pt-3 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{item.outcome}</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Matrix — Divided Hairline Grid (Zero Repetitive Floating Cards) */}
      <section id="features" className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-2.5">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-stone-950 text-balance">
              Engineered Specifically for Restaurant Floors
            </h2>
            <p className="text-sm sm:text-base text-stone-600">
              Built for fast floor operations — crisp on desktop counters, effortless on phone
              screens.
            </p>
          </div>

          <Reveal className="mt-8 sm:mt-10">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-stone-200/90 bg-white overflow-hidden divide-y sm:divide-y-0 sm:gap-px sm:bg-stone-200/80">
              {[
                {
                  icon: QrCode,
                  title: "Permanent Table QR Codes",
                  desc: "Generate unique, tamper-proof QR codes for each table. Download high-res PNGs or printable A5 table tent PDFs in your brand color.",
                },
                {
                  icon: Zap,
                  title: "Instant Stock & Price Edits",
                  desc: "Ran out of Kadhai Paneer or updating festival prices? Toggle Sold Out or update prices in 2 seconds from your phone.",
                },
                {
                  icon: ShoppingBag,
                  title: "Live Kitchen Display (KDS)",
                  desc: "Incoming table orders trigger real-time audible chimes and visual alerts. Move orders from Cooking to Served in 1 tap.",
                },
                {
                  icon: IndianRupee,
                  title: "Direct UPI & Counter Settlement",
                  desc: "Guests pay directly via your verified merchant UPI (0% fee) or choose Pay at Counter when dining completes.",
                },
                {
                  icon: Utensils,
                  title: "3 Editorial Menu Layouts",
                  desc: "Modern Card, Classic Bistro (warm serif headings), or Minimal List. Match your dining room identity cleanly.",
                },
                {
                  icon: BarChart3,
                  title: "Real Scan & Dish Sales Analytics",
                  desc: "Track real table scans, daily top-selling dishes, and revenue breakdowns with zero inflated metrics.",
                },
              ].map((f) => (
                <div key={f.title} className="bg-white p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200/90 bg-[#FAF8F5] text-stone-900">
                    <f.icon className="h-5 w-5 text-[#E15A2B]" />
                  </div>
                  <h3 className="text-base font-bold text-stone-900">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-stone-600">{f.desc}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="bg-white border-y border-stone-200/80 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-10">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-stone-950 text-balance">
              Transparent Plans with Zero Commission
            </h2>
            <p className="text-sm sm:text-base text-stone-600">
              Start with our 14-day free trial. Upgrade only when you see your dining tables buzzing
              with QR orders.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
            {/* Free Trial */}
            <div className="h-full rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-xl font-bold text-stone-900">14-Day Free Trial</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-stone-950 tabular-nums">₹0</span>
                  <span className="text-xs text-stone-500">/ 14 days</span>
                </div>
                <p className="mt-2 text-xs text-stone-600">
                  Full access to test on your real dining tables.
                </p>
                <div className="mt-6 space-y-3 text-xs sm:text-sm text-stone-700">
                  {[
                    "1 restaurant location",
                    "Up to 15 table QR codes",
                    "Instant menu updates",
                    "PNG & PDF print downloads",
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                asChild
                className="w-full mt-7 h-11 rounded-xl bg-stone-950 hover:bg-stone-800 text-white font-bold"
              >
                <Link href="/register">Start Free Trial</Link>
              </Button>
            </div>

            {/* Starter Plan */}
            <div className="h-full rounded-2xl border-2 border-[#E15A2B] bg-white p-6 sm:p-7 flex flex-col justify-between relative">
              <span className="absolute -top-3 left-6 rounded-full bg-[#E15A2B] px-3 py-0.5 text-[11px] font-bold text-white uppercase tracking-wider">
                Most Popular
              </span>
              <div>
                <h3 className="text-xl font-bold text-stone-900">Starter</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-stone-950 tabular-nums">₹499</span>
                  <span className="text-xs text-stone-500">/ month</span>
                </div>
                <p className="mt-2 text-xs text-stone-600">
                  Ideal for cafes, bistros, and neighborhood dining.
                </p>
                <div className="mt-6 space-y-3 text-xs sm:text-sm text-stone-700">
                  {[
                    "1 restaurant location",
                    "Up to 20 table QR codes",
                    "Live Table Ordering & KDS",
                    "Direct Merchant UPI (0% fee)",
                    "WhatsApp Order & Digital Bill",
                    "Printable A5 table tent PDFs",
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                asChild
                className="w-full mt-7 h-11 rounded-xl bg-[#E15A2B] hover:bg-[#C94A1E] text-white font-bold"
              >
                <Link href="/register">Get Started</Link>
              </Button>
            </div>

            {/* Growth Plan */}
            <div className="md:col-span-2 lg:col-span-1 h-full rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-xl font-bold text-stone-900">Growth</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-stone-950 tabular-nums">₹999</span>
                  <span className="text-xs text-stone-500">/ month</span>
                </div>
                <p className="mt-2 text-xs text-stone-600">
                  For multi-floor dining &amp; high-volume restaurants.
                </p>
                <div className="mt-6 space-y-3 text-xs sm:text-sm text-stone-700">
                  {[
                    "Up to 60 table QR codes",
                    "Bulk PDF print generator",
                    "All 3 editorial menu templates",
                    "Real QR scan & dish sales analytics",
                    "Priority WhatsApp support",
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                asChild
                variant="outline"
                className="w-full mt-7 h-11 rounded-xl border-stone-300 bg-white font-bold"
              >
                <Link href="/register">Choose Growth</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Clear GEO / Search FAQ Section (Matches FAQPage JSON-LD) */}
      <section id="faq" className="py-12 sm:py-16 border-b border-stone-200/70">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2 mb-8">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-stone-950">
              Common Questions from Restaurant Owners
            </h2>
            <p className="text-sm text-stone-600">
              Everything you need to know about setup, UPI settlements, and printing QR codes.
            </p>
          </div>
          <div className="divide-y divide-stone-200/80 rounded-2xl border border-stone-200/90 bg-white">
            {FAQ_ITEMS.map((item) => (
              <div key={item.q} className="p-5 sm:p-6">
                <h3 className="text-sm sm:text-base font-bold text-stone-900">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final High-Contrast CTA Banner */}
      <section className="py-12 sm:py-14 bg-[#FAF8F5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-stone-800 bg-stone-950 px-5 py-10 text-center text-white sm:px-10 sm:py-14">
            <div className="mx-auto max-w-2xl space-y-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-balance">
                Ready to Serve Every Table Faster?
              </h2>
              <p className="text-sm sm:text-base text-stone-400">
                Create your restaurant&rsquo;s QR digital menu, print table tents, and start taking
                live kitchen orders in under 5 minutes.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                <Button
                  size="lg"
                  asChild
                  className="w-full sm:w-auto bg-[#E15A2B] hover:bg-[#C94A1E] text-white font-bold h-12 px-7 rounded-xl transition-colors"
                >
                  <Link href="/register" className="flex items-center justify-center gap-2">
                    Start Your 14-Day Free Trial
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="w-full sm:w-auto border-stone-700 bg-stone-900 text-white hover:bg-stone-800 hover:text-white h-12 px-6 rounded-xl font-semibold"
                >
                  <Link href="/menu/spice-garden-demo" target="_blank">
                    Explore Live Guest Menu
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
