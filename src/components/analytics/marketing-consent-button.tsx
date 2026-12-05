"use client";

import { setMarketingConsent } from "@/lib/analytics/consent";

export function MarketingConsentButton() {
  return (
    <button
      type="button"
      onClick={() => setMarketingConsent(null)}
      className="inline-flex min-h-7 items-center text-[15px] font-medium leading-6 text-stone-700 underline decoration-stone-300 underline-offset-2 hover:text-stone-950"
    >
      Cookie preferences
    </button>
  );
}
