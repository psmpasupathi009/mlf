"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import {
  balanceText,
  balanceTone,
  rupee,
} from "@/features/accounts/components/case-expense-account-card";
import type { ClientExpenseLedger } from "@/features/accounts/server/expense-ledger";

/** Client page: case expense account per case (received / spent / balance). */
export function ClientExpenseAccountCard({ clientUnitId }: { clientUnitId: string }) {
  const [ledger, setLedger] = useState<ClientExpenseLedger | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void apiFetch<{ ledger: ClientExpenseLedger }>(
      `/api/clients/${clientUnitId}/expense-ledger`
    ).then(({ ok, data }) => {
      if (cancelled) return;
      if (ok && data?.ledger) setLedger(data.ledger);
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [clientUnitId]);

  if (failed) return null;

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="shrink-0 rounded-lg bg-muted p-2.5 text-navy">
              <Receipt className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="font-medium text-navy">Case expense account</p>
              <p className="text-sm text-muted-foreground">
                Money given for case expenses vs money spent, per case.
              </p>
            </div>
          </div>
          {ledger ? (
            <p className={cn("shrink-0 text-right font-semibold", balanceTone(ledger.balance))}>
              {balanceText(ledger.balance)}
            </p>
          ) : null}
        </div>

        {!ledger ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : ledger.rows.length === 0 ? (
          <p className="rounded-lg bg-muted/40 px-3 py-4 text-center text-sm text-muted-foreground">
            No case expense money yet. Open a case to record money received or add a case expense.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border/70">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>Case</TableHead>
                  <TableHead className="text-right">Received (+)</TableHead>
                  <TableHead className="text-right">Spent (−)</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.rows.map((r) => (
                  <TableRow key={r.caseUnitId ?? "unlinked"}>
                    <TableCell className="font-medium">
                      {r.caseUnitId ? (
                        <Link
                          href={`/cases/${r.caseUnitId}`}
                          className="text-navy underline-offset-2 hover:underline"
                        >
                          {r.caseLabel}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">{r.caseLabel}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                      {rupee(r.received)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-destructive">
                      {rupee(r.spent)}
                    </TableCell>
                    <TableCell className={cn("text-right font-medium", balanceTone(r.balance))}>
                      {balanceText(r.balance)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2 bg-muted/30 hover:bg-muted/30">
                  <TableCell className="font-semibold">Total</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {rupee(ledger.received)}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {rupee(ledger.spent)}
                  </TableCell>
                  <TableCell className={cn("text-right font-semibold", balanceTone(ledger.balance))}>
                    {balanceText(ledger.balance)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
