import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WorkSummary } from "@/features/home/components/welcome-helpers";

export function WelcomeWorkSummary({ work }: { work: WorkSummary }) {
  const tiles = [
    { label: "Total assigned", value: work.totalAssigned, href: "/tasks?tab=all" },
    { label: "Pending", value: work.pending, href: "/tasks?tab=pending&status=pending" },
    {
      label: "In progress",
      value: work.inProgress,
      href: "/tasks?tab=pending&status=in_progress",
    },
    { label: "Completed", value: work.completed, href: "/tasks?tab=completed" },
  ];

  return (
    <div className="rounded-xl border border-border/80 bg-card px-4 py-3.5 shadow-sm shadow-black/2 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ClipboardList className="size-5 text-navy" />
          <div>
            <p className="text-sm font-semibold text-navy">
              {work.scope === "office" ? "Work allotment · office" : "My work"}
            </p>
            <p className="text-xs text-muted-foreground">
              {work.overdue > 0 ? `${work.overdue} overdue` : "Nothing overdue"}
              {work.onHold > 0 ? ` · ${work.onHold} on hold` : ""}
              {work.pendingCheckoutApprovals
                ? ` · ${work.pendingCheckoutApprovals} checkout approval${work.pendingCheckoutApprovals === 1 ? "" : "s"} waiting`
                : ""}
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/tasks">Open work allotment</Link>
        </Button>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2 transition-colors hover:bg-muted/60"
          >
            <dt className="text-xs text-muted-foreground">{t.label}</dt>
            <dd className="text-xl font-semibold tabular-nums text-navy">
              {t.value}
            </dd>
          </Link>
        ))}
      </dl>
    </div>
  );
}
