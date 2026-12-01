"use client";

import { sendGAEvent } from "@next/third-parties/google";
import {
  GA_MEASUREMENT_ID,
  isMarketingRoute,
  isProductionTrackingEnabled,
  normalizeMarketingPath,
} from "@/lib/analytics/config";
import { getMarketingConsent } from "@/lib/analytics/consent";

export const MARKETING_EVENTS = {
  PAGE_VIEW: "page_view",
  PRICING_VIEW: "pricing_view",
  DEMO_CLICK: "demo_click",
  WHATSAPP_ENQUIRY: "whatsapp_enquiry",
  LEAD_SUBMIT_SUCCESS: "lead_submit_success",
  REGISTRATION_SUCCESS: "registration_success",
  MENU_CREATED: "menu_created",
  QR_GENERATED: "qr_generated",
  PURCHASE_SUCCESS: "purchase_success",
} as const;

export type MarketingEventName =
  (typeof MARKETING_EVENTS)[keyof typeof MARKETING_EVENTS];

export type MarketingEventParamKey =
  | "event_category"
  | "page_section"
  | "interaction"
  | "placement"
  | "source"
  | "method"
  | "status"
  | "plan_id"
  | "plan_name"
  | "currency"
  | "value"
  | "item_count"
  | "table_count";

export type MarketingEventParams = Partial<
  Record<MarketingEventParamKey, string | number | boolean>
>;

type ConsentModeAction = "default" | "update";
type ConsentValue = "granted" | "denied";

type AnalyticsWindow = Window &
  Record<string, unknown> & {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  };

const ALLOWED_PARAM_KEYS: readonly MarketingEventParamKey[] = [
  "event_category",
  "page_section",
  "interaction",
  "placement",
  "source",
  "method",
  "status",
  "plan_id",
  "plan_name",
  "currency",
  "value",
  "item_count",
  "table_count",
];

const DEDUPE_TTL_MS = 10 * 60 * 1000;

function ensureGtag(): ((...args: unknown[]) => void) | null {
  if (typeof window === "undefined") return null;

  const w = window as AnalyticsWindow;
  w.dataLayer = w.dataLayer ?? [];
  if (typeof w.gtag !== "function") {
    w.gtag = function gtag() {
      // Google gtag.js requires pushing the `arguments` object, not a plain Array
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
  }
  return w.gtag;
}

export function getConsentModeSettings(granted: boolean): Record<string, ConsentValue> {
  return {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: granted ? "granted" : "denied",
    functionality_storage: "denied",
    personalization_storage: "denied",
    security_storage: "granted",
  };
}

export function pushConsentCommand(action: ConsentModeAction, granted: boolean) {
  const gtag = ensureGtag();
  if (!gtag) return;
  gtag("consent", action, getConsentModeSettings(granted));
}

export function syncGaDisableFlag(disabled: boolean) {
  if (typeof window === "undefined" || !GA_MEASUREMENT_ID) return;
  const w = window as AnalyticsWindow;
  w[`ga-disable-${GA_MEASUREMENT_ID}`] = disabled;
}

function canTrackCurrentRoute() {
  if (!isProductionTrackingEnabled()) return false;
  if (typeof window === "undefined") return false;
  if (!isMarketingRoute(window.location.pathname)) return false;
  return getMarketingConsent() === "granted";
}

function sanitizeParams(params: MarketingEventParams) {
  const safeParams: Record<string, string | number | boolean> = {};

  for (const key of ALLOWED_PARAM_KEYS) {
    const value = params[key];
    if (typeof value === "string") {
      safeParams[key] = value.slice(0, 120);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      safeParams[key] = value;
    } else if (typeof value === "boolean") {
      safeParams[key] = value;
    }
  }

  return safeParams;
}

function hashDedupeKey(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(16);
}

function claimDedupe(event: MarketingEventName, dedupeKey: string) {
  if (typeof window === "undefined") return true;

  try {
    const key = `tablory_ga4_event:${event}:${hashDedupeKey(dedupeKey)}`;
    const storedAt = Number(window.sessionStorage.getItem(key));

    if (storedAt && Date.now() - storedAt < DEDUPE_TTL_MS) {
      return false;
    }

    window.sessionStorage.setItem(key, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

export function trackMarketingEvent(
  event: MarketingEventName,
  params: MarketingEventParams = {},
  options: { dedupeKey?: string } = {},
) {
  if (!canTrackCurrentRoute()) return false;

  if (options.dedupeKey && !claimDedupe(event, options.dedupeKey)) {
    return false;
  }

  const cleanPath = normalizeMarketingPath(window.location.pathname);
  const payload = {
    page_path: cleanPath,
    page_location: `${window.location.origin}${cleanPath}`,
    ...sanitizeParams(params),
  };

  // Prefer @next/third-parties/google sendGAEvent once initialized, else call gtag directly
  if (typeof window !== "undefined") {
    const w = window as AnalyticsWindow;
    if (typeof w.gtag === "function") {
      sendGAEvent("event", event, payload);
    } else {
      const gtag = ensureGtag();
      gtag?.("event", event, payload);
    }
  }

  return true;
}
