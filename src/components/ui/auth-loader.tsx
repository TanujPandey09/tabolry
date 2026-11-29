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
 * Modern branded authentication & session transition loader (non-skeleton).
 * Used on /login, /register, /forgot-password, /reset-password, /onboarding, and sign-out.
 */
export function AuthBrandLoader({
  title = "Preparing your workspace",
  description = "Securing your Tablory session...",
  compact = false,
  className,
}: AuthBrandLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "relative flex flex-col items-center justify-center px-4",
        compact ? "py-14" : "min-h-[100dvh] bg-[#FAF8F5]",
        className
      )}
    >
      {/* Soft brand radial ambient glow */}
      {!compact && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 rounded-full bg-gradient-to-tr from-[#E15A2B]/14 via-amber-400/10 to-transparent blur-3xl"
        />
      )}

      <div className="relative z-10 flex w-full max-w-[330px] flex-col items-center rounded-3xl border border-stone-200/85 bg-white/95 px-8 py-9 text-center shadow-xl shadow-stone-900/[0.04] backdrop-blur-xl">
        {/* Precision Dual-Ring Orbital Emblem */}
        <div className="relative flex h-18 w-18 items-center justify-center">
          {/* Outer subtle track */}
          <div className="absolute inset-0 rounded-full border-2 border-stone-100" />
          {/* Smooth brand sweeping arc */}
          <div
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#E15A2B] border-r-amber-500/70 animate-spin"
            style={{ animationDuration: "1.05s" }}
          />
          {/* Inner breathing halo */}
          <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#E15A2B]/10 to-amber-500/10 animate-pulse" />
          {/* Tablory app mark */}
          <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200/80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/favicon.png"
              alt="Tablory"
              className="h-full w-full object-cover scale-110"
            />
          </div>
        </div>

        {/* Brand Wordmark */}
        <p className="mt-4 text-sm font-extrabold tracking-tight text-stone-950">
          Tabl<span className="text-[#E15A2B]">ory</span>
        </p>

        {/* Live Action Copy */}
        <h2 className="mt-2 text-base font-bold tracking-tight text-stone-900">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-stone-500">
          {description}
        </p>

        {/* Precision Indeterminate Progress Rail */}
        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-stone-100">
          <div className="auth-progress-bar h-full w-1/2 rounded-full bg-gradient-to-r from-[#E15A2B] via-[#F59E0B] to-[#E15A2B]" />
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
 * Full-screen frosted glass overlay shown during active Sign-In, Sign-Up,
 * Password Reset, and Sign-Out transitions.
 */
export function AuthTransitionOverlay({
  open,
  title,
  description = "Just a moment...",
}: AuthTransitionOverlayProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#FAF8F5]/85 backdrop-blur-md animate-in fade-in duration-150">
      <AuthBrandLoader
        title={title}
        description={description}
        compact
        className="w-full"
      />
    </div>
  );
}
