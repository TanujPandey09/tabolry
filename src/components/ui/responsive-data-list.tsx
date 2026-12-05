import * as React from "react";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface ResponsiveColumn<T> {
  id: string;
  header: React.ReactNode;
  cell: (item: T) => React.ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  mobileLabel?: string;
  hideInMobileFallback?: boolean;
}

export interface ResponsiveDataListProps<T> {
  data: T[];
  columns: ResponsiveColumn<T>[];
  keyExtractor: (item: T, index: number) => string;
  renderMobileCard?: (item: T, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
  desktopBreakpoint?: "md" | "lg";
  onRowClick?: (item: T) => void;
  className?: string;
  mobileListClassName?: string;
  tableWrapperClassName?: string;
}

/**
 * Shared responsive data display primitive:
 * renders touch-friendly stacked cards on narrow viewports and a semantic data table on wider viewports.
 */
export function ResponsiveDataList<T>({
  data,
  columns,
  keyExtractor,
  renderMobileCard,
  emptyState,
  desktopBreakpoint = "md",
  onRowClick,
  className,
  mobileListClassName,
  tableWrapperClassName,
}: ResponsiveDataListProps<T>) {
  if (data.length === 0 && emptyState) {
    return <div className={cn("min-w-0", className)}>{emptyState}</div>;
  }

  const mobileVisibility = desktopBreakpoint === "lg" ? "lg:hidden" : "md:hidden";
  const desktopVisibility =
    desktopBreakpoint === "lg" ? "hidden lg:block" : "hidden md:block";

  return (
    <div className={cn("min-w-0 max-w-full", className)}>
      {/* Mobile / Narrow Card Stack */}
      <div className={cn(mobileVisibility, "space-y-3", mobileListClassName)}>
        {data.map((item, idx) => {
          const key = keyExtractor(item, idx);
          if (renderMobileCard) {
            return <React.Fragment key={key}>{renderMobileCard(item, idx)}</React.Fragment>;
          }

          const visibleCols = columns.filter((col) => !col.hideInMobileFallback);
          return (
            <div
              key={key}
              onClick={onRowClick ? () => onRowClick(item) : undefined}
              className={cn(
                "min-w-0 rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white p-4 shadow-2xs",
                onRowClick && "cursor-pointer active:scale-[0.99] transition-transform"
              )}
            >
              <dl className="space-y-2">
                {visibleCols.map((col) => (
                  <div
                    key={col.id}
                    className="flex min-w-0 items-start justify-between gap-3 text-sm"
                  >
                    <dt className="shrink-0 text-xs font-medium text-[#78716C]">
                      {col.mobileLabel ?? col.header}
                    </dt>
                    <dd className="min-w-0 text-right font-medium text-[#18181B] break-words">
                      {col.cell(item)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>

      {/* Desktop / Tablet Data Table */}
      <div
        className={cn(
          desktopVisibility,
          "min-w-0 overflow-hidden rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white",
          tableWrapperClassName
        )}
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-[#FAF8F5] hover:bg-[#FAF8F5]">
              {columns.map((col) => (
                <TableHead key={col.id} className={col.headerClassName}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item, idx) => (
              <TableRow
                key={keyExtractor(item, idx)}
                onClick={onRowClick ? () => onRowClick(item) : undefined}
                className={onRowClick ? "cursor-pointer" : undefined}
              >
                {columns.map((col) => (
                  <TableCell key={col.id} className={col.cellClassName}>
                    {col.cell(item)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
