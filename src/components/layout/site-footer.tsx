import Link from "next/link";
import { MarketingConsentButton } from "@/components/analytics/marketing-consent-button";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import { TabloryLogo } from "@/components/ui/tablory-logo";

const PRODUCT_LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#workflow", label: "How it works" },
  { href: "/#templates", label: "Menu templates" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

const SUPPORT_LINKS = [
  { href: "/contact", label: "Contact" },
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Start free trial", trial: true },
  { href: "/menu/spice-garden-demo", label: "Live demo menu", external: true },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/cookies", label: "Cookie Policy" },
  { href: "/terms", label: "Terms and Conditions" },
  { href: "/refund-policy", label: "Refund Policy" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-[#FAF8F5]">
      <div className="mx-auto max-w-[1280px] px-5 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 border-b border-stone-200 pb-8 sm:gap-10 sm:pb-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Link href="/" aria-label="Tablory home" className="inline-flex">
              <TabloryLogo size="lg" />
            </Link>
            <p className="mt-4 max-w-sm font-serif text-[1.65rem] leading-[1.12] tracking-[-0.02em] text-[#18181B] sm:mt-5 sm:text-[2rem]">
              Every table has a story.
            </p>
            <p className="mt-3 max-w-sm text-[15px] leading-6 text-stone-600 sm:mt-4 sm:text-[16px] sm:leading-7">
              Tablory brings menus, table orders, kitchen tickets, and direct UPI payments into one
              calm system for independent restaurants.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="mailto:tanujp09@gmail.com"
                className="text-[15px] font-medium text-[#18181B] underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#C94A1E]"
              >
                tanujp09@gmail.com
              </a>
              <span className="h-1 w-1 rounded-full bg-stone-300" aria-hidden="true" />
              <p className="text-[15px] text-stone-500">Mon–Sat, 10:00 AM–7:00 PM IST</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-7 gap-y-10 sm:grid-cols-3 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                Product
              </p>
              <ul className="mt-4 space-y-2.5">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-7 items-center text-base leading-6 text-stone-700 transition-colors hover:text-stone-950"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                Company
              </p>
              <ul className="mt-4 space-y-2.5">
                {SUPPORT_LINKS.map((link) => (
                  <li key={link.label}>
                    {link.trial ? (
                      <TrackedTrialLink
                        href={link.href}
                        eventParams={{ placement: "footer" }}
                        className="inline-flex min-h-7 items-center text-base leading-6 text-stone-700 transition-colors hover:text-stone-950"
                      >
                        {link.label}
                      </TrackedTrialLink>
                    ) : link.external ? (
                      <TrackedDemoLink
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        eventParams={{ placement: "footer_menu" }}
                        className="inline-flex min-h-7 items-center text-base leading-6 text-stone-700 transition-colors hover:text-stone-950"
                      >
                        {link.label}
                      </TrackedDemoLink>
                    ) : (
                      <Link
                        href={link.href}
                        className="inline-flex min-h-7 items-center text-base leading-6 text-stone-700 transition-colors hover:text-stone-950"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                  Follow
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-[15px] leading-6 text-stone-600">
                  <a
                    href="https://instagram.com/tabloryhq"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Tablory on Instagram"
                    className="transition-colors hover:text-[#C94A1E]"
                  >
                    Instagram
                  </a>
                  <a
                    href="https://pinterest.com/tabloryhq"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Tablory on Pinterest"
                    className="transition-colors hover:text-[#C94A1E]"
                  >
                    Pinterest
                  </a>
                  <a
                    href="https://x.com/tabloryhq"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Tablory on X"
                    className="transition-colors hover:text-[#C94A1E]"
                  >
                    X
                  </a>
                </div>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                Legal
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5 sm:block sm:space-y-2.5">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-7 items-center text-base leading-6 text-stone-700 transition-colors hover:text-stone-950"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="col-span-2 sm:col-span-1">
                  <MarketingConsentButton />
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 text-[15px] leading-6 text-stone-500 sm:flex-row sm:items-end sm:justify-between">
          <p>© {new Date().getFullYear()} Tablory. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              Designed &amp; developed by{" "}
              <a
                href="https://tanujbuilds.site"
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-700 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#C94A1E]"
              >
                Tanuj Pandey
              </a>
            </span>
            <span>
              Independent product by{" "}
              <a
                href="https://tanujbuilds.site/agency"
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-700 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#C94A1E]"
              >
                NovaStack Studio
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
