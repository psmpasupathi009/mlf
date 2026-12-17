import { cn } from "@/lib/utils/cn";

type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-md bg-muted", className)}
    />
  );
}

type PageLoadingProps = {
  className?: string;
};

/** Default portal page loading skeleton. */
export function PageLoading({ className }: PageLoadingProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading"
      className={cn(
        "mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6",
        className
      )}
    >
      <Skeleton className="h-4 w-24 bg-border" />
      <Skeleton className="h-9 w-64 max-w-full bg-border" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-xl bg-border" />
        <Skeleton className="h-28 rounded-xl bg-border" />
        <Skeleton className="h-28 rounded-xl bg-border" />
      </div>
    </div>
  );
}

const BAR_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-2/5"];

/** Placeholder rows for a <TableBody> while data loads — one bar per column. */
export function TableSkeletonRows({
  rows = 5,
  cols,
}: {
  rows?: number;
  cols: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={`sk-${r}`} aria-hidden className="border-b border-border last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-2.5 py-3.5 sm:px-3">
              <Skeleton
                className={cn("h-3.5", BAR_WIDTHS[(r + c) % BAR_WIDTHS.length])}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Placeholder cards for list / card layouts while data loads. */
export function ListSkeleton({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-label="Loading" className={cn("space-y-2", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3.5"
        >
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={cn("h-3.5", BAR_WIDTHS[i % BAR_WIDTHS.length])} />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
