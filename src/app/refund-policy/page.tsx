import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-page-shell";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Refund, free trial, cancellation, and billing review terms for Tablory restaurant SaaS plans.",
  alternates: { canonical: "/refund-policy" },
};

const SECTIONS = [
  { id: "trial", title: "Free trial" },
  { id: "cancellation", title: "Cancellation" },
  { id: "eligibility", title: "Refund eligibility" },
  { id: "not-refundable", title: "Non-refundable cases" },
  { id: "guest-orders", title: "Guest food orders" },
  { id: "request", title: "How to request" },
  { id: "processing", title: "Processing time" },
  { id: "contact", title: "Contact" },
] as const;

const standardMonthly = formatCurrency(BILLING_CONFIG.standard.monthlyPrice);
const standardYearly = formatCurrency(BILLING_CONFIG.standard.yearlyPrice);

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      eyebrow="Billing & support"
      title="Refund & Cancellation Policy"
      summary="Clear rules for the free trial, subscription cancellation, billing errors, and refund reviews for Tablory restaurant plans."
      updated="December 2026"
      sections={[...SECTIONS]}
    >
      <LegalSection id="trial" title="1. Free trial">
        <p>
          Every new Tablory restaurant account starts with a{" "}
          <strong className="font-semibold text-stone-900">
            {BILLING_CONFIG.trialDays}-day free trial
          </strong>{" "}
          and no upfront payment. You can test View-Only or Live Ordering digital menus, AI menu
          import from photos/PDFs, 22+ Indian language translations, printable table QR posters,
          live table sessions, and the Kitchen Display System before choosing a paid plan.
        </p>
        <p>
          If you do not choose a paid plan before the trial ends, your account enters a{" "}
          {BILLING_CONFIG.graceDays}-day grace period and may then be paused instead of being
          charged automatically.
        </p>
      </LegalSection>

      <LegalSection id="cancellation" title="2. Cancellation">
        <p>
          You may cancel a Standard subscription ({standardMonthly} per month or {standardYearly} per
          year, before GST) at any time before the next renewal date. After cancellation, the plan
          remains active until the end of the current paid period and will not renew again.
        </p>
        <p>
          Pay Per Use accounts can switch to Standard or stop using the service at any time. Charges
          already incurred for active tables and completed non-cancelled orders in the current
          billing month remain payable, subject to the ₹{BILLING_CONFIG.payPerUse.minimumMonthly}{" "}
          monthly minimum before GST. Cancelled orders are never billed.
        </p>
      </LegalSection>

      <LegalSection id="eligibility" title="3. Refund eligibility">
        <p>
          We review refund requests in good faith. A refund may be approved when:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            You were charged in error after a valid cancellation request was confirmed before renewal.
          </li>
          <li>
            A duplicate charge occurred for the same plan or billing period.
          </li>
          <li>
            A technical issue on our side prevented access to a paid feature and our team could not
            resolve it within a reasonable period.
          </li>
          <li>
            Applicable consumer law requires a refund.
          </li>
        </ul>
        <p>
          Requests for a new subscription charge should normally be sent within{" "}
          <strong className="font-semibold text-stone-900">7 calendar days</strong> of the charge
          date so we can investigate promptly.
        </p>
      </LegalSection>

      <LegalSection id="not-refundable" title="4. Non-refundable cases">
        <p>Refunds are generally not available for:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Change of mind after a paid billing period has started and the service was available.</li>
          <li>Unused time remaining after a voluntary cancellation.</li>
          <li>Pay Per Use charges for active tables or completed orders already incurred.</li>
          <li>Failures caused by the restaurant&rsquo;s devices, internet, browser settings, or third-party payment apps.</li>
          <li>Accounts suspended for breach of the Terms &amp; Conditions.</li>
        </ul>
        <p>
          This does not override rights that cannot be excluded under applicable law.
        </p>
      </LegalSection>

      <LegalSection id="guest-orders" title="5. Guest food orders">
        <p>
          Tablory is software for restaurants. Food and beverage payments made by dine-in guests
          directly to a restaurant, whether by cash, card, or the restaurant&rsquo;s own UPI ID, are
          handled solely by that restaurant.
        </p>
        <p>
          Guests seeking a refund for a food order should contact the restaurant directly. Tablory
          cannot reverse or refund a restaurant&rsquo;s guest payment.
        </p>
      </LegalSection>

      <LegalSection id="request" title="6. How to request a refund or cancellation">
        <p>
          Email{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Refund%20or%20cancellation%20request"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>{" "}
          with:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The restaurant name and registered account email.</li>
          <li>The payment receipt, invoice number, or transaction ID.</li>
          <li>The charge date and amount.</li>
          <li>A short description of the issue or the reason for cancellation.</li>
        </ul>
        <p>
          We may ask for additional information to verify account ownership or investigate the
          charge. Please do not send full card numbers, UPI PINs, or passwords.
        </p>
      </LegalSection>

      <LegalSection id="processing" title="7. Processing time">
        <p>
          We aim to review complete requests within 24&ndash;48 business hours. Approved refunds are
          sent back to the original payment method within 5&ndash;7 business days, depending on the
          bank, card issuer, or payment provider.
        </p>
        <p>
          Payment provider timelines can vary. If a refund is approved but not visible after the
          stated period, contact us with the transaction reference and we will help trace it.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="8. Contact">
        <p>
          For billing questions, email{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Billing%20question"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>{" "}
          or use the{" "}
          <Link href="/contact" className="font-semibold text-brand underline underline-offset-2">
            Contact page
          </Link>
          . Billing and refund requests are handled by NovaStack Studio.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
