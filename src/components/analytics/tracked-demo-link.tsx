"use client";

import * as React from "react";
import Link from "next/link";
import {
  MARKETING_EVENTS,
  trackMarketingEvent,
  type MarketingEventParams,
} from "@/lib/analytics/marketing-events";

type TrackedDemoLinkProps = React.ComponentProps<typeof Link> & {
  eventParams?: MarketingEventParams;
};

export function TrackedDemoLink({
  eventParams,
  onClick,
  children,
  ...props
}: TrackedDemoLinkProps) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        trackMarketingEvent(MARKETING_EVENTS.DEMO_CLICK, {
          event_category: "marketing",
          interaction: "demo_link",
          ...eventParams,
        });
        onClick?.(event);
      }}
    >
      {children}
    </Link>
  );
}
