"use client";

export const MARKETING_CONSENT_STORAGE_KEY = "tablory_marketing_consent_v1";
export const MARKETING_CONSENT_CHANGE_EVENT = "tablory:marketing-consent-change";

export type MarketingConsent = "granted" | "denied";

function isMarketingConsent(value: string | null): value is MarketingConsent {
  return value === "granted" || value === "denied";
}

export function getMarketingConsent(): MarketingConsent | null {
  if (typeof window === "undefined") return null;

  try {
    const value = window.localStorage.getItem(MARKETING_CONSENT_STORAGE_KEY);
    return isMarketingConsent(value) ? value : null;
  } catch {
    return null;
  }
}

export function setMarketingConsent(consent: MarketingConsent | null) {
  if (typeof window === "undefined") return;

  try {
    if (consent) {
      window.localStorage.setItem(MARKETING_CONSENT_STORAGE_KEY, consent);
    } else {
      window.localStorage.removeItem(MARKETING_CONSENT_STORAGE_KEY);
    }
  } catch {}

  window.dispatchEvent(
    new CustomEvent<MarketingConsent | null>(MARKETING_CONSENT_CHANGE_EVENT, {
      detail: consent,
    }),
  );
}

export function subscribeToMarketingConsent(
  handler: (consent: MarketingConsent | null) => void,
) {
  if (typeof window === "undefined") return () => undefined;

  const listener = (event: Event) => {
    const detail = (event as CustomEvent<MarketingConsent | null>).detail;
    handler(isMarketingConsent(detail) ? detail : null);
  };

  window.addEventListener(MARKETING_CONSENT_CHANGE_EVENT, listener);
  return () => window.removeEventListener(MARKETING_CONSENT_CHANGE_EVENT, listener);
}
