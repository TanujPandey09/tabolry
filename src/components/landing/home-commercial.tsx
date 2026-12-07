import Image from "next/image";
import Link from "next/link";
import { PricingCalculator } from "@/components/landing/pricing-calculator";
import { MobileFaqAccordion } from "@/components/landing/mobile-pricing-tabs";
import { PricingViewTracker } from "@/components/analytics/pricing-view-tracker";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import { ArrowRight, Check, Clock, Globe, Mail } from "@/components/ui/icons";
import {
  HoverCardLift,
  Reveal,
} from "@/components/motion/landing-motion";
import { BILLING_CONFIG, PUBLIC_PRICING } from "@/lib/billing-config";

const container = "mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8";

export function PricingSection() {
  const standardCard = (
    <HoverCardLift className="flex w-full">
      <div className="flex w-full min-w-0 flex-col rounded-[var(--radius-card)] border border-[#18181B]/20 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-semibold tracking-[-0.03em] text-[#18181B] sm:text-2xl">
            {PUBLIC_PRICING.standard.name}
          </h3>
        </div>
        <div className="mt-3.5 flex items-baseline gap-2 sm:mt-5 sm:min-h-[64px]">
          <span className="text-[length:var(--text-marketing-price)] font-semibold leading-none tracking-[-0.05em] text-[#18181B] tabular-nums">
            {PUBLIC_PRICING.standard.priceLabel}
          </span>
          <span className="text-xs font-medium text-stone-600 sm:text-sm">
            {PUBLIC_PRICING.standard.priceSuffix}
          </span>
        </div>
        <p className="mt-2.5 text-[14.5px] leading-6 text-stone-600 sm:mt-3 sm:text-[15px]">
          {PUBLIC_PRICING.standard.description}
        </p>
        <p className="mt-1 text-xs leading-5 text-stone-500 sm:mt-1.5 sm:text-sm">
          Yearly billing available at ₹{BILLING_CONFIG.standard.yearlyPrice}. Need more than{" "}
          {BILLING_CONFIG.standard.includedTables} tables or{" "}
          {BILLING_CONFIG.standard.includedCompletedOrders} orders/month? Switch to Pay Per Use.
        </p>

        <ul className="mt-4 flex-1 space-y-2 border-t border-stone-200 pt-4 text-[14px] leading-6 text-stone-700 sm:mt-6 sm:space-y-2.5 sm:pt-5 sm:text-[15px]">
          {PUBLIC_PRICING.standard.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        <TrackedTrialLink
          href="/register"
          eventParams={{ placement: "pricing_card", plan_name: "Standard" }}
          className="group mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[#18181B] px-5 text-[15px] font-bold text-white transition-all duration-200 hover:bg-[#2a2a2f] active:scale-[0.98] sm:mt-7"
        >
          Start {BILLING_CONFIG.trialDays}-day free trial
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </TrackedTrialLink>
      </div>
    </HoverCardLift>
  );

  const payPerUseCard = (
    <HoverCardLift className="flex w-full">
      <div className="flex w-full min-w-0 flex-col rounded-[var(--radius-card)] border border-[var(--border)] bg-[#FAF8F5] p-5 transition-shadow hover:shadow-md sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-semibold tracking-[-0.03em] text-[#18181B] sm:text-2xl">
            {PUBLIC_PRICING.payPerUse.name}
          </h3>
          <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
            Flexible
          </span>
        </div>
        <div className="mt-3.5 flex items-baseline gap-2 sm:mt-5 sm:min-h-[64px] sm:gap-2.5">
          <span className="text-[length:var(--text-marketing-price)] font-semibold leading-none tracking-[-0.05em] text-[#18181B] tabular-nums">
            ₹{BILLING_CONFIG.payPerUse.tableRate}
          </span>
          <span className="text-xs font-medium leading-5 text-stone-600 sm:text-sm">
            / active table / month
            <br />+ ₹{BILLING_CONFIG.payPerUse.orderRate} / completed order
          </span>
        </div>
        <p className="mt-2.5 text-[14.5px] leading-6 text-stone-600 sm:mt-3 sm:text-[15px]">
          ₹{BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum. Ideal for new
          outlets and seasonal volume.
        </p>
        <p className="mt-1 text-xs leading-5 text-stone-500 sm:mt-1.5 sm:text-sm">
          Menus, QR codes, and menu items are free.
        </p>

        <ul className="mt-4 flex-1 space-y-2 border-t border-stone-200 pt-4 text-[14px] leading-6 text-stone-700 sm:mt-6 sm:space-y-2.5 sm:pt-5 sm:text-[15px]">
          {PUBLIC_PRICING.payPerUse.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        <TrackedTrialLink
          href="/register"
          eventParams={{ placement: "pricing_card", plan_name: "Pay Per Use" }}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-5 text-[15px] font-bold text-[#18181B] transition-all duration-200 hover:border-[var(--input-border-hover)] hover:bg-stone-50 active:scale-[0.98] sm:mt-7"
        >
          Start {BILLING_CONFIG.trialDays}-day free trial
        </TrackedTrialLink>
      </div>
    </HoverCardLift>
  );

  return (
    <section id="pricing" className="scroll-mt-20 border-t border-[#E7E2DD] bg-white py-14 sm:py-20 lg:py-24">
      <PricingViewTracker />
      <div className={container}>
        <div className="grid gap-6 sm:gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
          <Reveal>
            <div>
              <h2 className="max-w-[540px] text-[length:var(--text-marketing-h2)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#18181B]">
                Two plans.
                <br />
                <span className="inline-block font-serif font-medium italic tracking-[-0.01em] text-[#C94A1E]">
                  No order commission.
                </span>
              </h2>
              <p className="mt-3 max-w-[480px] text-[14.5px] leading-6 text-stone-600 sm:mt-6 sm:text-[16px] sm:leading-7">
                Every restaurant starts with a {BILLING_CONFIG.trialDays}-day free trial. 0%
                commission on orders — payments go directly to your merchant UPI.
              </p>

              {/* Desktop summary table (hidden on phones so actual plan cards appear immediately) */}
              <dl className="mt-9 hidden divide-y divide-stone-200 border-y border-stone-200 text-sm lg:block">
                <div className="flex items-center justify-between gap-5 py-4">
                  <dt className="text-stone-600">Order commission</dt>
                  <dd className="font-bold text-[#18181B]">0%</dd>
                </div>
                <div className="flex items-center justify-between gap-5 py-4">
                  <dt className="text-stone-600">Free trial</dt>
                  <dd className="font-bold text-[#18181B]">{BILLING_CONFIG.trialDays} days</dd>
                </div>
                <div className="flex items-center justify-between gap-5 py-4">
                  <dt className="text-stone-600">Currency</dt>
                  <dd className="font-bold text-[#18181B]">INR (₹)</dd>
                </div>
                <div className="flex items-center justify-between gap-5 py-4">
                  <dt className="text-stone-600">Payments</dt>
                  <dd className="text-right font-bold text-[#18181B]">Direct to your merchant UPI</dd>
                </div>
              </dl>

              <div className="mt-8 hidden items-center gap-2 text-xs font-medium leading-5 text-stone-500 lg:inline-flex">
                <Clock className="h-4 w-4 shrink-0 text-[#C94A1E]" />
                No commission on orders. No guest app download.
              </div>
            </div>
          </Reveal>

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
            {standardCard}
            {payPerUseCard}
          </div>
        </div>

        {/* Directly Discoverable Monthly Cost Estimator (All Viewports) */}
        <Reveal delay={0.08}>
          <div className="mt-8 rounded-[var(--radius-card)] border border-[var(--border)] bg-[#FAF8F5] p-4 sm:p-6 lg:mt-10 lg:p-8">
            <div className="mb-5 flex flex-col gap-2 border-b border-stone-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#18181B]">
                  Estimate your monthly cost
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  Compare Standard and Pay Per Use monthly totals for your table and order volume.
                </p>
              </div>
              <div className="inline-flex shrink-0 items-center gap-2 text-xs text-stone-600">
                <Mail className="h-4 w-4 shrink-0 text-[#C94A1E]" />
                <span>
                  Setup help:{" "}
                  <a
                    href="mailto:tanujp09@gmail.com"
                    className="font-semibold text-[#C94A1E] underline decoration-stone-300 underline-offset-4"
                  >
                    tanujp09@gmail.com
                  </a>
                </span>
              </div>
            </div>
            <PricingCalculator />
          </div>
        </Reveal>

        <Reveal delay={0.09}>
          <div className="mt-6 flex flex-col gap-3 rounded-[var(--radius-card)] border border-stone-200 bg-[#FAF8F5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#18181B]">
                Hotels, fine-dining brands &amp; multi-outlet chains
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-stone-600">
                Need your own custom domain (<span className="font-mono text-xs text-[#18181B]">menu.yourbrand.com</span>), custom QR standees, and white-label guest menus without Tablory branding? Available on request.
              </p>
            </div>
            <Link
              href="/contact"
              className="group inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-[#18181B] transition-colors hover:border-[#E15A2B] hover:text-[#C94A1E]"
            >
              Talk to Sales
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-8 flex flex-col gap-4 border-t border-stone-200 pt-5 text-[15px] text-stone-600 sm:mt-10 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#C94A1E]" />
              All prices in INR. No hidden platform fees.
            </p>
            <Link href="/contact" className="group inline-flex items-center gap-1.5 font-bold text-[#C94A1E] transition-colors hover:text-[#E15A2B]">
              Request assisted onboarding
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function FaqSection({ items }: { items: ReadonlyArray<{ q: string; a: string }> }) {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-[#E7E2DD] bg-[#FAF8F5] py-14 sm:py-20 lg:py-24">
      <div className={container}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.55fr)_minmax(0,1fr)] lg:gap-16">
          <Reveal>
            <div>
              <h2 className="max-w-[420px] text-balance text-[length:var(--text-marketing-h2)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#18181B]">
                Frequently asked
                <br />
                <span className="inline-block font-serif font-medium italic tracking-[-0.01em] text-[#C94A1E]">
                  questions.
                </span>
              </h2>
              <p className="mt-5 max-w-[340px] text-[16px] leading-7 text-stone-600 sm:mt-6">
                Have a question about setup, pricing, or how Tablory works for your restaurant?
                Reach out to our team anytime.
              </p>
              <Link
                href="/contact"
                className="group mt-5 inline-flex items-center gap-1.5 text-[15px] font-bold text-[#C94A1E] transition-colors hover:text-[#E15A2B] sm:mt-6"
              >
                Talk to the team
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>

          <MobileFaqAccordion items={items} />
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ demoUrl }: { demoUrl: string }) {
  return (
    <section className="relative overflow-hidden bg-[#18181B] py-16 text-white sm:py-24 lg:py-28">
      <Image
        src="/assets/landing/hero-indian-table.jpg"
        alt=""
        fill
        loading="eager"
        sizes="100vw"
        className="object-cover opacity-45"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#18181B]/88 via-[#18181B]/72 to-[#18181B]/52" aria-hidden="true" />
      <div className={`${container} relative`}>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-7">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#F2A689]">
              Ready for your next service
            </p>
            <h2 className="mt-4 max-w-[580px] text-balance text-[length:var(--text-marketing-h2)] font-semibold leading-[1.05] tracking-[-0.035em]">
              Your next service
              <br />
              <span className="font-serif font-medium italic tracking-[-0.01em] text-[#FAF8F5]">
                starts at the table.
              </span>
            </h2>
            <p className="mt-4 max-w-[520px] text-[16px] leading-7 text-stone-200 sm:mt-5 sm:text-[17px] sm:leading-8">
              Import your menu, create your table QR codes, and start taking digital orders during
              your {BILLING_CONFIG.trialDays}-day free trial.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:max-w-[400px] lg:flex-col lg:items-stretch lg:justify-self-end">
            <TrackedTrialLink
              href="/register"
              eventParams={{ placement: "final_cta" }}
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[#E15A2B] px-6 text-[15px] font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#C94A1E] active:scale-[0.98]"
            >
              Start {BILLING_CONFIG.trialDays}-day free trial
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </TrackedTrialLink>
            <TrackedDemoLink
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              eventParams={{ placement: "final_cta" }}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-white/30 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/15 active:scale-[0.98]"
            >
              Explore the live menu
            </TrackedDemoLink>
            <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs leading-5 text-stone-300 lg:justify-start">
              <span className="whitespace-nowrap">{BILLING_CONFIG.trialDays}-day free trial</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">0% order commission</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Any mobile browser</span>
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
