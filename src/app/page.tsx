import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  IndianRupee,
  QrCode,
  Smartphone,
  Utensils,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { HeroTableSimulator } from "@/components/landing/hero-table-simulator";
import { ProductShowcase } from "@/components/landing/product-showcase";
import { MenuTemplatePreviews } from "@/components/landing/menu-template-previews";
import { TableTentPreview } from "@/components/landing/table-tent-preview";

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
    a: "No. Tablory charges your flat monthly plan price and takes no commission on orders. Your payment provider's own charges, if any, are separate.",
  },
  {
    q: "What happens after the free trial?",
    a: "The trial lasts 14 days. To keep using menus and ordering after that, choose a paid plan in dashboard settings. Trial terms are on the Terms page.",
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
      { "@type": "Offer", name: "Starter", price: "499", priceCurrency: "INR" },
      { "@type": "Offer", name: "Growth", price: "999", priceCurrency: "INR" },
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
  { title: "Flat monthly plans", text: "Clear plan limits and no Tablory order commission." },
  { title: "For independent restaurants", text: "Built for cafés, dhabas, bistros, and small restaurants." },
];

const WORKFLOW = [
  {
    number: "01",
    title: "Scan",
    icon: QrCode,
    text: "Guests scan the QR code placed on their table.",
    visual: "Table 4 QR on a printed tent card",
  },
  {
    number: "02",
    title: "Browse & order",
    icon: Smartphone,
    text: "They browse the current menu and select dishes from their phone.",
    visual: "Guest menu · dishes and quantities",
  },
  {
    number: "03",
    title: "Prepare & serve",
    icon: Utensils,
    text: "Staff receive the order on Live Orders and update its status.",
    visual: "Kitchen ticket · received → preparing → served",
  },
  {
    number: "04",
    title: "Settle",
    icon: IndianRupee,
    text: "Guests use your merchant UPI or a supported counter option; staff verify payment.",
    visual: "Payment intent · staff confirmation in dashboard",
  },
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
    name: "Starter",
    price: "₹499",
    cadence: "per month",
    audience: "For small cafés, dhabas, and neighbourhood restaurants.",
    cta: "Choose Starter",
    featured: true,
    features: [
      "1 restaurant location",
      "Up to 20 tables",
      "Up to 150 menu items",
      "Unlimited menu updates",
      "Table ordering and Live Orders",
      "Direct merchant UPI QR",
      "PNG and A5 print PDFs",
    ],
  },
  {
    name: "Growth",
    price: "₹999",
    cadence: "per month",
    audience: "For busier restaurants that need more tables and reporting.",
    cta: "Choose Growth",
    featured: false,
    features: [
      "1 restaurant location",
      "Up to 60 tables",
      "Up to 500 menu items",
      "Bulk QR PDF export",
      "All three menu templates",
      "QR scan and dish sales analytics",
    ],
  },
];

function CtaPair({ final }: { final?: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <Button size="lg" variant="brand" asChild className="h-12 rounded-lg px-5 font-bold">
        <Link href="/register">
          Start your 14-day free trial
          <ArrowRight className="h-4 w-4" />
        </Link>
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
        <Link href={DEMO_URL} target="_blank" rel="noopener noreferrer">
          Try the ordering demo
        </Link>
      </Button>
    </div>
  );
}

