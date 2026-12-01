"use client";

import {
  GA_MEASUREMENT_ID,
  GTM_CONTAINER_ID,
  isAcquisitionEventRoute,
  isConversionMilestoneRoute,
  isGaEnabled,
  isMarketingRoute,
  normalizeMarketingPath,
} from "@/lib/analytics/config";
import { getMarketingConsent } from "@/lib/analytics/consent";

export const MARKETING_EVENTS = {
  PAGE_VIEW: "page_view",
  TRIAL_CLICK: "trial_click",
  DEMO_CLICK: "demo_click",
  DEMO_ORDER_PLACED: "demo_order_placed",
  PRICING_VIEW: "pricing_view",
  SIGN_UP: "sign_up",
  TRIAL_START: "trial_start",
  GENERATE_LEAD: "generate_lead",
  ONBOARDING_COMPLETE: "onboarding_complete",
  PURCHASE: "purchase",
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
  | "billing_cycle"
  | "payment_provider"
  | "transaction_id"
  | "currency"
  | "value"
  | "item_count"
  | "table_count"
  | "attribution_source"
  | "attribution_medium"
  | "attribution_campaign"
  | "attribution_content"
  | "attribution_term";

export type MarketingEventParams = Partial<
  Record<MarketingEventParamKey, string | number | boolean>
>;

type DedupeScope = "session" | "local";

export type TrackEventOptions = {
  dedupeKey?: string;
  scope?: DedupeScope;
  timeoutMs?: number;
};

type ConsentModeAction = "default" | "update";
type ConsentValue = "granted" | "denied";

type AttributionSnapshot = {
  attribution_source?: string;
  attribution_medium?: string;
  attribution_campaign?: string;
  attribution_content?: string;
  attribution_term?: string;
  capturedAt: number;
};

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
  "billing_cycle",
  "payment_provider",
  "transaction_id",
  "currency",
  "value",
  "item_count",
  "table_count",
  "attribution_source",
  "attribution_medium",
  "attribution_campaign",
  "attribution_content",
  "attribution_term",
];

const SESSION_DEDUPE_TTL_MS = 10 * 60 * 1000;
const ATTRIBUTION_STORAGE_KEY = "tablory_marketing_attribution_v1";
const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const SAFE_TAG_VALUE = /^[A-Za-z0-9._:/+-]{1,80}$/;

const CONVERSION_EVENTS: ReadonlySet<MarketingEventName> = new Set([
  MARKETING_EVENTS.SIGN_UP,
  MARKETING_EVENTS.TRIAL_START,
  MARKETING_EVENTS.GENERATE_LEAD,
  MARKETING_EVENTS.ONBOARDING_COMPLETE,
  MARKETING_EVENTS.PURCHASE,
]);

let gaScriptLoadPromise: Promise<void> | null = null;

export function hasExistingGtmScript(containerId: string = GTM_CONTAINER_ID): boolean {
  if (typeof document === "undefined" || !containerId) return false;
  return Boolean(
    document.getElementById("_next-gtm") ||
      document.querySelector(`script[src*="googletagmanager.com/gtm.js?id=${containerId}"]`),
  );
}

