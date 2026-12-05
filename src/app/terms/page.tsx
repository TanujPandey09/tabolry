import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-page-shell";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms of Service for Tablory QR menus, table ordering, kitchen display, and restaurant SaaS subscriptions.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  { id: "acceptance", title: "Acceptance" },
  { id: "service", title: "The service" },
  { id: "accounts", title: "Accounts" },
  { id: "trial-billing", title: "Trial & billing" },
  { id: "restaurant", title: "Restaurant duties" },
  { id: "acceptable-use", title: "Acceptable use" },
  { id: "payments", title: "Guest payments" },
  { id: "availability", title: "Availability" },
  { id: "ip", title: "Intellectual property" },
  { id: "termination", title: "Termination" },
  { id: "liability", title: "Liability" },
  { id: "law", title: "Governing law" },
  { id: "contact", title: "Contact" },
] as const;

const standardMonthly = formatCurrency(BILLING_CONFIG.standard.monthlyPrice);
const standardYearly = formatCurrency(BILLING_CONFIG.standard.yearlyPrice);
const paygTable = formatCurrency(BILLING_CONFIG.payPerUse.tableRate);
const paygOrder = formatCurrency(BILLING_CONFIG.payPerUse.orderRate);
const paygMinimum = formatCurrency(BILLING_CONFIG.payPerUse.minimumMonthly);

