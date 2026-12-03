import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms of Service governing the use of Tablory QR menu, table ordering, and kitchen display SaaS subscriptions.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900 antialiased">
      <SiteHeader />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-10">
          <div className="border-b border-stone-100 pb-6">
            <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-brand">
              Legal &amp; Compliance
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              Terms &amp; Conditions
            </h1>
            <p className="mt-2 text-sm text-stone-500">
              Last updated: November 2026 &middot; Operated by NovaStack Studio (Tablory)
            </p>
          </div>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-stone-600">
            <section>
              <h2 className="text-base font-semibold text-stone-900">1. Acceptance of Terms</h2>
              <p className="mt-2">
                By registering for or using Tablory (
                <span className="font-medium text-stone-800">tablory.online</span>), operated by{" "}
                <span className="font-medium text-stone-800">NovaStack Studio</span>, you agree to be
                bound by these Terms &amp; Conditions. If you are using Tablory on behalf of a
                restaurant or hospitality business, you represent that you are authorized to bind
                that business to these terms.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-stone-900">2. Service Description</h2>
              <p className="mt-2">
                Tablory provides cloud software for creating QR table menus, receiving dine-in table
                orders, and managing order preparation via a real-time Kitchen Display System (KDS).
                Tablory is a software provider only and does not prepare, sell, or deliver food or
                beverages.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-stone-900">
                3. Subscriptions, Free Trial &amp; Pricing
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="text-stone-800">14-Day Free Trial:</strong> New restaurants
                  receive a 14-day free trial to evaluate the platform before upgrading to a paid
                  subscription.
                </li>
                <li>
                  <strong className="text-stone-800">Standard:</strong> ₹499/month (or ₹4,990/year),
                  or the equivalent USD/local rate displayed at checkout. Included usage and plan
                  limits are shown in the dashboard.
                </li>
                <li>
                  <strong className="text-stone-800">Pay Per Use:</strong> ₹29 per active table per
                  month plus ₹1 per completed digital order, with a ₹99 minimum monthly bill after
                  the trial. Menus, QR codes, and menu items are free. Applicable taxes are added.
                </li>
                <li>
                  <strong className="text-stone-800">Renewals:</strong> Subscriptions renew
                  automatically at the end of each billing cycle unless cancelled prior to renewal.
                  Pay Per Use invoices are generated monthly and are due by the date shown on the
                  invoice.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-stone-900">
                4. Restaurant Responsibilities
              </h2>
              <p className="mt-2">
                Each restaurant merchant is solely responsible for the accuracy of its menu prices,
                allergen/dietary labels, uploaded dish photos, applicable GST/taxes, food safety
                compliance, and any direct UPI IDs configured for receiving dine-in payments from
                guests.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-stone-900">5. Acceptable Use</h2>
              <p className="mt-2">
                You agree not to upload unlawful content, impersonate another business, attempt to
                disrupt or reverse-engineer the platform, or bypass authentication and multi-tenant
                isolation boundaries. We reserve the right to suspend accounts violating these terms.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-stone-900">
                6. Limitation of Liability &amp; Governing Law
              </h2>
              <p className="mt-2">
                To the maximum extent permitted by law, Tablory and NovaStack Studio shall not be
                liable for indirect, incidental, or consequential damages, including lost restaurant
                revenue. These terms are governed by the laws of India, with disputes subject to
                competent courts in India.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-stone-900">7. Contact</h2>
              <p className="mt-2">
                Questions about these terms may be sent to{" "}
                <a
                  href="mailto:tanujp09@gmail.com"
                  className="font-medium text-brand underline underline-offset-2"
                >
                  tanujp09@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
