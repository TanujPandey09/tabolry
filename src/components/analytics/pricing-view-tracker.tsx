"use client";

import * as React from "react";
import {
  MARKETING_EVENTS,
  trackMarketingEvent,
} from "@/lib/analytics/marketing-events";

export function PricingViewTracker() {
  const markerRef = React.useRef<HTMLDivElement>(null);
  const firedRef = React.useRef(false);

  React.useEffect(() => {
    if (firedRef.current || !markerRef.current) return;

    const fire = () => {
      if (firedRef.current) return;
      firedRef.current = true;
      trackMarketingEvent(
        MARKETING_EVENTS.PRICING_VIEW,
        { event_category: "marketing", page_section: "pricing" },
        { dedupeKey: "pricing_view" },
      );
    };

    if (typeof IntersectionObserver === "undefined") {
      fire();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          fire();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(markerRef.current);
    return () => observer.disconnect();
  }, []);

  return <div ref={markerRef} aria-hidden="true" className="pointer-events-none h-px w-px" />;
}
