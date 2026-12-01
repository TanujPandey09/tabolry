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
  captureMarketingAttribution,
  clearMarketingAttribution,
  hasExistingGaScript,
  pushConsentCommand,
  syncGaDisableFlag,
} from "@/lib/analytics/marketing-events";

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
  const shouldTrackMarketing = trackingEnabled && marketingRoute && consent === "granted";

  React.useEffect(() => {
    setConsent(getMarketingConsent());
  }, []);

  React.useEffect(() => {
    return subscribeToMarketingConsent((nextConsent) => {
      setConsent(nextConsent ?? getMarketingConsent());
    });
  }, []);

  // Synchronize Consent Mode v2, attribution storage, GA disable flag, and single GA4 script
  React.useEffect(() => {
    if (!trackingEnabled) return;

    if (consent !== "granted") {
      clearMarketingAttribution();
    } else if (marketingRoute) {
      captureMarketingAttribution();
    }

    syncGaDisableFlag(!shouldTrackMarketing);

    if (shouldTrackMarketing) {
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
  }, [consent, consentModeInitialized, gaMounted, marketingRoute, shouldTrackMarketing, trackingEnabled]);

  // Note: @next/third-parties/google <GoogleAnalytics> runs `gtag('config', gaId)`
  // once when marketing tracking is active on public pages. Non-marketing routes
  // (guest QR menus, ordering screens, dashboards) suppress page hits via `ga-disable-*`
  // and Consent Mode `denied`.

  return (
    <>
      {children}
      {trackingEnabled && marketingRoute ? <MarketingConsentBanner /> : null}
      {gaMounted ? <GoogleAnalytics gaId={GA_MEASUREMENT_ID} /> : null}
    </>
  );
}
