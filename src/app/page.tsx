import Link from "next/link";
import QRCode from "qrcode";
import { PricingViewTracker } from "@/components/analytics/pricing-view-tracker";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import {
  ArrowRight,
  Check,
  ChevronDown,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { HeroTableSimulator } from "@/components/landing/hero-table-simulator";
import { DinnerStoryWalkthrough } from "@/components/landing/dinner-story-walkthrough";
import { ProductShowcase } from "@/components/landing/product-showcase";
import { MenuTemplatePreviews } from "@/components/landing/menu-template-previews";
import { MultilingualMenuSimulator } from "@/components/landing/multilingual-menu-simulator";
import { PaperToDigitalDemo } from "@/components/landing/paper-to-digital-demo";
import { TableTentPreview } from "@/components/landing/table-tent-preview";
import { PricingCalculator } from "@/components/landing/pricing-calculator";
import { BILLING_CONFIG, PUBLIC_PRICING } from "@/lib/billing-config";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
const DEMO_URL = `${APP_URL}/menu/spice-garden-demo`;

const FAQ_ITEMS = [
  {
    q: "Do guests need to download an app?",
    a: "No. Guests open the menu in their phone browser after scanning the table QR code. They need a camera and an internet connection, but no app installation.",
  },
  {
    q: "How do I create QR codes for each table?",
    a: "Add tables in your dashboard and generate a QR code for each one. You can download PNG files or printable A5 PDF sheets and place them on your tables.",
  },
  {
    q: "What happens when I update menu prices?",
    a: "The guest menu reads from your current dashboard data, so you can update prices without replacing the printed QR code.",
  },
  {
    q: "Can I mark dishes as sold out?",
    a: "Yes. Mark an item unavailable in the dashboard and it appears as sold out on the guest menu. Mark it available again when you're serving it.",
  },
  {
    q: "Do I need special hardware?",
    a: "No special hardware is required. Use an existing phone, tablet, or computer to manage menus and orders.",
  },
  {
    q: "How do UPI payments work?",
    a: "Guests pay through your merchant UPI ID. Tablory records the payment intent and shows it in Live Orders for staff verification; it does not confirm settlement. Counter or cash payments are also available where enabled.",
  },
  {
    q: "Does Tablory charge commission?",
    a: "No. Tablory takes no commission on orders. Standard is a flat monthly subscription, while Pay Per Use bills per active table and completed digital order with a small monthly minimum. Your payment provider's own charges, if any, are separate.",
  },
  {
    q: "How does Pay Per Use billing work?",
    a: `Pay Per Use charges ₹${BILLING_CONFIG.payPerUse.tableRate} per active table per month and ₹${BILLING_CONFIG.payPerUse.orderRate} per completed digital order. Menus, QR codes, and menu items are free. The monthly minimum is ₹${BILLING_CONFIG.payPerUse.minimumMonthly} before tax.`,
  },
  {
    q: "What happens after the free trial?",
    a: "The trial lasts 14 days. After that, choose either the Standard subscription or Pay Per Use billing in your dashboard. Trial terms are on the Terms page.",
  },
  {
    q: "Can I switch billing models?",
    a: "Yes. You can move between Standard and Pay Per Use from the dashboard billing page. A live paid subscription must finish its current period before switching to usage billing, so you are never billed twice.",
  },
  {
    q: "Can I cancel my subscription?",
    a: "Subscriptions renew automatically unless cancelled before the next renewal date. Timing and refund eligibility are explained in the Refund Policy.",
  },
  {
    q: "What happens if the internet is unavailable?",
    a: "Guest menus, ordering, and the dashboard need an internet connection. Tablory does not currently provide an offline ordering mode.",
  },
  {
    q: "Can I get help setting up my restaurant?",
    a: "Yes. Use the contact page to email the Tablory team about menu setup, QR codes, or onboarding. Support hours and contact details are on the contact page.",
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
      "Digital QR menus, table ordering, kitchen order management, menu customization, direct merchant UPI payments, and restaurant analytics.",
    offers: [
      { "@type": "Offer", name: "14-Day Free Trial", price: "0", priceCurrency: "INR" },
      {
        "@type": "Offer",
        name: PUBLIC_PRICING.payPerUse.name,
        price: "0",
        priceCurrency: "INR",
        description: `₹${BILLING_CONFIG.payPerUse.tableRate} per active table per month plus ₹${BILLING_CONFIG.payPerUse.orderRate} per completed order; ₹${BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum before tax.`,
      },
      {
        "@type": "Offer",
        name: PUBLIC_PRICING.standard.name,
        price: String(BILLING_CONFIG.standard.monthlyPrice),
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
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  },
];

const FACTS = [
  { title: "No app to install", text: "Guests scan and order in a mobile browser." },
  { title: "Use what you already have", text: "Phones, tablets, and computers work on existing connections." },
  { title: "Print once, update anytime", text: "Menu edits do not require new QR codes." },
  { title: "Direct merchant UPI", text: "Guests pay through your UPI ID; Tablory records it for staff verification." },
  { title: "Subscription or usage pricing", text: "Choose a flat monthly plan or pay per active table and completed order. No Tablory order commission." },
  { title: "For independent restaurants", text: "Built for cafés, dhabas, bistros, and small restaurants." },
];

const FEATURES = [
  {
    category: "Digital menus",
    title: "Change a price without reprinting a QR code",
    text: "Add dish photos and descriptions, update prices, and mark unavailable items as sold out from the dashboard.",
  },
  {
    category: "Table ordering",
    title: "Orders arrive with the right table attached",
    text: "Guests order from their own phones, so staff get a clear table reference instead of a verbal relay.",
  },
  {
    category: "Kitchen management",
    title: "See active tables in one order list",
    text: "Move incoming orders through preparation and serving states on the Live Orders screen.",
  },
  {
    category: "Payments",
    title: "Collect through your own UPI ID",
    text: "Offer direct merchant UPI where supported, or counter and cash settlement where enabled. Tablory takes no order commission.",
  },
  {
    category: "Restaurant analytics",
    title: "Review scan activity and popular dishes",
    text: "See recorded QR scans, popular dishes, and available order and sales insights.",
  },
  {
    category: "Menu customization",
    title: "Match the menu to your dining room",
    text: "Choose from three existing menu styles and keep the same printed QR codes when you switch.",
  },
];

const PLANS = [
  {
    name: "14-Day Free Trial",
    price: "₹0",
    cadence: "for 14 days",
    audience: "Try the full workflow on your own tables.",
    cta: "Start Free Trial",
    featured: false,
    features: [
      "1 restaurant location",
      "Up to 15 tables",
      "Up to 100 menu items",
      "Digital menu and table QR codes",
      "Menu and order management",
    ],
  },
  {
    name: PUBLIC_PRICING.payPerUse.name,
    price: PUBLIC_PRICING.payPerUse.priceLabel,
    cadence: PUBLIC_PRICING.payPerUse.priceSuffix,
    audience: "Only pay when your restaurant actually serves guests.",
    cta: PUBLIC_PRICING.payPerUse.cta,
    featured: false,
    features: [
      "Unlimited tables, menus, QR codes, and items",
      `₹${BILLING_CONFIG.payPerUse.tableRate} per active table per month`,
      `₹${BILLING_CONFIG.payPerUse.orderRate} per completed digital order`,
      `₹${BILLING_CONFIG.payPerUse.minimumMonthly} minimum monthly bill after trial`,
      "Monthly invoice with a transparent usage breakdown",
    ],
  },
  {
    name: PUBLIC_PRICING.standard.name,
    price: PUBLIC_PRICING.standard.priceLabel,
    cadence: PUBLIC_PRICING.standard.priceSuffix,
    audience: "Predictable billing for growing restaurants and busy service.",
    cta: PUBLIC_PRICING.standard.cta,
    featured: true,
    features: [
      `${BILLING_CONFIG.standard.includedTables} active tables included`,
      `${BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders included`,
      "Unlimited digital menus, QR codes, and menu items",
      "Advanced analytics",
      "Predictable monthly billing",
    ],
  },
];

function CtaPair({ final }: { final?: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <Button size="lg" variant="brand" asChild className="h-12 rounded-lg px-5 font-bold">
        <TrackedTrialLink
          href="/register"
          eventParams={{ placement: final ? "final_cta" : "hero" }}
        >
          Start your 14-day free trial
          <ArrowRight className="h-4 w-4" />
        </TrackedTrialLink>
      </Button>
      <Button
        size="lg"
        variant="outline"
        asChild
        className={
          final
            ? "h-12 rounded-lg border-stone-700 bg-transparent px-5 font-semibold text-white hover:bg-white/10 hover:text-white"
            : "h-12 rounded-lg px-5 font-semibold"
        }
      >
        <TrackedDemoLink
          href={DEMO_URL}
          target="_blank"
          rel="noopener noreferrer"
          eventParams={{ placement: final ? "final_cta" : "hero" }}
        >
          Try the ordering demo
        </TrackedDemoLink>
      </Button>
    </div>
  );
}

export default async function HomePage() {
  const qrDataUrl = await QRCode.toDataURL(DEMO_URL, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 480,
    color: { dark: "#18181B", light: "#FFFFFF" },
  });

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F5] text-stone-900 selection:bg-[#E15A2B] selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }}
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-stone-950 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to content
      </a>

      <div className="bg-stone-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-3 py-1.5 text-center text-xs sm:px-4 sm:py-2 sm:text-sm">
          <span className="sm:hidden">14-day free trial · Zero commission.</span>
          <span className="hidden sm:inline">14-day free trial. Set up your digital menu and table QR codes.</span>
          <TrackedTrialLink
            href="/register"
            eventParams={{ placement: "top_banner" }}
            className="font-bold text-amber-300 underline underline-offset-2 hover:text-amber-200"
          >
            Start free trial
          </TrackedTrialLink>
        </div>
      </div>

      <SiteHeader />

      <main id="main-content">
        <section className="scroll-mt-24 py-6 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-10">
              <div className="min-w-0 lg:col-span-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C94A1E] sm:text-xs">
                  QR menus &amp; table ordering
                </p>
                <h1 className="mt-2 max-w-xl text-[2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-stone-950 text-balance sm:text-5xl lg:text-[3.35rem]">
                  Less waiting. More ordering. Happier tables.
                </h1>
                <p className="mt-3 max-w-lg text-[15px] leading-6 text-stone-600 sm:mt-4 sm:text-lg sm:leading-7">
                  Guests scan their table QR to browse and order in their browser. You run menus,
                  kitchen orders, and direct UPI from one screen.
                </p>

                <div className="mt-4 sm:mt-6">
                  <CtaPair />
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-stone-600 sm:mt-4 sm:gap-x-3 sm:text-sm">
                  <span>14-day free trial</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span>No app downloads</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span>₹0 order commission</span>
                </div>
                <p className="mt-3 font-serif text-base italic text-[#C94A1E] sm:mt-4 sm:text-lg">
                  Every table has a story.
                </p>
              </div>

              <div id="demo" className="scroll-mt-24 min-w-0 lg:col-span-7">
                <HeroTableSimulator qrDataUrl={qrDataUrl} />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="facts-title" className="border-y border-stone-200 bg-white">
          <div className="mx-auto grid max-w-7xl gap-5 px-4 py-7 sm:gap-6 sm:px-6 sm:py-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-8 lg:py-14">
            <div>
              <h2 id="facts-title" className="max-w-md text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Built for the way restaurants already work.
              </h2>
              <p className="mt-2.5 max-w-md text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                No new device on every table, no reprint for every price change, and no commission
                taken from your orders.
              </p>
            </div>
            <ul className="grid gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200 sm:grid-cols-2">
              {FACTS.map((fact) => (
                <li key={fact.title} className="bg-white px-3.5 py-3.5 sm:px-5 sm:py-5">
                  <p className="text-sm font-bold text-stone-900 sm:text-base">{fact.title}</p>
                  <p className="mt-1 text-sm leading-5 text-stone-600 sm:mt-1.5 sm:text-base sm:leading-6">{fact.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 border-b border-stone-200 py-7 sm:py-10 lg:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C94A1E] sm:text-xs">
                  Interactive Dinner Story
                </p>
                <h2 className="mt-1 text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:mt-1.5 sm:text-4xl lg:text-[2.75rem]">
                  See how Tablory runs one live table.
                </h2>
                <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                  Follow Table 4 from the first QR scan to the kitchen ticket and UPI settlement.
                </p>
              </div>
              <TrackedDemoLink
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                eventParams={{ placement: "how_it_works" }}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-4 text-sm font-bold text-stone-900 transition-colors hover:border-[#E15A2B] hover:text-[#C94A1E] sm:min-h-11 sm:w-auto"
              >
                Open full guest demo
                <ArrowRight className="h-4 w-4" />
              </TrackedDemoLink>
            </div>

            <DinnerStoryWalkthrough qrDataUrl={qrDataUrl} demoUrl={DEMO_URL} />
          </div>
        </section>

        <section id="product" className="scroll-mt-24 py-7 sm:py-10 lg:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Menus, orders, QR codes, and reports in one flow.
              </h2>
              <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Each feature removes a small daily friction: a price change, a repeated order
                question, a missing status update, or a payment that needs checking.
              </p>
            </div>

            <div id="features" className="scroll-mt-24 mt-5 sm:mt-8">
              <div className="divide-y border-y border-stone-200">
                {FEATURES.map((feature) => (
                  <div
                    key={feature.title}
                    className="grid gap-1 py-3.5 sm:gap-2 sm:py-5 md:grid-cols-[140px_minmax(0,1fr)_minmax(0,1.15fr)] md:items-baseline md:gap-6 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#C94A1E] sm:text-xs">
                      {feature.category}
                    </p>
                    <h3 className="text-base font-bold text-stone-950 sm:text-lg">{feature.title}</h3>
                    <p className="text-sm leading-6 text-stone-600 sm:text-base sm:leading-7">{feature.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 sm:mt-10">
              <h3 className="text-xl font-semibold leading-[1.2] tracking-[-0.03em] text-stone-950 sm:text-3xl">
                See the screens your team uses.
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-stone-600 sm:mt-2 sm:text-base sm:leading-7">
                Browse the dashboard, QR codes, menu, kitchen orders, guest menu, and analytics
                views below.
              </p>
              <ProductShowcase qrDataUrl={qrDataUrl} />
            </div>

            <div className="mt-7 border-t border-stone-200 pt-6 sm:mt-10 sm:pt-8">
              <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
                <div>
                  <h3 className="text-xl font-semibold leading-[1.2] tracking-[-0.03em] text-stone-950 sm:text-3xl">
                    Three menu styles. One set of QR codes.
                  </h3>
                  <p className="mt-1.5 max-w-xl text-sm leading-6 text-stone-600 sm:mt-2 sm:text-base sm:leading-7">
                    Choose the look that suits your room. Changing the template does not mean
                    replacing the codes printed on your tables.
                  </p>
                </div>
                <TrackedDemoLink
                  href="/menu/spice-garden-demo"
                  target="_blank"
                  rel="noopener noreferrer"
                  eventParams={{ placement: "menu_previews" }}
                  className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-[#C94A1E] hover:text-[#E15A2B]"
                >
                  View demo menu
                  <ArrowRight className="h-4 w-4" />
                </TrackedDemoLink>
              </div>
              <div className="mt-4 sm:mt-6">
                <MenuTemplatePreviews />
                <p className="mt-2.5 text-xs leading-5 text-stone-600 sm:mt-3 sm:text-sm sm:leading-6">
                  Previews use sample dishes; the link opens the guest menu demo.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Phase 3: Interactive Multilingual Menu & Operating Modes Simulator */}
        <section id="multilingual" className="scroll-mt-24 border-t border-stone-200 bg-[#FAF8F5] py-7 sm:py-10 lg:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C94A1E] sm:text-xs">
                Multilingual menus &amp; flexible modes
              </p>
              <h2 className="mt-1.5 text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                One menu for every guest language — view-only or table ordering.
              </h2>
              <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Translate your existing menu into Indian regional languages, protect your manual
                edits, and switch between view-only browsing and full table ordering whenever your
                service requires.
              </p>
            </div>
            <div className="mt-6 sm:mt-8">
              <MultilingualMenuSimulator />
            </div>
          </div>
        </section>

        {/* Phase 3: Paper Menu to Digital Menu Demonstration */}
        <section className="border-t border-stone-200 bg-white py-7 sm:py-10 lg:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C94A1E] sm:text-xs">
                Paper menu to digital menu
              </p>
              <h2 className="mt-1.5 text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Start from your existing printed menu photo or PDF.
              </h2>
              <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Upload a photo or PDF of your current menu card to extract dish names, Half/Full
                prices, and categories into a review checklist before publishing.
              </p>
            </div>
            <div className="mt-6 sm:mt-8">
              <PaperToDigitalDemo />
            </div>
          </div>
        </section>

        {/* Phase 3: Restaurant-Specific Use Cases & Paper vs Tablory Comparison */}
        <section className="border-t border-stone-200 bg-[#FAF8F5] py-7 sm:py-10 lg:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div>
              <div className="max-w-2xl">
                <h2 className="text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                  Practical setups for Indian food businesses.
                </h2>
                <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                  Turn on only the order types, time windows, and menu features that fit your
                  floor.
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    title: "Family Dine-In Restaurants",
                    body: "Table QR codes with running table bills so families can add extra rotis, starters, or desserts across multiple rounds without opening separate bills.",
                  },
                  {
                    title: "Cafes & Quick-Service Counters",
                    body: "Half/Full and Regular/Large variants, add-on groups, and 58mm/80mm KOT printing straight from the live orders screen.",
                  },
                  {
                    title: "Pure Veg, Jain & Regional Eateries",
                    body: "Dedicated Veg/Jain filters, Breakfast/Lunch/Dinner schedules, and regional menus in Hindi, Gujarati, Marathi, Bengali, Tamil, and more.",
                  },
                  {
                    title: "Hotels & Waiter-Served Venues",
                    body: "Switch to View-Only digital menu mode when staff take orders at the table, or enable room/local delivery when needed.",
                  },
                ].map((uc) => (
                  <div
                    key={uc.title}
                    className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5"
                  >
                    <h3 className="text-sm font-bold text-stone-950">{uc.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-stone-600">{uc.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <div className="border-b border-stone-200 px-4 py-4 sm:px-6">
                <h3 className="text-base font-bold text-stone-950 sm:text-lg">
                  Traditional paper menus vs Tablory
                </h3>
                <p className="mt-0.5 text-xs text-stone-600 sm:text-sm">
                  A factual look at daily menu operations.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-stone-600">
                      <th className="px-4 py-3 font-semibold sm:px-6">Everyday task</th>
                      <th className="px-4 py-3 font-semibold sm:px-6">Printed paper menu</th>
                      <th className="px-4 py-3 font-semibold text-[#C94A1E] sm:px-6">Tablory</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {[
                      [
                        "Price or dish updates",
                        "Stickers, pen corrections, or reprinting cards",
                        "Edit once in dashboard; existing table QR codes stay valid",
                      ],
                      [
                        "Sold-out dishes during rush",
                        "Waiters inform guests after they ask",
                        "Toggle availability off so guests see Sold Out immediately",
                      ],
                      [
                        "Regional languages",
                        "Usually single-language to save print space",
                        "Guests switch between published Indian languages + RTL",
                      ],
                      [
                        "Breakfast / Lunch / Dinner menus",
                        "Separate physical inserts to swap manually",
                        "Time-based schedules follow your restaurant timezone",
                      ],
                      [
                        "Multi-round table orders",
                        "Handwritten slips added up manually at checkout",
                        "Individual KOTs aggregated into one running table bill",
                      ],
                    ].map(([task, paper, tablory]) => (
                      <tr key={task}>
                        <td className="px-4 py-3 font-semibold text-stone-950 sm:px-6">{task}</td>
                        <td className="px-4 py-3 text-stone-600 sm:px-6">{paper}</td>
                        <td className="px-4 py-3 font-medium text-stone-900 sm:px-6">{tablory}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-stone-200 bg-white py-7 sm:py-10 lg:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Print once. Update the menu whenever you need.
              </h2>
              <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Generate a QR code for each table, download printable files, and place them where
                guests can see them. When a price or dish changes, the printed card keeps working.
              </p>
            </div>
            <div className="mt-5 sm:mt-8">
              <TableTentPreview demoUrl={DEMO_URL} qrDataUrl={qrDataUrl} />
            </div>
          </div>
        </section>

        <section id="help" className="scroll-mt-24 py-7 sm:py-10 lg:py-14">
          <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:gap-6 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12 lg:px-8">
            <div>
              <h2 className="text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Need help getting your restaurant online?
              </h2>
              <p className="mt-2.5 max-w-xl text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Get help with your digital menu, table QR codes, and the first steps with Tablory,
                whether setup is new for your team or you are switching tools.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-center sm:gap-3">
                <Button asChild className="h-11 rounded-lg px-5 font-bold">
                  <Link href="/contact">Request setup help</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 rounded-lg px-5 font-semibold">
                  <Link href="#faq">Read setup FAQ</Link>
                </Button>
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-600 sm:text-sm">Contact details</p>
              <p className="mt-3 text-base font-bold text-stone-900 sm:mt-4">Email support</p>
              <a
                href="mailto:tanujp09@gmail.com"
                className="mt-1 inline-block break-all text-base font-semibold text-[#C94A1E] underline underline-offset-2"
              >
                tanujp09@gmail.com
              </a>
              <p className="mt-4 border-t border-stone-100 pt-3.5 text-sm leading-6 text-stone-600 sm:mt-5 sm:pt-4">
                Support hours: Monday–Saturday, 10:00 AM–7:00 PM IST. Typical response within 24
                hours. Details are on the contact page.
              </p>
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-24 border-y border-stone-200 bg-white py-7 sm:py-10 lg:py-14">
          <PricingViewTracker />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-left sm:text-center">
              <h2 className="text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Simple pricing with no Tablory order commission.
              </h2>
              <p className="mt-2.5 text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Start free for 14 days, then choose a predictable monthly subscription or pay only
                for the active tables and completed orders you actually use.
              </p>
            </div>

            <div className="mx-auto mt-5 grid max-w-5xl gap-4 sm:mt-8 sm:gap-5 md:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={
                    plan.featured
                      ? "flex h-full flex-col rounded-lg border-2 border-[#E15A2B] bg-white p-4 sm:p-6"
                      : "flex h-full flex-col rounded-lg border border-stone-200 bg-[#FAF8F5] p-4 sm:p-6"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-stone-950">{plan.name}</h3>
                    {plan.featured && (
                      <span className="text-[11px] font-bold uppercase leading-tight tracking-wide text-[#C94A1E] sm:text-xs">
                        Most popular
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-2 sm:mt-4">
                    <span className="text-3xl font-extrabold text-stone-950 tabular-nums sm:text-4xl">
                      {plan.price}
                    </span>
                    <span className="text-sm text-stone-500">{plan.cadence}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-stone-600 sm:mt-2 sm:min-h-10">{plan.audience}</p>
                  <ul className="mt-4 flex-1 space-y-2.5 border-t border-stone-200 pt-4 sm:mt-6 sm:space-y-3 sm:pt-5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm leading-5 text-stone-700 sm:leading-6">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 sm:mt-1" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    variant={plan.featured ? "brand" : "outline"}
                    className="mt-5 h-11 w-full rounded-lg font-bold sm:mt-7"
                  >
                    <TrackedTrialLink
                      href="/register"
                      eventParams={{ placement: "pricing_card", plan_name: plan.name }}
                    >
                      {plan.cta}
                    </TrackedTrialLink>
                  </Button>
                </div>
              ))}
            </div>

            <div className="mt-5 sm:mt-8">
              <PricingCalculator />
            </div>

            <p className="mx-auto mt-5 max-w-2xl text-left text-xs leading-5 text-stone-600 sm:mt-6 sm:text-center sm:text-sm sm:leading-6">
              Plans cover one restaurant location. Pay Per Use bills monthly with a
              ₹{BILLING_CONFIG.payPerUse.minimumMonthly} minimum before tax. Subscriptions renew
              automatically unless cancelled before renewal. Annual options and refund terms are
              shown in checkout and the Refund Policy.
            </p>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 py-7 sm:py-10 lg:py-14">
          <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:gap-6 sm:px-6 lg:grid-cols-[0.75fr_1.25fr] lg:items-start lg:gap-12 lg:px-8">
            <div className="lg:sticky lg:top-24">
              <h2 className="max-w-sm text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-[2.75rem]">
                Common Tablory questions
              </h2>
              <p className="mt-2.5 max-w-sm text-[15px] leading-6 text-stone-600 sm:mt-3 sm:text-lg sm:leading-7">
                Answers about setup, menus, orders, payments, subscriptions, and support.
              </p>
              <Link
                href="/contact"
                className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#C94A1E] hover:text-[#E15A2B] sm:mt-4"
              >
                Still have a question? Contact support
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
              {FAQ_ITEMS.map((item, index) => (
                <details key={item.q} className="group px-4 sm:px-5" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-left text-[15px] font-bold leading-5 text-stone-900 transition-colors hover:text-[#C94A1E] sm:gap-4 sm:py-3.5 sm:text-base sm:leading-6 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0">{item.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 group-open:rotate-180 group-open:text-[#C94A1E]" />
                  </summary>
                  <p className="pb-3.5 text-sm leading-6 text-stone-600 sm:pb-4 sm:text-base sm:leading-7">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-stone-950 py-8 text-white sm:py-10 lg:py-14">
          <div className="mx-auto max-w-4xl px-4 text-left sm:px-6 sm:text-center lg:px-8">
            <h2 className="text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.03em] text-balance sm:text-4xl lg:text-[2.75rem]">
              Your restaurant. Your menu. More control.
            </h2>
            <p className="mt-2.5 max-w-2xl text-[15px] leading-6 text-stone-300 sm:mx-auto sm:mt-3 sm:text-lg sm:leading-7">
              Give your guests an easier way to browse and order while keeping your restaurant
              operations in your hands.
            </p>
            <div className="mt-5 flex sm:mt-6 sm:justify-center">
              <CtaPair final />
            </div>
            <p className="mt-4 font-serif text-base italic text-stone-400 sm:mt-5 sm:text-lg">Every table has a story.</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
