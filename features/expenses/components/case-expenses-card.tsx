"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/api/client";
import { istDisplayDate } from "@/lib/utils/ist";
import { ExpenseFormDialog } from "@/features/expenses/components/expense-form-dialog";
import {
  rupee,
  type ExpenseRow,
  type ListResponse,
} from "@/features/expenses/components/expenses-page-helpers";

/** Case page: money the office spent on this case (record only). */
export function CaseExpensesCard({
  caseUnitId,
  caseLabel,
  canCreate,
}: {
  caseUnitId: string;
  caseLabel: string;
  canCreate: boolean;
}) {
  const [rows, setRows] = useState<ExpenseRow[]>([]);
  const [total, setTotal] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      kind: "case",
      caseUnitId,
      page: "1",
      pageSize: "5",
    });
    const { ok, data } = await apiFetch<ListResponse>(`/api/expenses?${params.toString()}`);
    setLoading(false);
    if (!ok || !data) return;
    const res = data as unknown as ListResponse;
    setRows(res.data ?? []);
    setTotal(res.summary?.caseAmount ?? 0);
    setCount(res.summary?.caseCount ?? 0);
  }, [caseUnitId]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-muted p-2.5 text-navy">
              <Receipt className="size-4" />
            </span>
            <div>
              <p className="font-medium text-navy">Case expenses</p>
              <p className="text-sm text-muted-foreground">
                {loading
                  ? "Loading…"
                  : `${rupee(total)} spent · ${count} entr${count === 1 ? "y" : "ies"}`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canCreate ? (
              <Button type="button" size="sm" onClick={() => setFormOpen(true)}>
                <Plus className="size-4" />
                Add case expense
              </Button>
            ) : null}
            <Button asChild type="button" variant="outline" size="sm">
              <Link href={`/expenses?kind=case`}>All case expenses</Link>
            </Button>
          </div>
        </div>
        {rows.length > 0 ? (
          <ul className="divide-y divide-border/70 rounded-lg border border-border/70">
            {rows.map((e) => (
              <li key={e.unitId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy">{e.categoryLabel}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {istDisplayDate(new Date(e.expenseDate))} · {e.description}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-navy">
                  {rupee(e.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
      {canCreate ? (
        <ExpenseFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          onSaved={load}
          defaultCase={{ unitId: caseUnitId, label: caseLabel }}
        />
      ) : null}
    </Card>
  );
}
