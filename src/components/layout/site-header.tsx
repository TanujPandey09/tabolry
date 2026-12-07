"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MARKETING_EVENTS, trackMarketingEvent } from "@/lib/analytics/marketing-events";
import { ArrowRight, Menu, X } from "@/components/ui/icons";
import { TabloryLogo } from "@/components/ui/tablory-logo";

const NAV_LINKS = [
  { hash: "#product", label: "Product" },
  { hash: "#workflow", label: "How it works" },
  { hash: "#templates", label: "Menu templates" },
  { hash: "#pricing", label: "Pricing" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const navId = React.useId();
  const firstMobileLinkRef = React.useRef<HTMLAnchorElement | null>(null);
  const isHome = pathname === "/";
  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);

  function trackDemoNavigation(hash: string) {
    if (hash !== "#demo") return;
    trackMarketingEvent(MARKETING_EVENTS.DEMO_CLICK, {
      event_category: "marketing",
      interaction: "demo_link",
      placement: "header",
    });
  }

  function trackTrialNavigation(placement: string) {
    trackMarketingEvent(MARKETING_EVENTS.TRIAL_CLICK, {
      event_category: "marketing",
      interaction: "trial_cta",
      placement,
    });
  }

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    firstMobileLinkRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileMenuOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header
      className={[
        "sticky top-0 z-50 border-b pt-[env(safe-area-inset-top)] transition-[background-color,border-color,box-shadow] duration-200",
        scrolled
          ? "border-[#E7E2DD] bg-[#FAF8F5]/95 shadow-[0_1px_2px_rgba(24,24,27,0.04)] backdrop-blur-sm"
          : "border-transparent bg-[#FAF8F5]/95 backdrop-blur-sm",
      ].join(" ")}
    >
      <div className="mx-auto flex h-[62px] max-w-[1280px] items-center gap-3 px-4 sm:h-[68px] sm:gap-6 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Tablory home" className="flex shrink-0 items-center">
          <TabloryLogo size="sm" className="sm:hidden" />
          <TabloryLogo className="hidden sm:inline-flex" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden flex-1 items-center justify-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.hash}
              href={sectionHref(link.hash)}
              onClick={() => trackDemoNavigation(link.hash)}
              className="whitespace-nowrap text-[14.5px] font-medium tracking-[-0.01em] text-[#57534E] transition-colors duration-150 hover:text-[#18181B]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
          <Link
            href="/login"
            className="hidden text-[14.5px] font-medium text-[#44403C] transition-colors duration-150 hover:text-[#18181B] sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            onClick={() => trackTrialNavigation("header_desktop")}
            className="group inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-[#18181B] px-3.5 text-[13.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#2a2a2f] sm:h-10 sm:gap-2 sm:px-4.5 sm:text-[14px]"
          >
            <span className="sm:hidden">Start trial</span>
            <span className="hidden sm:inline">Start free trial</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-4 sm:w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls={navId}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white text-stone-700 transition-colors hover:bg-stone-50 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        id={navId}
        hidden={!mobileMenuOpen}
        className="border-t border-stone-200 bg-[#FAF8F5] px-4 py-4 lg:hidden"
      >
        <nav aria-label="Mobile navigation" className="flex flex-col">
          {NAV_LINKS.map((link, index) => (
            <Link
              key={link.hash}
              ref={index === 0 ? firstMobileLinkRef : undefined}
              href={sectionHref(link.hash)}
              onClick={() => {
                trackDemoNavigation(link.hash);
                setMobileMenuOpen(false);
              }}
              className="flex min-h-12 items-center border-b border-stone-200/80 text-base font-medium text-stone-800 last:border-b-0"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-4 flex flex-col gap-3">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-12 items-center justify-center rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white text-sm font-semibold text-stone-900"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => {
                trackTrialNavigation("header_mobile");
                setMobileMenuOpen(false);
              }}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[#18181B] text-sm font-semibold text-white"
            >
              Start 14-day free trial
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
