"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface AuthBrandLoaderProps {
  title?: string;
  description?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Calm hospitality concierge transition loader (no spinning wheel or neon glow).
 * Used on /login, /register, /forgot-password, /reset-password, /onboarding, and sign-out.
 */
export function AuthBrandLoader({
  title = "Opening your dining floor",
  description = "Syncing tables, menu, and live service...",
  compact = false,
  className,
}: AuthBrandLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "relative flex flex-col items-center justify-center px-4",
        compact ? "py-10" : "min-h-[100dvh] bg-[#FAF8F5]",
        className
      )}
    >
      <div className="relative z-10 flex w-full max-w-[360px] flex-col items-center overflow-hidden rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white px-8 py-9 text-center shadow-[0_12px_36px_-16px_rgba(24,24,27,0.14)]">
        {/* Clean Framed Tablory Emblem */}
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[8px] border border-[#E7E2DD] bg-[#FAF8F5] shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/favicon.png"
            alt="Tablory"
            className="h-full w-full object-cover scale-105"
          />
        </div>

        {/* Subtle Brand Eyebrow */}
        <p className="mt-4 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#78716C]">
          Tablory Hospitality
        </p>

        {/* Refined Lora Serif Hospitality Headline */}
        <h2 className="mt-2 font-serif text-[21px] font-medium leading-snug tracking-[-0.01em] text-[#18181B]">
          {title}
        </h2>

        {/* Calm Supporting Micro-Copy */}
        <p className="mt-1.5 max-w-[260px] text-[13px] leading-relaxed text-[#57534E]">
          {description}
        </p>

        {/* Single Weighted Hairline Progress Rail */}
        <div className="mt-7 h-[2px] w-full overflow-hidden rounded-full bg-[#EFEAE4]">
          <div className="auth-progress-bar h-full w-2/5 rounded-full bg-[#E15A2B]" />
        </div>
      </div>
    </div>
  );
}

interface AuthTransitionOverlayProps {
  open: boolean;
  title: string;
  description?: string;
}

/**
 * Full-screen warm alabaster foyer overlay shown only during real
 * Sign-In, Sign-Up, Password Reset, and Sign-Out transitions.
 */
export function AuthTransitionOverlay({
  open,
  title,
  description = "Just a moment...",
}: AuthTransitionOverlayProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#FAF8F5]/92 backdrop-blur-sm animate-in fade-in duration-150">
      <AuthBrandLoader
        title={title}
        description={description}
        compact
        className="w-full"
      />
    </div>
  );
}
