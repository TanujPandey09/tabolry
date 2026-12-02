"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { MarketingConsentBanner } from "@/components/analytics/marketing-consent-banner";
import {
  GA_MEASUREMENT_ID,
  GTM_CONTAINER_ID,
  isClarityEnabled,
  isClarityMarketingRoute,
  isGaEnabled,
  isGtmEnabled,
  isMarketingRoute,
} from "@/lib/analytics/config";
import {
  getMarketingConsent,
  subscribeToMarketingConsent,
  type MarketingConsent,
} from "@/lib/analytics/consent";
import {
  captureMarketingAttribution,
  clearMarketingAttribution,
  hasExistingGaScript,
  hasExistingGtmScript,
  pushConsentCommand,
  syncGaDisableFlag,
} from "@/lib/analytics/marketing-events";
import { initializeClarity, revokeAndStopClarity } from "@/lib/analytics/clarity";

export function MarketingAnalyticsProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [consent, setConsent] = React.useState<MarketingConsent | null>(null);
  const [consentModeInitialized, setConsentModeInitialized] = React.useState(false);
  const [gaMounted, setGaMounted] = React.useState(false);
  const [gtmMounted, setGtmMounted] = React.useState(false);

  const gaEnabled = isGaEnabled();
  const gtmEnabled = isGtmEnabled();
  const clarityEnabled = isClarityEnabled();
  const trackingEnabled = gaEnabled || gtmEnabled || clarityEnabled;
  const marketingRoute = isMarketingRoute(pathname);
  const clarityRoute = isClarityMarketingRoute(pathname);
  const shouldTrackMarketing = trackingEnabled && marketingRoute && consent === "granted";
  const shouldTrackClarity = clarityEnabled && clarityRoute && consent === "granted";

  React.useEffect(() => {
    setConsent(getMarketingConsent());
  }, []);

  React.useEffect(() => {
    return subscribeToMarketingConsent((nextConsent) => {
      setConsent(nextConsent ?? getMarketingConsent());
    });
  }, []);

  // Synchronize Consent Mode v2, attribution storage, GA disable flag, and single GTM/GA4 scripts
  React.useEffect(() => {
    if (!trackingEnabled) return;

    if (consent !== "granted") {
      clearMarketingAttribution();
    } else if (marketingRoute && gaEnabled) {
      captureMarketingAttribution();
    }

    if (gaEnabled) {
      syncGaDisableFlag(!shouldTrackMarketing);
    }

    if (shouldTrackMarketing) {
      if (!consentModeInitialized) {
        pushConsentCommand("default", true);
        setConsentModeInitialized(true);
      } else {
        pushConsentCommand("update", true);
      }

      if (gtmEnabled && !gtmMounted && !hasExistingGtmScript(GTM_CONTAINER_ID)) {
        setGtmMounted(true);
      }

      if (gaEnabled && !gaMounted && !hasExistingGaScript(GA_MEASUREMENT_ID)) {
        setGaMounted(true);
      }
      return;
    }

    if (consentModeInitialized) {
      pushConsentCommand("update", false);
    }
  }, [
    consent,
    consentModeInitialized,
    gaEnabled,
    gaMounted,
    gtmEnabled,
    gtmMounted,
    marketingRoute,
    shouldTrackMarketing,
    trackingEnabled,
  ]);

  // Microsoft Clarity: initialize only after explicit analytics consent on public
  // marketing pages. Stop on consent revocation/rejection and on client-side
  // navigation to private routes (dashboard, login, register, onboarding, menus,
  // payments). Never initializes before consent or after revocation.
  React.useEffect(() => {
    if (!clarityEnabled) return;

    if (shouldTrackClarity) {
      initializeClarity();
    } else {
      revokeAndStopClarity();
    }
  }, [clarityEnabled, shouldTrackClarity]);

  // Note: @next/third-parties/google <GoogleTagManager> and <GoogleAnalytics> mount at most
  // once on consented public marketing routes. Non-marketing routes (guest QR menus,
  // ordering screens, dashboards) keep tracking disabled via `ga-disable-*` and Consent Mode `denied`.

  return (
    <>
      {children}
      {trackingEnabled && marketingRoute ? <MarketingConsentBanner /> : null}
      {gtmMounted && gtmEnabled ? <GoogleTagManager gtmId={GTM_CONTAINER_ID} /> : null}
      {gaMounted && gaEnabled ? <GoogleAnalytics gaId={GA_MEASUREMENT_ID} /> : null}
    </>
  );
}
