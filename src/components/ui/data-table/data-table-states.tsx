"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState, TableSkeleton } from "@/components/ui/states";

export function DataTableSkeleton() {
  return <TableSkeleton />;
}

export function DataTableErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return <ErrorState message={message} onRetry={onRetry} />;
}

export function DataTableEmptyState({
  title,
  description,
  onResetFilters,
}: {
  title: string;
  description?: string;
  onResetFilters?: () => void;
}) {
  return (
    <Card>
      <CardContent className="py-12 text-center">
        <p className="text-sm font-semibold text-[#18181B]">{title}</p>
        {description && <p className="mt-1 text-xs text-[#78716C]">{description}</p>}
        {onResetFilters && (
          <div className="mt-4">
            <Button type="button" size="sm" variant="outline" onClick={onResetFilters}>
              Reset filters
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
