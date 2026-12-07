"use client";

import * as React from "react";
import { Download, RefreshCw, Search } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DataTableToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  exportHref?: string;
  exportLabel?: string;
  className?: string;
}

export function DataTableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
  onRefresh,
  refreshing = false,
  exportHref,
  exportLabel = "Export CSV",
  className,
}: DataTableToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between",
        className
      )}
    >
      <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9"
          />
        </div>
        {filters}
      </div>

      {(onRefresh || exportHref) && (
        <div className="flex shrink-0 items-center gap-2 self-end xl:self-auto">
          {onRefresh && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh list"
              className="h-10 px-3"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              <span>Refresh</span>
            </Button>
          )}
          {exportHref && (
            <Button size="sm" variant="outline" asChild className="h-10 px-3">
              <a href={exportHref}>
                <Download className="h-3.5 w-3.5" />
                {exportLabel}
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
