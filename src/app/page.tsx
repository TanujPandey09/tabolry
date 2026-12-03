import Link from "next/link";
import QRCode from "qrcode";
import { PricingViewTracker } from "@/components/analytics/pricing-view-tracker";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import { ArrowRight, Check, ChevronDown } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { EditorialHero } from "@/components/landing/editorial-hero";
import { ConnectedWorkflow } from "@/components/landing/connected-workflow";
import { CapabilitiesShowcase } from "@/components/landing/capabilities-showcase";
import { MenuTemplateShowcase } from "@/components/landing/menu-template-showcase";
import { PaperToDigitalDemo } from "@/components/landing/paper-to-digital-demo";
import { PricingCalculator } from "@/components/landing/pricing-calculator";
import { BILLING_CONFIG, PUBLIC_PRICING } from "@/lib/billing-config";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
const DEMO_URL = `${APP_URL}/menu/spice-garden-demo`;

const ADVANTAGES = [
  {
    title: "0% order commission",
    detail: "Collect directly via your merchant UPI or counter with zero percentage cut.",
  },
  {
    title: "22+ Indian languages",
    detail: "Serve guests in their preferred regional language, including RTL scripts.",
  },
  {
    title: "No guest app needed",
    detail: "Opens immediately in any Android or iPhone mobile browser.",
  },
  {
    title: "Any phone or tablet",
    detail: "Manage menus, live kitchen tickets, and thermal printing on existing devices.",
  },
] as const;

const USE_CASES = [
  {
    title: "Family restaurants & dhabas",
    body: "Multiple rounds of starters, rotis, and desserts join one running table bill while the kitchen receives each round cleanly.",
    image: "/assets/landing/hero-indian-table.jpg",
    alt: "Indian family dining table with curries and breads",
  },
  {
    title: "Cafés & QSRs",
    body: "Half/Full or Regular/Large portions, optional add-ons, and 58mm/80mm KOT printing straight from live orders.",
    image: "/assets/landing/usecase-cafe.jpg",
    alt: "Indian specialty café counter with masala chai and sandwiches",
  },
  {
    title: "Regional & vegetarian restaurants",
    body: "Veg and Jain filters, Breakfast/Lunch/Dinner schedules, and native menus in Hindi, Gujarati, Marathi, Bengali, Tamil, and more.",
    image: "/assets/landing/usecase-thali.jpg",
    alt: "Traditional Indian pure-vegetarian regional thali on a brass plate",
  },
  {
    title: "Hotels, hostels & PGs",
    body: "Use View-Only mode for waiter-served dining or share a dedicated Online Delivery QR for hostel and PG room orders.",
    image: "/assets/landing/usecase-hotel.jpg",
    alt: "Boutique hotel room breakfast dining tray",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Do guests need to download an app?",
    a: "No. Guests scan the QR code with their phone camera and browse or order directly in their mobile browser.",
  },
  {
    q: "Does Tablory charge commission on orders?",
    a: "No. Tablory takes 0% commission on orders. Standard is a flat monthly subscription, and Pay Per Use charges per active table and completed order with a small monthly minimum.",
  },
  {
    q: "Can I upload my existing printed menu?",
    a: "Yes. Upload a clear photo or PDF of your current menu in English or supported Indian regional languages, review every dish and price, and publish when ready.",
  },
  {
    q: "Can I use Tablory as a view-only digital menu?",
    a: "Yes. Switch your restaurant to View-Only mode in Profile settings to hide cart and checkout across all three templates while keeping instant price and language updates.",
  },
  {
    q: "How do UPI payments work?",
    a: "Guests pay directly to your merchant UPI ID. Tablory records the payment intent in Live Orders for staff verification; cash and counter payments are also supported.",
  },
  {
    q: "How does Pay Per Use billing work?",
    a: `Pay Per Use bills ₹${BILLING_CONFIG.payPerUse.tableRate} per active table per month and ₹${BILLING_CONFIG.payPerUse.orderRate} per completed digital order, with a ₹${BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum before tax. Menus, QR codes, and items are free.`,
  },
  {
    q: "What happens when I update prices or mark an item sold out?",
    a: "Changes go live immediately on your digital menu — your printed table QR codes keep working without reprinting.",
  },
  {
    q: "Can I get help setting up my restaurant?",
    a: "Yes. Reach out on the contact page or email tanujp09@gmail.com for assisted menu setup, QR printing guidance, and onboarding.",
  },
] as const;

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
      "Restaurant QR menu, table ordering, live kitchen tickets, running table bills, and direct merchant UPI payments with 0% commission.",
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

