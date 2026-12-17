import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Icon shown above the title (defaults to an inbox). */
  icon?: LucideIcon;
  /** Smaller padding for use inside cards / panels. */
  compact?: boolean;
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center animate-rise-in",
        compact
          ? "px-5 py-10"
          : "rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 sm:py-20",
        className
      )}
    >
      <div
        className={cn(
          "mb-4 flex items-center justify-center rounded-full bg-muted text-navy/70 ring-8 ring-muted/40",
          compact ? "size-10" : "size-14"
        )}
        aria-hidden
      >
        <Icon className={compact ? "size-5" : "size-6"} strokeWidth={1.75} />
      </div>
      <h2
        className={
          compact
            ? "text-sm font-medium text-foreground"
            : "text-lg font-semibold text-navy"
        }
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-1.5 max-w-md leading-relaxed text-muted-foreground",
            compact ? "text-xs" : "text-sm"
          )}
        >
          {description}
        </p>
      ) : null}
      {action ? <div className={compact ? "mt-4" : "mt-6"}>{action}</div> : null}
    </div>
  );
}