export default function TermsPage() {
  return (
    <LegalPageShell
      eyebrow="Legal & compliance"
      title="Terms & Conditions"
      summary="These terms govern access to Tablory and the restaurant workspace used to publish menus, receive table orders, and manage kitchen service."
      updated="December 2026"
      sections={[...SECTIONS]}
    >
      <LegalSection id="acceptance" title="1. Acceptance">
        <p>
          By registering for or using Tablory at{" "}
          <strong className="font-semibold text-stone-900">www.tablory.online</strong>, you agree to
          these Terms &amp; Conditions and our{" "}
          <Link href="/privacy" className="font-semibold text-brand underline underline-offset-2">
            Privacy Policy
          </Link>
          . If you use Tablory for a restaurant, cafe, or other business, you confirm that you are
          authorised to accept these terms for that business.
        </p>
        <p>
          Tablory is operated by NovaStack Studio. If you do not agree to these terms, do not use the
          service.
        </p>
      </LegalSection>

      <LegalSection id="service" title="2. The service">
        <p>
          Tablory provides cloud software for restaurants, cafés, and boutique stays, including
          digital QR menus (in both View-Only and Live Ordering modes), multilingual menu display in
          22+ Indian languages, AI-assisted menu extraction from printed photos or PDFs, dine-in
          table sessions with running bills, takeaway and delivery ordering, a Kitchen Display
          System (KDS), thermal and WhatsApp receipt generation, printable table QR PNG/PDF posters,
          and operational analytics.
        </p>
        <p>
          Tablory is a software provider only. We do not prepare, sell, deliver, or take
          responsibility for food or beverages. Features may evolve as we improve the product, and
          material reductions to a paid feature set will be communicated through the dashboard or
          email.
        </p>
      </LegalSection>

      <LegalSection id="accounts" title="3. Accounts">
        <p>
          You must provide accurate account and restaurant information, keep your login credentials
          secure, and limit dashboard access to authorised staff. You are responsible for activity
          performed under your account.
        </p>
        <p>
          You must be legally able to operate the restaurant business you register and must comply
          with applicable food-safety, licensing, tax, and consumer-protection rules.
        </p>
      </LegalSection>

      <LegalSection id="trial-billing" title="4. Trial & billing">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-stone-900">Free trial:</strong> new restaurants
            receive a {BILLING_CONFIG.trialDays}-day free trial. No credit card is required to start.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Standard plan:</strong>{" "}
            {standardMonthly} per month or {standardYearly} per year, before applicable GST. The plan
            includes {BILLING_CONFIG.standard.includedTables} active tables and{" "}
            {BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders per billing
            period, subject to the limits shown in the dashboard.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Pay Per Use:</strong> {paygTable} per
            active table per month plus {paygOrder} per completed digital order, with a{" "}
            {paygMinimum} minimum monthly bill before tax. Menus, QR codes, and menu items are not
            charged separately.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Taxes:</strong> prices are shown in INR
            before GST. Applicable GST, currently {BILLING_CONFIG.payPerUse.taxPercent}%, is added at
            checkout or invoiced as required by law.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Plan switching &amp; renewals:</strong>{" "}
            you can switch between Standard and Pay Per Use from Dashboard &rarr; Billing. Standard
            subscriptions renew at the end of each billing cycle unless cancelled beforehand. Pay Per
            Use invoices are issued monthly based on active tables and completed non-cancelled orders,
            with a {BILLING_CONFIG.graceDays}-day grace period before access restrictions apply.
            Tablory charges 0% commission on guest food orders.
          </li>
        </ul>
        <p>
          Cancellation and refund eligibility are described in the{" "}
          <Link
            href="/refund-policy"
            className="font-semibold text-brand underline underline-offset-2"
          >
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection id="restaurant" title="5. Restaurant responsibilities">
        <p>
          Each restaurant is solely responsible for the accuracy of menu prices, descriptions,
          variants, add-ons, allergen and dietary labels (Veg, Non-Veg, Egg), uploaded images,
          taxes, availability, table numbering, and any direct merchant UPI ID used to receive guest
          payments.
        </p>
        <p>
          When you use AI-assisted menu import from photos/PDFs or automated language translations,
          you must review and verify all extracted dishes, prices, and translated names before
          publishing your menu to guests. You must hold the rights to every image, logo, and menu
          description you upload.
        </p>
      </LegalSection>

      <LegalSection id="acceptable-use" title="6. Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Upload unlawful, infringing, deceptive, or harmful content.</li>
          <li>Impersonate another restaurant, brand, or person.</li>
          <li>Attempt to bypass authentication, tenant isolation, rate limits, or security controls.</li>
          <li>Reverse engineer, scrape, overload, or disrupt the service.</li>
          <li>Use Tablory to send spam or to collect guest data for unrelated marketing.</li>
        </ul>
        <p>
          We may suspend or limit accounts that create security, legal, or service-integrity risks.
        </p>
      </LegalSection>

      <LegalSection id="payments" title="7. Guest payments">
        <p>
          Tablory does not hold guest funds. When a restaurant enables direct UPI or another payment
          method, the restaurant receives and manages those funds. Payment disputes, chargebacks,
          food refunds, and customer service for guest orders are the restaurant&rsquo;s
          responsibility.
        </p>
        <p>
          Subscription charges are separate from guest payments and are processed by our payment
          providers.
        </p>
      </LegalSection>

      <LegalSection id="availability" title="8. Availability & support">
        <p>
          We work to keep Tablory available and reliable, but the service may be interrupted by
          maintenance, network failures, third-party outages, or events outside our reasonable
          control. We do not guarantee uninterrupted or error-free operation.
        </p>
        <p>
          Support is available Monday&ndash;Saturday, 10:00 AM&ndash;7:00 PM IST, usually within one
          business day. Billing reviews may take 24&ndash;48 hours.
        </p>
      </LegalSection>

      <LegalSection id="ip" title="9. Intellectual property">
        <p>
          Tablory, its software, design, and branding are owned by NovaStack Studio and its
          licensors. These terms do not transfer ownership of the service to you.
        </p>
        <p>
          You retain ownership of your restaurant content. You grant us a limited licence to host,
          process, display, and transmit that content solely to provide the service.
        </p>
      </LegalSection>

      <LegalSection id="termination" title="10. Termination">
        <p>
          You may stop using Tablory at any time and may cancel a paid plan before the next renewal.
          We may suspend or terminate access for material breach, non-payment, unlawful use, or
          security risk.
        </p>
        <p>
          On termination, access to the dashboard and public menus may end. We may retain certain
          records as described in the Privacy Policy and as required by law.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="11. Disclaimers & liability">
        <p>
          To the maximum extent permitted by law, Tablory and NovaStack Studio are not liable for
          indirect, incidental, special, consequential, or punitive damages, or for lost revenue,
          lost orders, lost data, or business interruption.
        </p>
        <p>
          To the extent liability cannot be excluded, our aggregate liability for a claim relating to
          the service is limited to the amount you paid to Tablory for the service in the three
          months before the event giving rise to the claim.
        </p>
        <p>
          Nothing in these terms limits liability that cannot legally be limited.
        </p>
      </LegalSection>

      <LegalSection id="law" title="12. Governing law">
        <p>
          These terms are governed by the laws of India. Subject to applicable law, disputes will be
          handled by the competent courts in India.
        </p>
        <p>
          If any provision is found unenforceable, the remaining provisions will continue in effect.
          Our failure to enforce a provision is not a waiver.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="13. Contact">
        <p>
          Questions about these terms can be sent to{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Terms%20question"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>{" "}
          or through our{" "}
          <Link href="/contact" className="font-semibold text-brand underline underline-offset-2">
            Contact page
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
