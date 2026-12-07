"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DEFAULT_PAGE_SIZES = [10, 25, 50, 100] as const;

interface DataTablePaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizes?: readonly number[];
  className?: string;
}

function getVisiblePages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function DataTablePagination({
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  pageSizes = DEFAULT_PAGE_SIZES,
  className,
}: DataTablePaginationProps) {
  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(totalCount, page * pageSize);
  const visiblePages = getVisiblePages(page, Math.max(1, totalPages));

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-[var(--border)] bg-white px-4 py-3 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          Showing <strong className="text-[#18181B]">{from}</strong>–
          <strong className="text-[#18181B]">{to}</strong> of{" "}
          <strong className="text-[#18181B]">{totalCount.toLocaleString("en-IN")}</strong>
        </span>

        <label className="inline-flex items-center gap-1.5">
          <span>Rows:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2 text-xs font-semibold text-[#18181B]"
          >
            {pageSizes.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="h-8 px-2.5 text-xs"
        >
          Previous
        </Button>

        <div className="hidden items-center gap-1 sm:flex">
          {visiblePages.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-1.5 text-[#78716C]">
                …
              </span>
            ) : (
              <Button
                key={item}
                type="button"
                size="sm"
                variant={item === page ? "default" : "outline"}
                onClick={() => onPageChange(item)}
                aria-current={item === page ? "page" : undefined}
                className="h-8 min-w-8 px-2 text-xs tabular-nums"
              >
                {item}
              </Button>
            )
          )}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="h-8 px-2.5 text-xs"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
