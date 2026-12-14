"use client";

import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import { istDateKey } from "@/lib/utils/ist";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
  shortDay,
} from "@/features/tasks/components/task-badges";

const SHOW = 5;

type ListResponse = {
  data: OfficeTaskSummary[];
  meta: { total: number };
};

/**
 * "Your work" — the logged-in person's open work, shown separately above the
 * office-wide list. Soonest due first.
 */
export function MyWorkCard({
  refreshKey,
  onOpen,
  onShowAll,
}: {
  /** Bump to reload (e.g. after the main list changes). */
  refreshKey: number;
  onOpen: (task: OfficeTaskSummary) => void;
  onShowAll: () => void;
}) {
  const [rows, setRows] = useState<OfficeTaskSummary[] | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void apiFetch<ListResponse>(
      `/api/tasks?mine=1&tab=pending&sort=due&page=1&pageSize=${SHOW}`
    ).then(({ ok, data }) => {
      if (cancelled || !ok) return;
      const body = data as unknown as ListResponse;
      setRows(body.data ?? []);
      setTotal(body.meta?.total ?? 0);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (rows === null) return null;

  const todayKey = istDateKey();
  const isOverdue = (t: OfficeTaskSummary) => {
    const key = t.dueDateKey ?? t.workDateKey;
    return Boolean(key && key < todayKey);
  };

  return (
    <Card className="border-navy/20">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-medium text-navy">
            <UserRound className="size-4" />
            Your work
            <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs font-semibold tabular-nums">
              {total} open
            </span>
          </p>
          {total > SHOW ? (
            <button
              type="button"
              onClick={onShowAll}
              className="text-sm font-medium text-navy underline-offset-2 hover:underline"
            >
              See all {total}
            </button>
          ) : null}
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open work assigned to you.</p>
        ) : (
          <ul className="divide-y divide-border/70 rounded-lg border border-border/70">
            {rows.map((t) => {
              const due = t.dueDateKey ?? t.workDateKey;
              return (
                <li key={t.unitId}>
                  <button
                    type="button"
                    onClick={() => onOpen(t)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-muted/40"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-navy">{t.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {t.createdByName ? `From ${t.createdByName}` : t.unitId}
                        {t.caseNumber ? ` · ${t.caseNumber}` : ""}
                      </span>
                    </span>
                    {due ? (
                      <span
                        className={cn(
                          "shrink-0 text-xs tabular-nums",
                          isOverdue(t) ? "font-semibold text-destructive" : "text-muted-foreground"
                        )}
                      >
                        {isOverdue(t) ? "Overdue · " : "Due "}
                        {shortDay(due)}
                      </span>
                    ) : null}
                    <span className="hidden shrink-0 sm:inline">
                      <TaskPriorityBadge priority={t.priority} />
                    </span>
                    <TaskStatusBadge status={t.status} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
