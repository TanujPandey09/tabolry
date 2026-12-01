"use client";

import * as React from "react";
import Link from "next/link";
import {
  MARKETING_EVENTS,
  trackMarketingEvent,
  type MarketingEventParams,
} from "@/lib/analytics/marketing-events";

type TrackedTrialLinkProps = React.ComponentProps<typeof Link> & {
  eventParams?: MarketingEventParams;
};

export function TrackedTrialLink({
  eventParams,
  onClick,
  children,
  ...props
}: TrackedTrialLinkProps) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        trackMarketingEvent(MARKETING_EVENTS.TRIAL_CLICK, {
          event_category: "marketing",
          interaction: "trial_cta",
          ...eventParams,
        });
        onClick?.(event);
      }}
    >
      {children}
    </Link>
  );
}
