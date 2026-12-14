"use client";

import { Briefcase, Building2, Wallet } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  rupee,
  type ExpenseKindFilter,
  type ExpensesSummaryTotals,
} from "@/features/expenses/components/expenses-page-helpers";

export type ExpensesSummary = ExpensesSummaryTotals;

/** Total + Office + Case totals. Cards double as the Office / Case switch. */
export function ExpensesSummaryCards({
  summary,
  kind,
  onKindChange,
}: {
  summary: ExpensesSummaryTotals;
  kind: ExpenseKindFilter;
  onKindChange: (kind: ExpenseKindFilter) => void;
}) {
  const cards = [
    {
      id: "all" as const,
      label: "Total expense",
      amount: summary.totalAmount,
      count: summary.entryCount,
      icon: Wallet,
    },
    {
      id: "office" as const,
      label: "Office",
      amount: summary.officeAmount,
      count: summary.officeCount,
      icon: Building2,
    },
    {
      id: "case" as const,
      label: "Case",
      amount: summary.caseAmount,
      count: summary.caseCount,
      icon: Briefcase,
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3 sm:gap-3">
      {cards.map((c) => {
        const active = kind === c.id;
        const Icon = c.icon;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onKindChange(c.id)}
            aria-pressed={active}
            className={cn(
              "rounded-xl border bg-card p-3 text-left transition-colors sm:p-5",
              active
                ? "border-navy/40 ring-1 ring-navy/20"
                : "border-border/80 hover:border-navy/30"
            )}
          >
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Icon className="size-3.5" />
              {c.label}
            </p>
            <p className="mt-1.5 break-all text-base font-semibold tabular-nums text-navy sm:mt-2 sm:truncate sm:text-xl">
              {rupee(c.amount)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {c.count.toLocaleString("en-IN")} entr{c.count === 1 ? "y" : "ies"}
            </p>
          </button>
        );
      })}
    </div>
  );
}
