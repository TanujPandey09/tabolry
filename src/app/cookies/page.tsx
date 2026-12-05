import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-page-shell";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How Tablory uses necessary cookies, optional analytics, and local browser storage, and how to change your choices.",
  alternates: { canonical: "/cookies" },
};

const SECTIONS = [
  { id: "what-are-cookies", title: "What cookies are" },
  { id: "necessary", title: "Necessary cookies" },
  { id: "analytics", title: "Analytics cookies" },
  { id: "not-used", title: "What we do not use" },
  { id: "choices", title: "Your choices" },
  { id: "third-parties", title: "Third parties" },
  { id: "changes", title: "Changes" },
  { id: "contact", title: "Contact" },
] as const;

export default function CookiePolicyPage() {
  return (
    <LegalPageShell
      eyebrow="Legal & compliance"
      title="Cookie Policy"
      summary="This policy explains how Tablory uses cookies and local browser storage, which cookies are required, and how you can control optional analytics."
      updated="December 2026"
      sections={[...SECTIONS]}
    >
      <LegalSection id="what-are-cookies" title="1. What cookies are">
        <p>
          Cookies are small text files stored by your browser. They help a website remember a
          session, protect a sign-in, or understand how pages are used. Local browser storage works
          in a similar way but can store larger values.
        </p>
        <p>
          Some cookies are required for Tablory to function. Others are optional and are used only
          on public marketing pages after you give consent.
        </p>
      </LegalSection>

      <LegalSection id="necessary" title="2. Necessary cookies & local storage">
        <p>
          We use strictly necessary cookies to keep restaurant owners and staff signed in, protect
          authenticated sessions, and apply security controls. These cookies are HTTP-only where
          appropriate and are required for the dashboard and account workflows to work.
        </p>
        <p>
          We also use essential local browser storage on guest QR menus and the dashboard to keep
          a guest&rsquo;s current cart, active table session reference, selected menu language, and
          kitchen chime preferences working smoothly across page reloads. Blocking essential cookies
          or storage may prevent sign-in, ordering, or dashboard access.
        </p>
      </LegalSection>

      <LegalSection id="analytics" title="3. Analytics cookies">
        <p>
          On public marketing pages only, we may use Google Analytics 4 and Microsoft Clarity after
          you choose &ldquo;Accept analytics&rdquo;. These tools help us understand which pages,
          pricing sections, and demos help restaurants evaluate Tablory.
        </p>
        <p>
          Analytics is not loaded on guest QR menus, guest ordering, checkout, login, registration,
          onboarding, or authenticated restaurant dashboards. We do not send customer, order,
          payment, or dashboard data to analytics. Microsoft Clarity masks sensitive content and does
          not intentionally transmit personally identifiable information.
        </p>
      </LegalSection>

      <LegalSection id="not-used" title="4. What we do not use">
        <p>
          We do not use advertising cookies, cross-site behavioural targeting cookies, or data broker
          audiences on Tablory. We do not sell restaurant or guest data.
        </p>
        <p>
          A restaurant may choose to use third-party payment or messaging links in its own guest
          journey. Those third-party services have their own cookie and privacy policies.
        </p>
      </LegalSection>

      <LegalSection id="choices" title="5. Your choices">
        <p>
          When you first visit a public marketing page, a consent banner lets you accept or reject
          optional analytics. We store that choice in your browser so we do not ask on every page.
        </p>
        <p>
          You can clear cookies and site data at any time in your browser settings, or use a browser
          that blocks third-party analytics cookies.
        </p>
        <p>
          Rejecting analytics does not limit access to the public website, demo menus, or restaurant
          signup.
        </p>
      </LegalSection>

      <LegalSection id="third-parties" title="6. Third parties">
        <p>
          Our analytics and infrastructure providers may set or read cookies as part of the services
          they provide to us. These may include Google (Analytics), Microsoft (Clarity), our hosting
          provider, and our authentication infrastructure.
        </p>
        <p>
          We do not control cookies set by third-party sites you visit through links from Tablory.
          Review those sites&rsquo; policies before sharing information with them.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="7. Changes">
        <p>
          We may update this policy as our analytics setup or legal requirements change. The updated
          date at the top of this page shows the latest version. Material changes will be
          communicated through the website, dashboard, or email where appropriate.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="8. Contact">
        <p>
          Cookie questions can be sent to{" "}
          <a
            href="mailto:tanujp09@gmail.com?subject=Cookie%20question"
            className="font-semibold text-brand underline underline-offset-2"
          >
            tanujp09@gmail.com
          </a>{" "}
          or through our{" "}
          <Link href="/contact" className="font-semibold text-brand underline underline-offset-2">
            Contact page
          </Link>
          . See also our{" "}
          <Link href="/privacy" className="font-semibold text-brand underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
