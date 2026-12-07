import QRCode from "qrcode";
import {
  HomeHero,
  ImportSection,
  ProductStory,
  TemplateSection,
  UseCaseSection,
  WorkflowSection,
} from "@/components/landing/home-editorial";
import { FaqSection, FinalCta, PricingSection } from "@/components/landing/home-commercial";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LandingMotionRoot } from "@/components/motion/landing-motion";
import { BILLING_CONFIG, PUBLIC_PRICING } from "@/lib/billing-config";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
const DEMO_URL = `${APP_URL}/menu/spice-garden-demo`;

const FAQ_ITEMS = [
  {
    q: "Is there a free trial?",
    a: `Yes. Every new restaurant starts with a ${BILLING_CONFIG.trialDays}-day free trial. You can import your menu, create table QR codes, and take orders before choosing a plan. No credit card is required to start.`,
  },
  {
    q: "Do guests need to download an app?",
    a: "No. Guests scan the QR code with their phone camera and browse or order directly in their mobile browser.",
  },
  {
    q: "Does Tablory charge commission on orders?",
    a: "No. Tablory takes 0% of the order value as commission. You pay for the software separately: Standard is a flat monthly subscription, and Pay Per Use is usage-based billing per active table and completed order, with a monthly minimum before tax.",
  },
  {
    q: "How does AI-powered menu import work?",
    a: "Upload a photo, scan, or PDF of your existing menu. Tablory's AI-powered import extracts dishes, categories, portions, and prices into editable rows. Review, correct, and publish when ready. It reads English and supported Indian languages.",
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
    q: "What devices does Tablory work on?",
    a: "Tablory runs in a web browser. Guests scan the table QR code with their phone camera; your team can use the dashboard on a phone, tablet, or computer. No native app download is required.",
  },
  {
    q: "Do I need a thermal printer, and which ones are supported?",
    a: "No printer is required to start. Tablory prints kitchen tickets and customer bills on 58mm and 80mm thermal printers through the browser print dialog. Install the printer's normal operating-system or browser driver before printing.",
  },
  {
    q: "How does Pay Per Use billing work?",
    a: `Pay Per Use is usage-based software billing, not a commission on order value. It bills ₹${BILLING_CONFIG.payPerUse.tableRate} per active table per month and ₹${BILLING_CONFIG.payPerUse.orderRate} per completed digital order, with a ₹${BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum before tax. Menus, QR codes, and items are free.`,
  },
  {
    q: "What happens when I update prices or mark an item sold out?",
    a: "Changes go live immediately on your digital menu — your printed table QR codes keep working without reprinting.",
  },
  {
    q: "Can we use our own custom domain and remove Tablory branding?",
    a: "Yes. White-label guest menus, custom QR standee templates, and custom domains (such as menu.yourrestaurant.com) are available on request for hotels, fine-dining venues, and multi-outlet brands.",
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
      "Tablory is QR menu and table-ordering software for Indian restaurants. It combines digital menus in 22+ Indian languages, live kitchen tickets, running table bills, and direct merchant UPI payments with 0% order commission.",
    offers: [
      { "@type": "Offer", name: "14-Day Free Trial", price: "0", priceCurrency: "INR" },
      {
        "@type": "Offer",
        name: PUBLIC_PRICING.payPerUse.name,
        price: String(BILLING_CONFIG.payPerUse.minimumMonthly),
        priceCurrency: "INR",
        description: `₹${BILLING_CONFIG.payPerUse.tableRate} per active table per month plus ₹${BILLING_CONFIG.payPerUse.orderRate} per completed order; ₹${BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum before tax.`,
      },
      {
        "@type": "Offer",
        name: PUBLIC_PRICING.standard.name,
        price: String(BILLING_CONFIG.standard.monthlyPrice),
        priceCurrency: "INR",
        description: `₹${BILLING_CONFIG.standard.monthlyPrice} per month with ${BILLING_CONFIG.standard.includedTables} active tables and ${BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders included.`,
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
        <LandingMotionRoot>
          <HomeHero qrDataUrl={qrDataUrl} demoUrl={DEMO_URL} />
          <ProductStory />
          <WorkflowSection qrDataUrl={qrDataUrl} demoUrl={DEMO_URL} />
          <TemplateSection demoUrl={DEMO_URL} />
          <ImportSection />
          <UseCaseSection />
          <PricingSection />
          <FaqSection items={FAQ_ITEMS} />
          <FinalCta demoUrl={DEMO_URL} />
        </LandingMotionRoot>
      </main>

      <SiteFooter />
    </div>
  );
}