export function hasExistingGaScript(measurementId: string = GA_MEASUREMENT_ID): boolean {
  if (typeof document === "undefined" || !measurementId) return false;
  return Boolean(
    document.getElementById("_next-ga") ||
      document.getElementById("_tablory-ga-conversion") ||
      document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`),
  );
}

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

function sanitizeTagValue(value: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed || EMAIL_PATTERN.test(trimmed)) return undefined;
  return SAFE_TAG_VALUE.test(trimmed) ? trimmed.slice(0, 80) : trimmed.slice(0, 80);
}

export function clearMarketingAttribution() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
  } catch {}
}

export function captureMarketingAttribution() {
  if (typeof window === "undefined") return;
  if (!isGaEnabled()) return;
  if (!isMarketingRoute(window.location.pathname)) return;
  if (getMarketingConsent() !== "granted") return;

  const search = new URLSearchParams(window.location.search);
  const gclid = sanitizeTagValue(search.get("gclid"));
  const fbclid = sanitizeTagValue(search.get("fbclid"));

  const source =
    sanitizeTagValue(search.get("utm_source")) ??
    sanitizeTagValue(search.get("ref")) ??
    (gclid ? "google" : fbclid ? "meta" : undefined);
  const medium =
    sanitizeTagValue(search.get("utm_medium")) ??
    (gclid || fbclid ? "paid" : undefined);
  const campaign = sanitizeTagValue(search.get("utm_campaign"));
  const content = sanitizeTagValue(search.get("utm_content"));
  const term = sanitizeTagValue(search.get("utm_term"));

  if (!source && !medium && !campaign && !content && !term) {
    return;
  }

  const snapshot: AttributionSnapshot = {
    ...(source ? { attribution_source: source } : {}),
    ...(medium ? { attribution_medium: medium } : {}),
    ...(campaign ? { attribution_campaign: campaign } : {}),
    ...(content ? { attribution_content: content } : {}),
    ...(term ? { attribution_term: term } : {}),
    capturedAt: Date.now(),
  };

  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {}
}

function readMarketingAttribution(): MarketingEventParams {
  if (typeof window === "undefined") return {};
  if (getMarketingConsent() !== "granted") return {};

  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Partial<AttributionSnapshot>;
    if (!parsed.capturedAt || Date.now() - parsed.capturedAt > ATTRIBUTION_TTL_MS) {
      window.localStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
      return {};
    }

    return {
      ...(parsed.attribution_source ? { attribution_source: parsed.attribution_source } : {}),
      ...(parsed.attribution_medium ? { attribution_medium: parsed.attribution_medium } : {}),
      ...(parsed.attribution_campaign ? { attribution_campaign: parsed.attribution_campaign } : {}),
      ...(parsed.attribution_content ? { attribution_content: parsed.attribution_content } : {}),
      ...(parsed.attribution_term ? { attribution_term: parsed.attribution_term } : {}),
    };
  } catch {
    return {};
  }
}

function sanitizeParams(params: MarketingEventParams) {
  const safeParams: Record<string, string | number | boolean> = {};

  for (const key of ALLOWED_PARAM_KEYS) {
    const value = params[key];
    if (typeof value === "string") {
      if (EMAIL_PATTERN.test(value)) continue;
      safeParams[key] = value.slice(0, 120);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      safeParams[key] = value;
    } else if (typeof value === "boolean") {
      safeParams[key] = value;
    }
  }

  return safeParams;
}

function getSanitizedReferrer(): string | undefined {
  if (typeof document === "undefined" || !document.referrer) return undefined;
  try {
    const parsed = new URL(document.referrer);
    return `${parsed.origin}${normalizeMarketingPath(parsed.pathname)}`;
  } catch {
    return undefined;
  }
}

function canTrackEvent(event: MarketingEventName) {
  if (!isGaEnabled()) return false;
  if (typeof window === "undefined") return false;
  if (getMarketingConsent() !== "granted") return false;

  const pathname = window.location.pathname;
  if (CONVERSION_EVENTS.has(event)) {
    return isAcquisitionEventRoute(pathname);
  }

  return isMarketingRoute(pathname);
}

function hashDedupeKey(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(16);
}

function claimDedupe(event: MarketingEventName, dedupeKey: string, scope: DedupeScope) {
  if (typeof window === "undefined") return true;

  const storageKey = `tablory_ga4_event:${event}:${hashDedupeKey(dedupeKey)}`;

  try {
    if (scope === "local") {
      if (window.localStorage.getItem(storageKey)) {
        return false;
      }
      window.localStorage.setItem(storageKey, String(Date.now()));
    }

    const storedAt = Number(window.sessionStorage.getItem(storageKey));
    if (storedAt && (scope === "local" || Date.now() - storedAt < SESSION_DEDUPE_TTL_MS)) {
      return false;
    }

    window.sessionStorage.setItem(storageKey, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

async function ensureConversionGaReady(): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!GA_MEASUREMENT_ID) return;

  if (hasExistingGaScript(GA_MEASUREMENT_ID)) {
    return;
  }

  if (gaScriptLoadPromise) {
    await gaScriptLoadPromise;
    return;
  }

  const gtag = ensureGtag();
  pushConsentCommand("default", true);
  gtag?.("js", new Date());
  // Disable automatic page_view so /onboarding & /dashboard/settings do not pollute
  // marketing page traffic when bootstrapping conversion dispatch on cold loads.
  gtag?.("config", GA_MEASUREMENT_ID, { send_page_view: false });

  gaScriptLoadPromise = new Promise<void>((resolve) => {
    const finish = () => resolve();
    const fallback = window.setTimeout(finish, 1500);

    const script = document.createElement("script");
    script.id = "_tablory-ga-conversion";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    script.onload = () => {
      window.clearTimeout(fallback);
      finish();
    };
    script.onerror = () => {
      window.clearTimeout(fallback);
      finish();
    };
    document.head.appendChild(script);
  });

  await gaScriptLoadPromise;
}

function buildEventPayload(event: MarketingEventName, params: MarketingEventParams) {
  const cleanPath = normalizeMarketingPath(window.location.pathname);
  const referrer = getSanitizedReferrer();
  const attribution = CONVERSION_EVENTS.has(event) ? readMarketingAttribution() : {};

  return {
    page_path: cleanPath,
    page_location: `${window.location.origin}${cleanPath}`,
    ...(referrer ? { page_referrer: referrer } : {}),
    ...sanitizeParams({ ...attribution, ...params }),
  };
}

export function trackMarketingEvent(
  event: MarketingEventName,
  params: MarketingEventParams = {},
  options: TrackEventOptions = {},
) {
  if (!canTrackEvent(event)) return false;

  const scope: DedupeScope = options.scope ?? "session";
  if (options.dedupeKey && !claimDedupe(event, options.dedupeKey, scope)) {
    return false;
  }

  const gtag = ensureGtag();
  if (!gtag) return false;

  const payload = buildEventPayload(event, params);

  if (isConversionMilestoneRoute(window.location.pathname)) {
    void dispatchConversionHit(event, payload, options.timeoutMs ?? 450);
    return true;
  }

  syncGaDisableFlag(false);
  gtag("event", event, payload);
  return true;
}

async function dispatchConversionHit(
  event: MarketingEventName,
  payload: Record<string, string | number | boolean>,
  timeoutMs: number,
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  await ensureConversionGaReady();

  const gtag = ensureGtag();
  if (!gtag) return false;

  const restoreDisabledAfterHit = !isMarketingRoute(window.location.pathname);

  syncGaDisableFlag(false);
  pushConsentCommand("update", true);

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (restoreDisabledAfterHit) {
        syncGaDisableFlag(true);
        pushConsentCommand("update", false);
      }
      resolve();
    };

    const timer = window.setTimeout(done, timeoutMs);
    gtag("event", event, {
      ...payload,
      transport_type: "beacon",
      event_callback: done,
    });
  });

  return true;
}

export async function trackMarketingEventAsync(
  event: MarketingEventName,
  params: MarketingEventParams = {},
  options: TrackEventOptions = {},
): Promise<boolean> {
  if (!canTrackEvent(event)) return false;

  const scope: DedupeScope = options.scope ?? "session";
  if (options.dedupeKey && !claimDedupe(event, options.dedupeKey, scope)) {
    return false;
  }

  const payload = buildEventPayload(event, params);
  return dispatchConversionHit(event, payload, options.timeoutMs ?? 450);
}
