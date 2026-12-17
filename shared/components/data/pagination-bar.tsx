"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type PaginationBarProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center"
    >
      <p className="text-center text-sm text-muted-foreground sm:text-left">
        {total === 0 ? (
          "No results"
        ) : (
          <>
            Showing{" "}
            <span className="font-medium text-foreground tabular-nums">
              {from}–{to}
            </span>{" "}
            of <span className="font-medium text-foreground tabular-nums">{total}</span>
          </>
        )}
      </p>
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 sm:flex-none"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft />
            <span>Previous</span>
          </Button>
          <span className="min-w-20 shrink-0 text-center text-xs text-muted-foreground tabular-nums sm:text-sm">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 sm:flex-none"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <span>Next</span>
            <ChevronRight />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
