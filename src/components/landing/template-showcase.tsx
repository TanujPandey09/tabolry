"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { HoverCardLift, StaggerGroup, StaggerItem } from "@/components/motion/landing-motion";

type TemplateVariant = "modern" | "classic" | "minimal";

const TABS: ReadonlyArray<{ id: TemplateVariant; label: string }> = [
  { id: "modern", label: "Modern" },
  { id: "classic", label: "Classic" },
  { id: "minimal", label: "Minimal" },
];

export function TemplateShowcaseGrid({
  modern,
  classic,
  minimal,
}: {
  modern: React.ReactNode;
  classic: React.ReactNode;
  minimal: React.ReactNode;
}) {
  const [activeMobile, setActiveMobile] = React.useState<TemplateVariant>("modern");

  const activeNode =
    activeMobile === "modern" ? modern : activeMobile === "classic" ? classic : minimal;

  return (
    <div className="mt-10 sm:mt-14">
      {/* Mobile (< md): Clean interactive tab switcher so users don't scroll 1,500px of stacked phones */}
      <div className="md:hidden">
        <div
          role="tablist"
          aria-label="Menu template preview"
          className="mx-auto mb-6 grid max-w-[320px] grid-cols-3 rounded-full border border-stone-200 bg-[#FAF8F5] p-1 text-xs font-bold"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeMobile === t.id}
              onClick={() => setActiveMobile(t.id)}
              className={cn(
                "min-h-9 rounded-full px-3 py-1.5 transition-colors cursor-pointer",
                activeMobile === t.id
                  ? "bg-[#18181B] text-white shadow-xs"
                  : "text-stone-600 hover:text-[#18181B]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeMobile}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeNode}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Tablet / Desktop (md+): 3-column showcase with staggered reveal + subtle hover lift */}
      <StaggerGroup className="hidden items-end gap-6 md:grid md:grid-cols-3 lg:gap-10" stagger={0.1}>
        <StaggerItem>
          <HoverCardLift>{modern}</HoverCardLift>
        </StaggerItem>
        <StaggerItem>
          <HoverCardLift>{classic}</HoverCardLift>
        </StaggerItem>
        <StaggerItem>
          <HoverCardLift>{minimal}</HoverCardLift>
        </StaggerItem>
      </StaggerGroup>
    </div>
  );
}
