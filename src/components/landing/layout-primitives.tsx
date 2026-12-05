import * as React from "react";
import { cn } from "@/lib/utils";

export const CONTAINER_CLASS = "mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8";
export const SECTION_PADDING_CLASS = "py-20 sm:py-24 lg:py-28";
export const SECTION_HEADING_CLASS =
  "text-[2.25rem] font-semibold leading-[1.06] tracking-[-0.04em] text-[#18181B] sm:text-[2.75rem] lg:text-[3rem]";

export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn(CONTAINER_CLASS, className)}>{children}</div>;
}

export function Section({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("scroll-mt-20", SECTION_PADDING_CLASS, className)}>
      {children}
    </section>
  );
}

export function SectionHeading({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <h2 className={cn(SECTION_HEADING_CLASS, className)}>{children}</h2>;
}
