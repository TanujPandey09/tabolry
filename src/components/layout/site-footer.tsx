import Link from "next/link";
import { MarketingConsentButton } from "@/components/analytics/marketing-consent-button";
import { TrackedDemoLink } from "@/components/analytics/tracked-demo-link";
import { TrackedTrialLink } from "@/components/analytics/tracked-trial-link";
import { TabloryLogo } from "@/components/ui/tablory-logo";

const PRODUCT_LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#demo", label: "Try the demo" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

const SUPPORT_LINKS = [
  { href: "/contact", label: "Contact" },
  { href: "/login", label: "Sign In" },
  { href: "/register", label: "Start free trial" },
  { href: "/menu/spice-garden-demo", label: "Demo menu", external: true },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/cookies", label: "Cookie Policy" },
  { href: "/terms", label: "Terms and Conditions" },
  { href: "/refund-policy", label: "Refund Policy" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-stone-600 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-2 gap-6 sm:gap-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label="Tablory home" className="inline-flex">
              <TabloryLogo size="sm" />
            </Link>
            <p className="mt-2.5 font-serif text-base italic text-stone-700 sm:mt-3">Every table has a story.</p>
            <p className="mt-1.5 max-w-xs leading-relaxed sm:mt-2">
              QR menus, table ordering, kitchen orders, and direct UPI payments for independent
              restaurants.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stone-800">Product</p>
            <ul className="mt-3 space-y-2">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.label}>
                  {link.href === "/#demo" ? (
                    <TrackedDemoLink
                      href={link.href}
                      eventParams={{ placement: "footer_demo" }}
                      className="hover:text-stone-900"
                    >
                      {link.label}
                    </TrackedDemoLink>
                  ) : (
                    <Link href={link.href} className="hover:text-stone-900">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stone-800">Support</p>
            <ul className="mt-3 space-y-2">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.label}>
                  {link.href === "/register" ? (
                    <TrackedTrialLink
                      href={link.href}
                      eventParams={{ placement: "footer" }}
                      className="hover:text-stone-900"
                    >
                      {link.label}
                    </TrackedTrialLink>
                  ) : link.external ? (
                    <TrackedDemoLink
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventParams={{ placement: "footer_menu" }}
                      className="hover:text-stone-900"
                    >
                      {link.label}
                    </TrackedDemoLink>
                  ) : (
                    <Link href={link.href} className="hover:text-stone-900">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <a
              href="mailto:tanujp09@gmail.com"
              className="mt-3 inline-block break-all font-semibold text-[#C94A1E] underline underline-offset-2"
            >
              tanujp09@gmail.com
            </a>
          </div>

          <div className="col-span-2 border-t border-stone-100 pt-5 md:col-span-1 md:border-t-0 md:pt-0">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-800">Legal</p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 md:block md:space-y-2">
              {LEGAL_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-stone-900">
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <MarketingConsentButton />
              </li>
            </ul>
            <p className="mt-3 leading-relaxed">Mon–Sat · 10:00 AM–7:00 PM IST</p>
          </div>
        </div>

        {/* Social Presence Channels */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5">
          <div className="flex flex-wrap items-center gap-2 text-stone-500">
            <span className="font-semibold text-stone-700">Follow Tablory:</span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
              <a
                href="https://instagram.com/tabloryhq"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tablory on Instagram"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-stone-600 hover:bg-stone-100 hover:text-[#E15A2B] transition-colors"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
                <span>Instagram</span>
              </a>
              <a
                href="https://pinterest.com/tabloryhq"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tablory on Pinterest"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-stone-600 hover:bg-stone-100 hover:text-[#E15A2B] transition-colors"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0c-6.627 0-12 5.372-12 12 0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345-.09.375-.291 1.199-.334 1.373-.056.23-.182.28-.419.169-1.564-.727-2.544-3.009-2.544-4.843 0-3.944 2.866-7.568 8.267-7.568 4.341 0 7.713 3.094 7.713 7.228 0 4.314-2.719 7.787-6.493 7.787-1.267 0-2.459-.659-2.868-1.439l-.78 2.973c-.282 1.082-1.045 2.44-1.558 3.262 1.139.351 2.348.542 3.605.542 6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/>
                </svg>
                <span>Pinterest</span>
              </a>
              <a
                href="https://x.com/tabloryhq"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tablory on X (Twitter)"
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-stone-600 transition-colors hover:bg-stone-100 hover:text-[#E15A2B]"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                <span>Twitter</span>
              </a>
            </div>
          </div>
          <div className="text-xs text-stone-500">
            Official social channels for updates &amp; restaurant inspiration
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-stone-200 pt-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Tablory. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Designed &amp; developed by{" "}
              <a
                href="https://tanujbuilds.site"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-stone-800 underline decoration-stone-300 underline-offset-2 hover:text-[#C94A1E]"
              >
                Tanuj Pandey
              </a>
            </span>
            <span className="hidden sm:inline text-stone-300">•</span>
            <span>
              Independent product by{" "}
              <a
                href="https://tanujbuilds.site/agency"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-stone-800 underline decoration-stone-300 underline-offset-2 hover:text-[#C94A1E]"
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
