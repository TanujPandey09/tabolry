"use client";

import * as React from "react";
import Link from "next/link";
import {
  getMarketingConsent,
  setMarketingConsent,
  subscribeToMarketingConsent,
} from "@/lib/analytics/consent";

export function MarketingConsentBanner() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    setVisible(getMarketingConsent() === null);

    return subscribeToMarketingConsent((consent) => {
      setVisible(consent === null);
    });
  }, []);

  if (!visible) return null;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="marketing-consent-title"
      className="fixed inset-x-0 bottom-0 z-[100] border-t border-stone-200 bg-white/95 p-4 shadow-[0_-12px_40px_-24px_rgba(24,24,27,0.45)] backdrop-blur sm:p-5"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p id="marketing-consent-title" className="text-sm font-bold text-stone-900">
            Optional analytics cookies
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-600 sm:text-sm">
            With your permission, we use privacy-conscious analytics on public marketing pages to
            understand which pages and demos help restaurants evaluate Tablory. We never send
            customer, order, payment, or restaurant dashboard data.{" "}
            <Link href="/cookies" className="font-semibold text-brand underline underline-offset-2">
              Read the Cookie Policy
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setMarketingConsent("denied");
              setVisible(false);
            }}
            className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => {
              setMarketingConsent("granted");
              setVisible(false);
            }}
            className="min-h-10 rounded-lg bg-stone-900 px-4 text-sm font-bold text-white transition hover:bg-stone-800"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </section>
  );
}
