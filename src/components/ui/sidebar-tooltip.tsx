"use client";

import * as React from "react";
import { createPortal } from "react-dom";

interface SidebarTooltipProps {
  enabled: boolean;
  label: string;
  secondary?: string;
  shortcut?: string;
  children: React.ReactElement;
}

/**
 * Portaled right-anchored tooltip for collapsed sidebar icon-rail items.
 * Portaling to document.body guarantees tooltips are never clipped by
 * scrollable sidebar containers (overflow-y-auto).
 */
export function SidebarTooltip({
  enabled,
  label,
  secondary,
  shortcut,
  children,
}: SidebarTooltipProps) {
  const [visible, setVisible] = React.useState(false);
  const [coords, setCoords] = React.useState<{ top: number; left: number } | null>(null);
  const triggerRef = React.useRef<HTMLDivElement>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const show = React.useCallback(
    (immediate = false) => {
      if (!enabled) return;
      clearTimer();
      const openNow = () => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setCoords({
          top: rect.top + rect.height / 2,
          left: rect.right + 10,
        });
        setVisible(true);
      };
      if (immediate) openNow();
      else timerRef.current = setTimeout(openNow, 180);
    },
    [enabled, clearTimer]
  );

  const hide = React.useCallback(() => {
    clearTimer();
    setVisible(false);
  }, [clearTimer]);

  React.useEffect(() => {
    if (!enabled) hide();
    return clearTimer;
  }, [enabled, hide, clearTimer]);

  if (!enabled) {
    return children;
  }

  return (
    <div
      ref={triggerRef}
      onMouseEnter={() => show(false)}
      onMouseLeave={hide}
      onFocus={() => show(true)}
      onBlur={hide}
      onClick={hide}
      className="flex w-full justify-center"
    >
      {children}
      {visible &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className="pointer-events-none fixed z-[90] -translate-y-1/2 flex items-center gap-2 whitespace-nowrap rounded-[6px] bg-[#18181B] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg shadow-stone-900/20"
          >
            <span
              aria-hidden="true"
              className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#18181B]"
            />
            <span>{label}</span>
            {secondary && (
              <span className="rounded bg-[#E15A2B] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                {secondary}
              </span>
            )}
            {shortcut && (
              <kbd className="rounded border border-white/15 bg-white/10 px-1 py-0.5 font-mono text-[10px] text-stone-300">
                {shortcut}
              </kbd>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
