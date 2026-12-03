"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MARKETING_EVENTS, trackMarketingEvent } from "@/lib/analytics/marketing-events";
import { Menu, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { TabloryLogo } from "@/components/ui/tablory-logo";

const NAV_LINKS = [
  { hash: "#capabilities", label: "Product" },
  { hash: "#workflow", label: "How It Works" },
  { hash: "#templates", label: "Templates" },
  { hash: "#pricing", label: "Pricing" },
  { hash: "#faq", label: "FAQ" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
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
    if (!mobileMenuOpen) return;

    firstMobileLinkRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileMenuOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/85 bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Tablory home" className="flex shrink-0 items-center">
          <TabloryLogo size="sm" className="sm:hidden" />
          <TabloryLogo className="hidden sm:inline-flex" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="ml-4 hidden flex-1 items-center justify-center gap-5 lg:flex xl:gap-7"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.hash}
              href={sectionHref(link.hash)}
              onClick={() => trackDemoNavigation(link.hash)}
              className="whitespace-nowrap text-sm font-semibold text-stone-600 transition-colors hover:text-stone-950"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <Button variant="ghost" size="sm" asChild className="hidden font-semibold sm:inline-flex">
            <Link href="/login">Sign In</Link>
          </Button>
          <Button size="sm" asChild className="h-10 rounded-lg px-3 font-bold sm:h-9 sm:px-4">
            <Link href="/register" onClick={() => trackTrialNavigation("header_desktop")}>
              <span className="sm:hidden">Start trial</span>
              <span className="hidden sm:inline">Start free trial</span>
            </Link>
          </Button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls={navId}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 transition-colors hover:bg-stone-50 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        id={navId}
        hidden={!mobileMenuOpen}
        className="border-t border-stone-200 bg-white px-4 py-3 shadow-[0_18px_30px_-28px_rgba(24,24,27,0.6)] lg:hidden"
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
              className="flex min-h-12 items-center rounded-lg px-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 hover:text-stone-950"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-stone-100 pt-3">
            <Button variant="outline" asChild className="h-11 w-full rounded-lg text-sm font-bold">
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                Sign In
              </Link>
            </Button>
            <Button variant="brand" asChild className="h-11 w-full rounded-lg text-sm font-bold">
              <Link
                href="/register"
                onClick={() => {
                  trackTrialNavigation("header_mobile");
                  setMobileMenuOpen(false);
                }}
              >
                Start Free Trial
              </Link>
            </Button>
          </div>
        </nav>
      </div>
    </header>
  );
}
