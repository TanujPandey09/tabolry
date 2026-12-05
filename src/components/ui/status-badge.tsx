import * as React from "react";
import { cn } from "@/lib/utils";

export type SemanticStatus =
  | "PENDING"
  | "CONFIRMED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "READY"
  | "SERVED"
  | "COMPLETED"
  | "PAID"
  | "UNPAID"
  | "REFUNDED"
  | "CANCELLED"
  | "PUBLISHED"
  | "DRAFT"
  | "TRIAL"
  | "TRIALING"
  | "ACTIVE"
  | "SETTLED"
  | "CLOSED"
  | "PAID_AWAITING_CLOSE"
  | "EXPIRED";

const STATUS_MAP: Record<
  SemanticStatus,
  { label: string; dot: string; badge: string }
> = {
  PENDING: {
    label: "Pending",
    dot: "bg-[#D97706]",
    badge: "border-amber-200 bg-amber-50 text-amber-900",
  },
  CONFIRMED: {
    label: "Accepted",
    dot: "bg-[#2563EB]",
    badge: "border-blue-200 bg-blue-50 text-blue-900",
  },
  ACCEPTED: {
    label: "Accepted",
    dot: "bg-[#2563EB]",
    badge: "border-blue-200 bg-blue-50 text-blue-900",
  },
  PREPARING: {
    label: "Preparing",
    dot: "bg-[#E15A2B]",
    badge: "border-[#E15A2B]/25 bg-[#FDF0E9] text-[#C94A1E]",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for delivery",
    dot: "bg-[#E15A2B]",
    badge: "border-[#E15A2B]/25 bg-[#FDF0E9] text-[#C94A1E]",
  },
  READY: {
    label: "Ready to serve",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  SERVED: {
    label: "Served",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  COMPLETED: {
    label: "Completed",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  PAID: {
    label: "Paid",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  UNPAID: {
    label: "Unpaid",
    dot: "bg-[#D97706]",
    badge: "border-amber-200 bg-amber-50 text-amber-900",
  },
  REFUNDED: {
    label: "Refunded",
    dot: "bg-[#78716C]",
    badge: "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E]",
  },
  CANCELLED: {
    label: "Cancelled",
    dot: "bg-[#DC2626]",
    badge: "border-red-200 bg-red-50 text-red-900",
  },
  PUBLISHED: {
    label: "Published",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  DRAFT: {
    label: "Draft",
    dot: "bg-[#78716C]",
    badge: "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E]",
  },
  TRIAL: {
    label: "Free Trial",
    dot: "bg-[#E15A2B]",
    badge: "border-[#E15A2B]/25 bg-[#FDF0E9] text-[#C94A1E]",
  },
  TRIALING: {
    label: "Trialing",
    dot: "bg-[#E15A2B]",
    badge: "border-[#E15A2B]/25 bg-[#FDF0E9] text-[#C94A1E]",
  },
  ACTIVE: {
    label: "Active",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  SETTLED: {
    label: "Settled",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  CLOSED: {
    label: "Closed",
    dot: "bg-[#78716C]",
    badge: "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E]",
  },
  PAID_AWAITING_CLOSE: {
    label: "Paid · Ready to close",
    dot: "bg-[#059669]",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  EXPIRED: {
    label: "Expired",
    dot: "bg-[#DC2626]",
    badge: "border-red-200 bg-red-50 text-red-900",
  },
};

export function StatusBadge({
  status,
  label,
  prefix,
  className,
}: {
  status: string;
  label?: string;
  prefix?: string;
  className?: string;
}) {
  const key = status.toUpperCase() as SemanticStatus;
  const config = STATUS_MAP[key] ?? {
    label: status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()),
    dot: "bg-[#78716C]",
    badge: "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E]",
  };

  const text = label ?? config.label;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap",
        config.badge,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", config.dot)} aria-hidden="true" />
      <span>{prefix ? `${prefix}: ${text}` : text}</span>
    </span>
  );
}
