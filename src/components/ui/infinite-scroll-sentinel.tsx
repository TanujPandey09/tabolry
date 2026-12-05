"use client";

import * as React from "react";
import { Loader2 } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export interface InfiniteScrollSentinelProps {
  hasMore: boolean;
  isLoading?: boolean;
  onLoadMore: () => void;
  loadedCount: number;
  totalCount: number;
  itemLabel?: string;
  /**
   * When true (default), renders only below `md` (`md:hidden`) so mobile uses infinite scroll
   * while desktop retains explicit numbered pagination.
   */
  mobileOnly?: boolean;
  className?: string;
}

/**
 * High-performance IntersectionObserver sentinel for seamless infinite scroll
 * with preloading rootMargin (240px) and an accessible Load More fallback button.
 */
export function InfiniteScrollSentinel({
  hasMore,
  isLoading = false,
  onLoadMore,
  loadedCount,
  totalCount,
  itemLabel = "items",
  mobileOnly = true,
  className,
}: InfiniteScrollSentinelProps) {
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = React.useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;

  React.useEffect(() => {
    if (!hasMore || isLoading) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMoreRef.current();
        }
      },
      { rootMargin: "240px 0px", threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoading, loadedCount]);

  if (totalCount === 0) return null;

  return (
    <div
      ref={sentinelRef}
      className={cn(
        "flex flex-col items-center justify-center gap-2 py-4 text-center",
        mobileOnly && "md:hidden",
        className
      )}
    >
      {hasMore ? (
        isLoading ? (
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#78716C]">
            <Loader2 className="h-4 w-4 animate-spin text-[#E15A2B]" />
            <span>Loading more {itemLabel}…</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onLoadMore}
            className="inline-flex min-h-[var(--touch-target-min)] items-center justify-center rounded-xl border border-[#E7E2DD] bg-white px-4 text-xs font-semibold text-[#18181B] active:bg-[#FAF8F5] cursor-pointer tabular-nums"
          >
            Load more ({totalCount - loadedCount} remaining)
          </button>
        )
      ) : (
        loadedCount > 15 && (
          <p className="text-xs font-medium text-[#78716C] tabular-nums">
            Showing all {totalCount} {itemLabel}
          </p>
        )
      )}
    </div>
  );
}
