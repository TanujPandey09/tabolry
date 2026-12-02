"use client";

import Clarity from "@microsoft/clarity";
import {
  CLARITY_PROJECT_ID,
  isClarityEnabled,
  isClarityMarketingRoute,
} from "@/lib/analytics/config";
import { getMarketingConsent } from "@/lib/analytics/consent";

type ClarityWindow = Window & {
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

let clarityInitialized = false;
let clarityStopped = false;

export function hasExistingClarityScript(projectId: string = CLARITY_PROJECT_ID): boolean {
  if (typeof document === "undefined" || !projectId) return false;
  return Boolean(
    document.getElementById("clarity-script") ||
      document.querySelector(`script[src*="clarity.ms/tag/${projectId}"]`) ||
      document.querySelector('script[src*="clarity.ms/tag/"]'),
  );
}

export function setDocumentClarityMask(masked: boolean) {
  if (typeof document === "undefined") return;
  if (masked) {
    document.documentElement.setAttribute("data-clarity-mask", "true");
  } else {
    document.documentElement.removeAttribute("data-clarity-mask");
  }
}

export function clearClarityCookies() {
  if (typeof document === "undefined") return;

  const cookieNames = ["_clck", "_clsk"];
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const domains = hostname ? ["", `; domain=${hostname}`, `; domain=.${hostname}`] : [""];

  for (const name of cookieNames) {
    for (const domainAttr of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}; SameSite=Lax`;
    }
  }
}

export function initializeClarity(): boolean {
  if (typeof window === "undefined") return false;
  if (!isClarityEnabled() || !CLARITY_PROJECT_ID) return false;
  if (!isClarityMarketingRoute(window.location.pathname)) return false;
  if (getMarketingConsent() !== "granted") return false;

  // Consent (re)granted: allow (re)initialization after prior revocation
  clarityStopped = false;

  setDocumentClarityMask(false);

  if (clarityInitialized || hasExistingClarityScript(CLARITY_PROJECT_ID)) {
    clarityInitialized = true;
    try {
      Clarity.consentV2({
        ad_Storage: "denied",
        analytics_Storage: "granted",
      });
    } catch {}
    return true;
  }

  clarityInitialized = true;
  Clarity.init(CLARITY_PROJECT_ID);
  Clarity.consentV2({
    ad_Storage: "denied",
    analytics_Storage: "granted",
  });

  return true;
}

export function revokeAndStopClarity() {
  setDocumentClarityMask(true);

  if (typeof window === "undefined") return;

  const w = window as ClarityWindow;
  const scriptPresent = hasExistingClarityScript(CLARITY_PROJECT_ID);
  if (clarityInitialized || scriptPresent || typeof w.clarity === "function") {
    clarityStopped = true;
    try {
      Clarity.consentV2({
        ad_Storage: "denied",
        analytics_Storage: "denied",
      });
    } catch {}

    try {
      w.clarity?.("stop");
    } catch {}
  }

  clearClarityCookies();
}