export default async function HomePage() {
  const qrDataUrl = await QRCode.toDataURL(DEMO_URL, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 480,
    color: { dark: "#18181B", light: "#FFFFFF" },
  });

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F5] text-[#18181B] selection:bg-[#E15A2B] selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }}
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-[#18181B] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to content
      </a>

      <SiteHeader />

      <main id="main-content">
        {/* 1. Hero */}
        <EditorialHero qrDataUrl={qrDataUrl} demoUrl={DEMO_URL} />

        {/* 2. Compact Business Advantages */}
        <section aria-label="Business advantages" className="border-y border-stone-200 bg-white">
          <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {ADVANTAGES.map((item) => (
                <div key={item.title} className="border-l-2 border-[#E15A2B]/40 pl-4">
                  <p className="text-sm font-bold text-[#18181B]">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-stone-600 sm:text-sm">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Connected Restaurant Ordering Workflow */}
        <section id="workflow" className="scroll-mt-20 py-14 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] text-balance sm:text-4xl">
                  One connected flow from table scan to settled bill.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-stone-600 sm:text-base">
                  Every table runs on one live session — additional rounds join the same bill while
                  your kitchen receives each round as a clean ticket.
                </p>
              </div>
              <TrackedDemoLink
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                eventParams={{ placement: "how_it_works" }}
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-[#C94A1E] hover:text-[#E15A2B]"
              >
                Explore live guest demo
                <ArrowRight className="h-4 w-4" />
              </TrackedDemoLink>
            </div>

            <div className="mt-8">
              <ConnectedWorkflow qrDataUrl={qrDataUrl} />
            </div>
          </div>
        </section>

        {/* 4. Product Capabilities (Asymmetric Visual Showcase) */}
        <section
          id="capabilities"
          className="scroll-mt-20 border-y border-stone-200 bg-white py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] sm:text-4xl">
                Everything your floor and kitchen need.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-stone-600 sm:text-base">
                Built around real dining service — from view-only browsing to live kitchen tickets,
                running table bills, and direct UPI settlement.
              </p>
            </div>

            <div className="mt-8">
              <CapabilitiesShowcase />
            </div>
          </div>
        </section>

        {/* 5. Menu Template Showcase */}
        <section id="templates" className="scroll-mt-20 py-14 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] sm:text-4xl">
                Three guest menu templates — switch anytime.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-stone-600 sm:text-base">
                Modern, Classic, and Minimal layouts all share your live menu, Half/Full portions,
                dietary indicators, and regional languages.
              </p>
            </div>

            <div className="mt-8">
              <MenuTemplateShowcase />
            </div>
          </div>
        </section>

        {/* 6. Easy Menu Setup & Import */}
        <section className="border-y border-stone-200 bg-white py-14 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] sm:text-4xl">
                Start with the menu you already have.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-stone-600 sm:text-base">
                Upload your existing menu photo or PDF, review your dishes and publish your digital
                menu.
              </p>
            </div>

            <div className="mt-8">
              <PaperToDigitalDemo />
            </div>
          </div>
        </section>

        {/* 7. Restaurant Use Cases (Editorial Hospitality Photography) */}
        <section className="py-14 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] sm:text-4xl">
                Built for every style of Indian hospitality.
              </h2>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {USE_CASES.map((uc) => (
                <article key={uc.title} className="group flex flex-col">
                  <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uc.image}
                      alt={uc.alt}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#18181B]">{uc.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-stone-600">{uc.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Pricing */}
        <section
          id="pricing"
          className="scroll-mt-20 border-t border-stone-200 bg-white py-14 sm:py-16 lg:py-20"
        >
          <PricingViewTracker />
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] sm:text-4xl">
                Simple pricing with 0% order commission.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-stone-600 sm:text-base">
                Every restaurant starts with a{" "}
                <strong className="text-[#18181B]">14-day free trial</strong>. Choose predictable
                monthly billing or pay only for active tables and completed orders.
              </p>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#E15A2B] bg-white p-6 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold text-[#18181B]">
                      {PUBLIC_PRICING.standard.name}
                    </h3>
                    <span className="rounded-full bg-[#E15A2B]/10 px-3 py-1 text-xs font-bold text-[#C94A1E]">
                      Predictable monthly
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-[#18181B] tabular-nums">
                      {PUBLIC_PRICING.standard.priceLabel}
                    </span>
                    <span className="text-sm text-stone-500">
                      {PUBLIC_PRICING.standard.priceSuffix}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-stone-600">
                    Best for busy dine-in restaurants and cafés with steady daily orders.
                  </p>
                  <ul className="mt-6 space-y-2.5 border-t border-stone-200 pt-5 text-sm text-stone-700">
                    <li className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>{BILLING_CONFIG.standard.includedTables} active tables included</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        {BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders
                        included
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Unlimited menus, QR codes, variants, and regional languages</span>
                    </li>
                  </ul>
                </div>

                <Button
                  asChild
                  variant="brand"
                  className="mt-7 h-11 w-full rounded-xl font-bold"
                >
                  <TrackedTrialLink
                    href="/register"
                    eventParams={{ placement: "pricing_card", plan_name: "Standard" }}
                  >
                    Start 14-day free trial
                  </TrackedTrialLink>
                </Button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold text-[#18181B]">
                      {PUBLIC_PRICING.payPerUse.name}
                    </h3>
                    <span className="rounded-full bg-white border border-stone-200 px-3 py-1 text-xs font-bold text-stone-700">
                      Usage-based
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-[#18181B] tabular-nums">
                      ₹{BILLING_CONFIG.payPerUse.tableRate}
                    </span>
                    <span className="text-sm text-stone-500">
                      / active table + ₹{BILLING_CONFIG.payPerUse.orderRate} / completed order
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-stone-600">
                    ₹{BILLING_CONFIG.payPerUse.minimumMonthly}/month minimum before tax. Ideal for
                    new outlets or seasonal volume.
                  </p>
                  <ul className="mt-6 space-y-2.5 border-t border-stone-200 pt-5 text-sm text-stone-700">
                    <li className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Unlimited menus, QR codes, and menu items included free</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Only pay for tables active during the billing cycle</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Switch to Standard anytime from your billing page</span>
                    </li>
                  </ul>
                </div>

                <Button
                  asChild
                  variant="outline"
                  className="mt-7 h-11 w-full rounded-xl border-stone-300 bg-white font-bold"
                >
                  <TrackedTrialLink
                    href="/register"
                    eventParams={{ placement: "pricing_card", plan_name: "Pay Per Use" }}
                  >
                    Start 14-day free trial
                  </TrackedTrialLink>
                </Button>
              </div>
            </div>

            <details className="group mt-6 rounded-2xl border border-stone-200 bg-[#FAF8F5]">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-bold text-[#18181B]">
                <span>Estimate your monthly Pay Per Use cost</span>
                <ChevronDown className="h-4 w-4 text-stone-500 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t border-stone-200 bg-white p-5 sm:p-6">
                <PricingCalculator />
              </div>
            </details>

            <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-[#FAF8F5] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <div className="text-sm text-stone-700">
                <strong className="text-[#18181B]">Need help setting up your menu or QRs?</strong>{" "}
                Email{" "}
                <a
                  href="mailto:tanujp09@gmail.com"
                  className="font-semibold text-[#C94A1E] underline underline-offset-2"
                >
                  tanujp09@gmail.com
                </a>{" "}
                (Mon–Sat, 10 AM–7 PM IST).
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="shrink-0 rounded-lg bg-white font-semibold"
              >
                <Link href="/contact">Request assisted onboarding</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* 9. FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-stone-200 py-14 sm:py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <h2 className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#18181B] sm:text-3xl">
              Common questions
            </h2>
            <div className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group border-b border-stone-200 pb-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-sm font-bold text-[#18181B]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2 text-sm leading-6 text-stone-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Final CTA */}
        <section className="bg-[#18181B] py-14 text-white sm:py-16">
          <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-4xl">
                Your next service starts here.
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-stone-300 sm:text-base">
                Bring your menus, orders and kitchen together with Tablory.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                size="lg"
                variant="brand"
                asChild
                className="h-12 rounded-xl px-6 font-bold"
              >
                <TrackedTrialLink href="/register" eventParams={{ placement: "final_cta" }}>
                  Start 14-day free trial
                  <ArrowRight className="h-4 w-4" />
                </TrackedTrialLink>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="h-12 rounded-xl border-stone-700 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white"
              >
                <TrackedDemoLink
                  href={DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  eventParams={{ placement: "final_cta" }}
                >
                  Explore live demo
                </TrackedDemoLink>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
