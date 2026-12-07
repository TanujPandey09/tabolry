"use client";

import * as React from "react";
import { RefreshCw, AlertTriangle } from "@/components/ui/icons";
import { TabloryLogo } from "@/components/ui/tablory-logo";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  const [checking, setChecking] = React.useState(false);

  function handleRetry() {
    setChecking(true);
    window.location.reload();
  }

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF8F5] px-4 py-12 text-[#18181B]">
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border)] bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="flex justify-center">
          <TabloryLogo />
        </div>

        <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] border border-amber-200 bg-amber-50 text-amber-700">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-xl font-bold tracking-[-0.02em] text-[#18181B]">
          You&apos;re currently offline
        </h1>

        <p className="mt-2 text-sm leading-6 text-[#57534E]">
          Tablory requires an active internet connection for live table orders, kitchen updates,
          menu saves, and UPI payment verification. Orders and payments are never queued offline to
          prevent billing mismatches.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Button
            type="button"
            variant="brand"
            onClick={handleRetry}
            disabled={checking}
            className="w-full"
          >
            <RefreshCw className={checking ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            {checking ? "Reconnecting..." : "Try Again"}
          </Button>
        </div>

        <p className="mt-5 text-xs text-[#78716C]">
          Once your Wi-Fi or mobile data reconnects, tap Try Again to resume service.
        </p>
      </div>
    </main>
  );
}
