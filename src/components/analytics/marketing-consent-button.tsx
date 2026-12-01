"use client";

import { setMarketingConsent } from "@/lib/analytics/consent";

export function MarketingConsentButton() {
  return (
    <button
      type="button"
      onClick={() => setMarketingConsent(null)}
      className="text-xs font-medium text-stone-600 underline decoration-stone-300 underline-offset-2 hover:text-stone-900"
    >
      Cookie preferences
    </button>
  );
}
