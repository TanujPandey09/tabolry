import * as React from "react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: React.ReactNode;
  status?: React.ReactNode;
  primaryAction?: React.ReactNode;
  secondaryActions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  status,
  primaryAction,
  secondaryActions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-3 border-b border-[#E7E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:pb-5",
        className
      )}
    >
      <div className="min-w-0 flex-1 space-y-1">
        {breadcrumb && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#78716C]">
            {breadcrumb}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="min-w-0 break-words text-[length:var(--text-app-title)] font-semibold leading-[1.2] tracking-[-0.025em] text-[#18181B] sm:tracking-[-0.03em]">
            {title}
          </h1>
          {status}
        </div>
        {description && (
          <p className="max-w-2xl text-[13px] leading-5 text-[#57534E] sm:text-sm sm:leading-6">
            {description}
          </p>
        )}
      </div>
      {(primaryAction || secondaryActions) && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end sm:gap-2.5">
          {secondaryActions}
          {primaryAction}
        </div>
      )}
    </div>
  );
}
