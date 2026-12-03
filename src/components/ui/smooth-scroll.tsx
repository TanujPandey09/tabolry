"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

const PUBLIC_SMOOTH_SCROLL_PATHS = new Set([
  "/",
  "/contact",
  "/privacy",
  "/cookies",
  "/terms",
  "/refund-policy",
]);

/**
 * Enables Lenis smooth scrolling strictly on public marketing pages.
 * Dynamically imports Lenis so dashboard, admin, auth, and mobile customer menu
 * routes never pay the bundle or 60fps requestAnimationFrame overhead.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const isEnabled = pathname ? PUBLIC_SMOOTH_SCROLL_PATHS.has(pathname) : false;

  React.useEffect(() => {
    if (!isEnabled || typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let cancelled = false;
    let rafId = 0;
    let lenisInstance: {
      raf: (time: number) => void;
      scrollTo: (target: HTMLElement, opts?: { offset?: number; duration?: number }) => void;
      destroy: () => void;
    } | null = null;

    function handleAnchorClick(e: MouseEvent) {
      if (!lenisInstance) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;
      const dest = document.querySelector(hash);
      if (dest instanceof HTMLElement) {
        e.preventDefault();
        lenisInstance.scrollTo(dest, { offset: -72, duration: 1.1 });
      }
    }

    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.4,
        prevent: (node) => {
          if (!(node instanceof Element)) return false;
          if (node.closest('[role="dialog"], [data-lenis-prevent]')) return true;
          return false;
        },
      });
      lenisInstance = lenis;

      function raf(time: number) {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      }
      rafId = window.requestAnimationFrame(raf);
      document.addEventListener("click", handleAnchorClick);
    });

    return () => {
      cancelled = true;
      document.removeEventListener("click", handleAnchorClick);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (lenisInstance) {
        lenisInstance.destroy();
        lenisInstance = null;
      }
      document.documentElement.classList.remove("lenis", "lenis-smooth", "lenis-stopped");
    };
  }, [isEnabled]);

  return null;
}
