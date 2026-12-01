"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@next/third-parties/google";
import { MarketingConsentBanner } from "@/components/analytics/marketing-consent-banner";
import {
  GA_MEASUREMENT_ID,
  isMarketingRoute,
  isProductionTrackingEnabled,
} from "@/lib/analytics/config";
import {
  getMarketingConsent,
  subscribeToMarketingConsent,
  type MarketingConsent,
} from "@/lib/analytics/consent";
import {
  pushConsentCommand,
  syncGaDisableFlag,
} from "@/lib/analytics/marketing-events";

function hasExistingGaScript(measurementId: string): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.getElementById("_next-ga") ||
      document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`),
  );
}

export function MarketingAnalyticsProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [consent, setConsent] = React.useState<MarketingConsent | null>(null);
  const [consentModeInitialized, setConsentModeInitialized] = React.useState(false);
  const [gaMounted, setGaMounted] = React.useState(false);

  const trackingEnabled = isProductionTrackingEnabled();
  const marketingRoute = isMarketingRoute(pathname);
  const shouldTrack = trackingEnabled && marketingRoute && consent === "granted";

  React.useEffect(() => {
    setConsent(getMarketingConsent());
  }, []);

  React.useEffect(() => {
    return subscribeToMarketingConsent((nextConsent) => {
      setConsent(nextConsent ?? getMarketingConsent());
    });
  }, []);

  // Synchronize Consent Mode v2, GA disable kill-switch, and script injection
  React.useEffect(() => {
    if (!trackingEnabled) return;

    syncGaDisableFlag(!shouldTrack);

    if (shouldTrack) {
      if (!consentModeInitialized) {
        pushConsentCommand("default", true);
        setConsentModeInitialized(true);
      } else {
        pushConsentCommand("update", true);
      }

      if (!gaMounted && !hasExistingGaScript(GA_MEASUREMENT_ID)) {
        setGaMounted(true);
      }
      return;
    }

    if (consentModeInitialized) {
      pushConsentCommand("update", false);
    }
  }, [consentModeInitialized, gaMounted, shouldTrack, trackingEnabled]);

  // Note: @next/third-parties/google <GoogleAnalytics> runs `gtag('config', gaId)`
  // which automatically sends the initial `page_view` AND enables GA4 Enhanced Measurement
  // SPA `history.pushState` page_views without duplicates. Non-marketing routes and
  // rejected consent disable hits immediately via `ga-disable-*` and Consent Mode `denied`.

  return (
    <>
      {children}
      {trackingEnabled && marketingRoute ? <MarketingConsentBanner /> : null}
      {gaMounted ? <GoogleAnalytics gaId={GA_MEASUREMENT_ID} /> : null}
    </>
  );
}
