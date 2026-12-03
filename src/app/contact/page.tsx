import type { Metadata } from "next";
import Link from "next/link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import {
  ArrowRight,
  Building2,
  Clock,
  Globe,
  Mail,
  ShieldCheck,
} from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Talk to the Tablory team about restaurant onboarding, QR menu setup, billing, refunds, or technical support.",
  alternates: { canonical: "/contact" },
};

const SUPPORT_LANES = [
  {
    icon: Mail,
    title: "Onboarding",
    subject: "Onboarding help",
    description:
      "Menu structure, dish uploads, QR setup, table numbering, or first-day service questions.",
  },
  {
    icon: ShieldCheck,
    title: "Billing & refunds",
    subject: "Billing or refund request",
    description:
      "Plan changes, invoices, cancellation, GST details, or a charge that needs review.",
  },
  {
    icon: Clock,
    title: "Technical support",
    subject: "Technical support",
    description:
      "Sign-in issues, live orders, kitchen display, menu publishing, or browser problems.",
  },
] as const;

const INCLUDE_ITEMS = [
  "Restaurant name and public menu link, if available",
  "The email address on your Tablory account",
  "A screenshot, order number, or invoice/transaction ID",
  "What you expected to happen and what happened instead",
] as const;

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-stone-900 antialiased">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                Contact &amp; support
              </p>
              <h1 className="mt-3 max-w-xl text-4xl font-bold tracking-tight text-stone-950 sm:text-5xl">
                Talk to a person.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-stone-600">
                No ticket maze. Tell us what you are setting up or what is blocking service, and we
                will route it to the right person on the Tablory team.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="mailto:tanujp09@gmail.com?subject=Tablory%20support"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Email support
                  <ArrowRight className="h-4 w-4" />
                </a>
                <TrackedTrialLink
                  href="/register"
                  eventParams={{ placement: "contact_hero" }}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-50"
                >
                  Start 14-day trial
                </TrackedTrialLink>
              </div>

              <dl className="mt-10 grid gap-5 border-t border-stone-200 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                    <Clock className="h-3.5 w-3.5" />
                    Support hours
                  </dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">
                    Monday&ndash;Saturday
                  </dd>
                  <dd className="mt-0.5 text-sm text-stone-500">10:00 AM&ndash;7:00 PM IST</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                    <Mail className="h-3.5 w-3.5" />
                    Response time
                  </dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">
                    Usually within one business day
                  </dd>
                  <dd className="mt-0.5 text-sm text-stone-500">Billing reviews: 24&ndash;48 hours</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                    <Building2 className="h-3.5 w-3.5" />
                    Operated by
                  </dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">NovaStack Studio</dd>
                  <dd className="mt-0.5 text-sm text-stone-500">Independent product studio</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                    <Globe className="h-3.5 w-3.5" />
                    Product
                  </dt>
                  <dd className="mt-2">
                    <Link
                      href="/"
                      className="text-sm font-semibold text-brand underline underline-offset-2"
                    >
                      www.tablory.online
                    </Link>
                  </dd>
                  <dd className="mt-0.5">
                    <a
                      href="https://tanujbuilds.site/agency"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-stone-500 underline underline-offset-2 hover:text-stone-900"
                    >
                      Studio portfolio
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            <aside className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-stone-400">
                Before you write
              </p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-stone-950">
                Include the details that help us fix it faster.
              </h2>
              <ul className="mt-5 divide-y divide-stone-100">
                {INCLUDE_ITEMS.map((item) => (
                  <li key={item} className="flex gap-3 py-3 text-sm leading-6 text-stone-600">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-xl bg-stone-950 p-5 text-white">
                <p className="text-sm font-bold">Billing or refund request?</p>
                <p className="mt-1.5 text-xs leading-5 text-stone-300">
                  Email the registered restaurant address and the payment receipt or transaction
                  ID. We will confirm eligibility against the Refund Policy.
                </p>
                <a
                  href="mailto:tanujp09@gmail.com?subject=Billing%20or%20refund%20request"
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-3.5 text-xs font-bold text-stone-950 transition-colors hover:bg-stone-100"
                >
                  Email billing
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </aside>
          </div>
        </section>

        <section className="border-y border-stone-200/80 bg-white">
          <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
            <div className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-stone-100">
              {SUPPORT_LANES.map((lane) => {
                const Icon = lane.icon;
                return (
                  <div key={lane.title} className="md:px-7 md:first:pl-0 md:last:pr-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="mt-3 text-sm font-bold text-stone-950">{lane.title}</h2>
                    <p className="mt-1.5 text-sm leading-6 text-stone-600">{lane.description}</p>
                    <a
                      href={`mailto:tanujp09@gmail.com?subject=${encodeURIComponent(lane.subject)}`}
                      className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-brand underline-offset-4 hover:underline"
                    >
                      {lane.subject}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="rounded-2xl bg-stone-950 px-5 py-8 text-white sm:px-8 lg:flex lg:items-end lg:justify-between lg:gap-10 lg:px-10 lg:py-10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                Ready when you are
              </p>
              <h2 className="mt-3 max-w-xl font-serif text-3xl italic leading-tight sm:text-4xl">
                Every table has a story.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-stone-300">
                Start the 14-day trial, build your menu, and print your first table QR. No credit
                card required.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row lg:mt-0">
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/20 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Sign in
              </Link>
              <TrackedTrialLink
                href="/register"
                eventParams={{ placement: "contact_cta" }}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-stone-950 transition-colors hover:bg-stone-100"
              >
                Start free trial
              </TrackedTrialLink>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
