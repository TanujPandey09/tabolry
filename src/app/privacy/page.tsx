import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Tablory collects, stores, and protects restaurant account, guest order, and website data.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  { id: "overview", title: "Overview" },
  { id: "data-we-collect", title: "Data we collect" },
  { id: "how-we-use-data", title: "How we use data" },
  { id: "cookies", title: "Cookies & analytics" },
  { id: "sharing", title: "Sharing & processors" },
  { id: "retention", title: "Retention & deletion" },
  { id: "security", title: "Security" },
  { id: "rights", title: "Your rights" },
  { id: "changes", title: "Policy changes" },
  { id: "contact", title: "Contact" },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      eyebrow="Legal & compliance"
      title="Privacy Policy"
      summary="This policy explains what Tablory collects, why we collect it, how it is protected, and the choices available to restaurant owners and their guests."
      updated="December 2026"
      sections={[...SECTIONS]}
    >
      <LegalSection id="overview" title="1. Overview">
        <p>
          Tablory is a QR menu, table ordering, and kitchen display product operated by NovaStack
          Studio at <strong className="font-semibold text-stone-900">www.tablory.online</strong>. For
          restaurant account data, we act as the data controller. For guest order data submitted
          through a restaurant&rsquo;s menu, the restaurant is the primary controller and Tablory
          processes that data on the restaurant&rsquo;s behalf.
        </p>
        <p>
          This policy applies to our website, restaurant dashboard, public guest menus, and related
          support channels. It does not cover a restaurant&rsquo;s own privacy practices, payment
          apps, or third-party services that a restaurant chooses to use.
        </p>
      </LegalSection>

      <LegalSection id="data-we-collect" title="2. Data we collect">
        <p>We collect only the information needed to operate the service:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-stone-900">Account data:</strong> name, business
            email, encrypted password hash, restaurant name, city, phone number, and billing
            preferences.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Menu &amp; import data:</strong>{" "}
            categories, dish names, variants, add-ons, descriptions, prices, images, uploaded
            printed menu photos/PDFs submitted for AI import, menu translations, availability, table
            numbers, and QR settings.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Guest order &amp; scan data:</strong>{" "}
            selected dishes, table number or active table session, optional guest name, phone,
            delivery address, or order note, order status, timestamps, totals, and aggregated QR
            scan analytics (device type and privacy-preserving hashed IP; raw IPs are not stored for
            scan reports).
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Billing data:</strong> plan, invoices,
            payment status, and transaction references. Card numbers and UPI PINs are handled by
            payment processors; Tablory does not store them.
          </li>
          <li>
            <strong className="font-semibold text-stone-900">Technical data:</strong> session
            cookies, security logs, browser errors, and limited device information needed to keep
            the service secure and reliable.
          </li>
        </ul>
        <p>
          Please do not add sensitive personal data about guests to free-text fields unless your
          restaurant genuinely needs it to fulfil an order.
        </p>
      </LegalSection>

      <LegalSection id="how-we-use-data" title="3. How we use data">
        <ul className="list-disc space-y-2 pl-5">
          <li>Provision and operate menus, QR codes, live orders, and the kitchen display.</li>
          <li>Authenticate restaurant owners, staff, and administrators.</li>
          <li>Send transactional email such as verification, password reset, receipts, and service notices.</li>
          <li>Process subscriptions, usage billing, invoices, and refund requests.</li>
          <li>Prevent fraud, abuse, unauthorized access, and service disruption.</li>
          <li>Provide support and investigate reported technical issues.</li>
          <li>Understand aggregate interest in public marketing pages, only with consent.</li>
        </ul>
        <p>
          We do not sell restaurant or guest data. We do not use guest order data for advertising,
          and we do not send dashboard, checkout, or guest-menu data to marketing analytics.
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="4. Cookies & analytics">
        <p>
          We use strictly necessary cookies to keep restaurant owners signed in and to protect
          authenticated sessions. These cookies are required for the service to work.
        </p>
        <p>
          On public marketing pages only, we may use Google Analytics 4 and Microsoft Clarity after
          you choose &ldquo;Accept analytics&rdquo;. These tools help us understand which pages and
          demos help restaurants evaluate Tablory. We do not run them on guest QR menus, login,
          registration, onboarding, checkout, or authenticated dashboards. Microsoft Clarity masks
          sensitive content and does not intentionally transmit personally identifiable information.
        </p>
        <p>
          You can reject analytics on the consent banner or clear cookies and site data in your
          browser settings at any time. Read the full{" "}
          <Link href="/cookies" className="font-semibold text-brand underline underline-offset-2">
            Cookie Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection id="sharing" title="5. Sharing & processors">
        <p>
          We share data only with service providers that help us run Tablory, under appropriate
          confidentiality and data-protection terms. These may include:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Cloud hosting, PostgreSQL database, and media storage providers (such as Cloudinary or Supabase).</li>
          <li>AI extraction and language translation providers, only when you use Photo/PDF menu import or automated menu translation.</li>
          <li>Email delivery providers for verification, password reset, and billing notices.</li>
          <li>Payment processors such as Razorpay or Lemon Squeezy for SaaS subscriptions and invoices.</li>
          <li>Error monitoring, security, and infrastructure providers.</li>
          <li>Professional advisers or authorities when required by applicable law.</li>
        </ul>
        <p>
          A restaurant&rsquo;s guests should contact that restaurant first for questions about an
          order placed through its menu.
        </p>
      </LegalSection>

      <LegalSection id="retention" title="6. Retention & deletion">
        <p>
          We retain account and menu data while the account is active and for a reasonable period
          afterwards to meet legal, tax, security, and dispute-resolution obligations. Guest order
          data is retained according to the restaurant&rsquo;s settings and our operational needs.
        </p>
        <p>
          You may request export or deletion of your restaurant account data by emailing{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Privacy%20data%20request"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>
          . We may need to verify account ownership before completing a request. Some records may
          be retained where law requires it.
        </p>
      </LegalSection>

      <LegalSection id="security" title="7. Security">
        <p>
          We use HTTPS/TLS in transit, access controls, tenant isolation, password hashing, and
          managed infrastructure security. No internet service can guarantee absolute security, so
          restaurant owners should use strong unique passwords, limit staff access, and contact us
          promptly if they suspect unauthorized access.
        </p>
      </LegalSection>

      <LegalSection id="rights" title="8. Your rights">
        <p>
          Depending on your location and applicable law, you may have the right to access, correct,
          delete, restrict, or object to certain processing, and to request a portable copy of your
          data. To exercise a right, email{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Privacy%20rights%20request"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>
          . We will respond within a reasonable period and may ask for information to verify the
          request.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="9. Policy changes">
        <p>
          We may update this policy as the product or legal requirements change. The updated date at
          the top of this page shows the latest version. Material changes will be communicated
          through the dashboard, email, or a prominent notice where appropriate.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="10. Contact">
        <p>
          Privacy questions and data requests can be sent to{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Privacy%20question"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>{" "}
          or through our{" "}
          <Link href="/contact" className="font-semibold text-brand underline underline-offset-2">
            Contact page
          </Link>
          . Tablory is operated by NovaStack Studio.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