export default function HomePage() {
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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-xs sm:text-sm">
          <span>14-day free trial. Set up your digital menu and table QR codes.</span>
          <Link
            href="/register"
            className="font-bold text-amber-300 underline underline-offset-2 hover:text-amber-200"
          >
            Start free trial
          </Link>
        </div>
      </div>

      <SiteHeader />

      <main id="main-content">
        <section className="scroll-mt-24 py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
              <div className="min-w-0 lg:col-span-5">
                <h1 className="max-w-2xl text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-stone-950 text-balance">
                  Less waiting. More ordering. Better table service.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                  Let your guests scan, browse, and order directly from their table. Manage your menu
                  and kitchen orders from one place, without expensive hardware or printed menu
                  updates.
                </p>

                <div className="mt-6 sm:mt-8">
                  <CtaPair />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-stone-600">
                  <span>14-day free trial</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span>No app downloads</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span>No Tablory order commission</span>
                </div>
                <p className="mt-5 font-serif text-lg italic text-[#C94A1E]">
                  Every table has a story.
                </p>
              </div>

              <div id="demo" className="scroll-mt-24 min-w-0 lg:col-span-7">
                <HeroTableSimulator />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="facts-title" className="border-y border-stone-200 bg-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-8 lg:py-20">
            <div>
              <h2 id="facts-title" className="max-w-md text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
                Built for the way restaurants already work.
              </h2>
              <p className="mt-4 max-w-md text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                No new device on every table, no reprint for every price change, and no commission
                taken from your orders.
              </p>
            </div>
            <ul className="grid gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200 sm:grid-cols-2">
              {FACTS.map((fact) => (
                <li key={fact.title} className="bg-white px-4 py-4 sm:px-5 sm:py-5">
                  <p className="text-base font-bold text-stone-900">{fact.title}</p>
                  <p className="mt-1.5 text-sm leading-6 text-stone-600 sm:text-base sm:leading-7">{fact.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 border-b border-stone-200 py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
                One dinner service, four clear steps.
              </h2>
              <p className="mt-4 text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                Tablory connects the QR on the table to the guest menu, the kitchen order, and the
                payment record without changing how your staff serves.
              </p>
            </div>

            <div className="relative mt-8 sm:mt-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-8 hidden h-px bg-stone-300 md:block"
              />
              <ol className="relative grid gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200 md:grid-cols-4">
                {WORKFLOW.map((stage) => (
                  <li key={stage.number} className="min-w-0 bg-white px-4 py-5 lg:px-5 lg:py-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 bg-[#FAF8F5] text-xs font-extrabold text-[#C94A1E] tabular-nums">
                        {stage.number}
                      </span>
                      <stage.icon className="h-4 w-4 text-stone-500" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-stone-950">{stage.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-stone-600 sm:text-base sm:leading-7">{stage.text}</p>
                    <p className="mt-5 rounded-md bg-[#FAF8F5] px-3 py-2 text-xs font-medium leading-5 text-stone-600 sm:text-sm">
                      {stage.visual}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="product" className="scroll-mt-24 py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
                Menus, orders, QR codes, and reports in one flow.
              </h2>
              <p className="mt-4 text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                Each feature removes a small daily friction: a price change, a repeated order
                question, a missing status update, or a payment that needs checking.
              </p>
            </div>

            <div id="features" className="scroll-mt-24 mt-8 sm:mt-10">
              <div className="divide-y border-y border-stone-200">
                {FEATURES.map((feature) => (
                  <div
                    key={feature.title}
                    className="grid gap-2 py-5 sm:py-6 md:grid-cols-[140px_minmax(0,1fr)_minmax(0,1.15fr)] md:items-baseline md:gap-6 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C94A1E]">
                      {feature.category}
                    </p>
                    <h3 className="text-lg font-bold text-stone-950">{feature.title}</h3>
                    <p className="text-base leading-7 text-stone-600">{feature.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 sm:mt-14">
              <h3 className="text-2xl font-semibold leading-[1.2] tracking-[-0.03em] text-stone-950 sm:text-3xl">
                See the screens your team uses.
              </h3>
              <p className="mt-2 max-w-2xl text-base leading-7 text-stone-600">
                Browse the dashboard, QR codes, menu, kitchen orders, guest menu, and analytics
                views below.
              </p>
              <ProductShowcase />
            </div>

            <div className="mt-10 border-t border-stone-200 pt-8 sm:mt-14 sm:pt-10">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h3 className="text-2xl font-semibold leading-[1.2] tracking-[-0.03em] text-stone-950 sm:text-3xl">
                    Three menu styles. One set of QR codes.
                  </h3>
                  <p className="mt-2 max-w-xl text-base leading-7 text-stone-600">
                    Choose the look that suits your room. Changing the template does not mean
                    replacing the codes printed on your tables.
                  </p>
                </div>
                <Link
                  href="/menu/spice-garden-demo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[#C94A1E] hover:text-[#E15A2B]"
                >
                  View demo menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-6">
                <MenuTemplatePreviews />
                <p className="mt-3 text-sm leading-6 text-stone-600">
                  Previews use sample dishes; the link opens the guest menu demo.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-stone-200 bg-white py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
                Print once. Update the menu whenever you need.
              </h2>
              <p className="mt-4 text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                Generate a QR code for each table, download printable files, and place them where
                guests can see them. When a price or dish changes, the printed card keeps working.
              </p>
            </div>
            <div className="mt-8 sm:mt-10">
              <TableTentPreview demoUrl={DEMO_URL} />
            </div>
          </div>
        </section>

        <section id="help" className="scroll-mt-24 py-12 sm:py-16 lg:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16 lg:px-8">
            <div>
              <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
                Need help getting your restaurant online?
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                Get help with your digital menu, table QR codes, and the first steps with Tablory,
                whether setup is new for your team or you are switching tools.
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <Button asChild className="h-11 rounded-lg px-5 font-bold">
                  <Link href="/contact">Request setup help</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 rounded-lg px-5 font-semibold">
                  <Link href="#faq">Read setup FAQ</Link>
                </Button>
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-5 sm:p-6">
              <p className="text-sm font-bold uppercase tracking-wider text-stone-600">Contact details</p>
              <p className="mt-4 text-base font-bold text-stone-900">Email support</p>
              <a
                href="mailto:tanujp09@gmail.com"
                className="mt-1 inline-block break-all text-base font-semibold text-[#C94A1E] underline underline-offset-2"
              >
                tanujp09@gmail.com
              </a>
              <p className="mt-5 border-t border-stone-100 pt-4 text-sm leading-6 text-stone-600">
                Support hours: Monday–Saturday, 10:00 AM–7:00 PM IST. Typical response within 24
                hours. Details are on the contact page.
              </p>
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-24 border-y border-stone-200 bg-white py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
                Simple monthly plans with no Tablory order commission.
              </h2>
              <p className="mt-4 text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
                Start free for 14 days, then choose the plan that fits the number of tables and menu
                items your restaurant needs.
              </p>
            </div>

            <div className="mx-auto mt-8 grid max-w-5xl gap-5 sm:mt-10 md:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={
                    plan.featured
                      ? "flex h-full flex-col rounded-lg border-2 border-[#E15A2B] bg-white p-5 sm:p-6"
                      : "flex h-full flex-col rounded-lg border border-stone-200 bg-[#FAF8F5] p-5 sm:p-6"
                  }
                >
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-lg font-bold text-stone-950">{plan.name}</h3>
                    {plan.featured && (
                      <span className="max-w-full text-xs font-bold uppercase leading-tight tracking-wide text-[#C94A1E]">
                        Recommended for small restaurants
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-stone-950 tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-sm text-stone-500">{plan.cadence}</span>
                  </div>
                  <p className="mt-2 min-h-10 text-sm leading-6 text-stone-600">{plan.audience}</p>
                  <ul className="mt-6 flex-1 space-y-3 border-t border-stone-200 pt-5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm leading-6 text-stone-700">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    variant={plan.featured ? "brand" : "outline"}
                    className="mt-7 h-11 w-full rounded-lg font-bold"
                  >
                    <Link href="/register">{plan.cta}</Link>
                  </Button>
                </div>
              ))}
            </div>

            <p className="mx-auto mt-6 max-w-2xl text-center text-sm leading-6 text-stone-600">
              Plans cover one restaurant location. Subscriptions renew automatically unless cancelled
              before renewal. Annual options and refund terms are shown in checkout and the Refund
              Policy.
            </p>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-stone-950 text-balance sm:text-4xl lg:text-5xl">
              Common Tablory questions
            </h2>
            <p className="mt-4 text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">
              Answers about setup, menus, orders, payments, subscriptions, and support.
            </p>

            <div className="mt-8 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white px-4 sm:mt-10 sm:px-5">
              {FAQ_ITEMS.map((item, index) => (
                <details key={item.q} className="group py-4 sm:py-5" open={index === 0}>
                  <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-3 text-base font-bold leading-6 text-stone-900 sm:gap-4 sm:text-lg sm:leading-7 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0">{item.q}</span>
                    <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-stone-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="max-w-3xl pt-3 text-base leading-7 text-stone-600 sm:pl-6">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-stone-950 py-12 text-white sm:py-16 lg:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-balance sm:text-4xl lg:text-5xl">
              Your restaurant. Your menu. More control.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-stone-300 sm:text-lg sm:leading-8">
              Give your guests an easier way to browse and order while keeping your restaurant
              operations in your hands.
            </p>
            <div className="mt-6 flex justify-center sm:mt-8">
              <CtaPair final />
            </div>
            <p className="mt-6 font-serif text-base italic text-stone-400 sm:mt-8 sm:text-lg">Every table has a story.</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
