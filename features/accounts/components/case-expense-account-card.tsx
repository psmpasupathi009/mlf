"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { istDisplayDate } from "@/lib/utils/ist";
import { cn } from "@/lib/utils/cn";
import { PaymentFormDialog } from "@/features/accounts/components/payment-form-dialog";
import { ExpenseFormDialog } from "@/features/expenses/components/expense-form-dialog";
import type { CaseExpenseLedger } from "@/features/accounts/server/expense-ledger";

const INITIAL_ROWS = 10;

export function rupee(n: number) {
  return `₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/** "₹3,300 left" / "Client owes ₹500" / "Settled". */
export function balanceText(balance: number) {
  if (balance > 0) return `${rupee(balance)} left`;
  if (balance < 0) return `Client owes ${rupee(balance)}`;
  return "Settled";
}

export function balanceTone(balance: number) {
  return balance < 0 ? "text-destructive" : balance > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground";
}

/**
 * Case page: money the client gave for this case's expenses (credit) vs money
 * the office spent on the case (debit). Office expenses and lawyer's fees are
 * never included.
 */
export function CaseExpenseAccountCard({
  caseUnitId,
  caseLabel,
  clientUnitId,
  canRecordMoney,
  canAddExpense,
}: {
  caseUnitId: string;
  caseLabel: string;
  clientUnitId: string;
  canRecordMoney: boolean;
  canAddExpense: boolean;
}) {
  const [ledger, setLedger] = useState<CaseExpenseLedger | null>(null);
  const [failed, setFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [moneyOpen, setMoneyOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);

  const load = useCallback(async () => {
    const { ok, data } = await apiFetch<{ ledger: CaseExpenseLedger }>(
      `/api/cases/${caseUnitId}/expense-ledger`
    );
    if (ok && data?.ledger) {
      setLedger(data.ledger);
      setFailed(false);
    } else {
      setFailed(true);
    }
  }, [caseUnitId]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  if (failed) return null;

  // Newest first on screen; running balance was computed oldest → newest.
  const entries = ledger ? [...ledger.entries].reverse() : [];
  const visible = showAll ? entries : entries.slice(0, INITIAL_ROWS);

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-muted p-2.5 text-navy">
              <Receipt className="size-4" />
            </span>
            <div>
              <p className="font-medium text-navy">Case expense account</p>
              <p className="text-sm text-muted-foreground">
                Money from the client for this case vs money spent on it. Fees and office
                expenses are not included.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canRecordMoney ? (
              <Button type="button" size="sm" variant="outline" onClick={() => setMoneyOpen(true)}>
                <ArrowDownLeft className="size-4" />
                Money received
              </Button>
            ) : null}
            {canAddExpense ? (
              <Button type="button" size="sm" onClick={() => setExpenseOpen(true)}>
                <Plus className="size-4" />
                Add case expense
              </Button>
            ) : null}
          </div>
        </div>

        {/* Received · Spent · Balance */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl border border-border/80 p-3 sm:block">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Received (+)</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 sm:text-lg">
              {ledger ? rupee(ledger.received) : "…"}
            </p>
          </div>
          <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl border border-border/80 p-3 sm:block">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Spent (−)</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-destructive sm:text-lg">
              {ledger ? rupee(ledger.spent) : "…"}
            </p>
          </div>
          <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl border border-navy/30 p-3 ring-1 ring-navy/10 sm:block">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Balance</p>
            <p
              className={cn(
                "mt-1 break-words text-base font-semibold tabular-nums sm:text-lg",
                ledger ? balanceTone(ledger.balance) : ""
              )}
            >
              {ledger ? balanceText(ledger.balance) : "…"}
            </p>
          </div>
        </div>

        {ledger && ledger.pendingReceived > 0 ? (
          <p className="text-xs text-muted-foreground">
            + {rupee(ledger.pendingReceived)} marked pending in Accounts — counted once paid.
          </p>
        ) : null}

        {/* Ledger */}
        {ledger && entries.length === 0 ? (
          <p className="rounded-lg bg-muted/40 px-3 py-4 text-center text-sm text-muted-foreground">
            No entries yet. Record money received from the client, or add a case expense.
          </p>
        ) : null}

        {entries.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-border/70">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-28">Date</TableHead>
                  <TableHead>Entry</TableHead>
                  <TableHead className="text-right">Received (+)</TableHead>
                  <TableHead className="text-right">Spent (−)</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((e) => (
                  <TableRow key={`${e.kind}-${e.unitId}`}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {istDisplayDate(new Date(e.date))}
                    </TableCell>
                    <TableCell className="max-w-72">
                      <p className="flex items-center gap-1.5 truncate font-medium text-navy">
                        {e.kind === "credit" ? (
                          <ArrowDownLeft className="size-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <ArrowUpRight className="size-3.5 shrink-0 text-destructive" />
                        )}
                        <span className="truncate">{e.label}</span>
                      </p>
                      {e.note ? (
                        <p className="truncate text-xs text-muted-foreground">{e.note}</p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                      {e.kind === "credit" ? rupee(e.amount) : ""}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-destructive">
                      {e.kind === "debit" ? rupee(e.amount) : ""}
                    </TableCell>
                    <TableCell
                      className={cn("text-right font-medium tabular-nums", balanceTone(e.runningBalance))}
                    >
                      {e.runningBalance < 0 ? "−" : ""}
                      {rupee(e.runningBalance)}
                    </TableCell>
                  </TableRow>
                ))}
                {ledger ? (
                  <TableRow className="border-t-2 bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={2} className="font-semibold">
                      Total
                    </TableCell>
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
                ) : null}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          {entries.length > INITIAL_ROWS ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
              {showAll ? "Show latest only" : `Show all ${entries.length} entries`}
            </Button>
          ) : (
            <span />
          )}
          <Link
            href={`/expenses?kind=case`}
            className="text-muted-foreground underline-offset-2 hover:text-navy hover:underline"
          >
            All case expenses
          </Link>
        </div>
      </CardContent>

      {canRecordMoney ? (
        <PaymentFormDialog
          open={moneyOpen}
          onOpenChange={setMoneyOpen}
          defaultClientUnitId={clientUnitId}
          defaultCaseUnitId={caseUnitId}
          defaultType="expense_advance"
          onSaved={() => void load()}
        />
      ) : null}
      {canAddExpense ? (
        <ExpenseFormDialog
          open={expenseOpen}
          onOpenChange={setExpenseOpen}
          onSaved={() => void load()}
          defaultCase={{ unitId: caseUnitId, label: caseLabel }}
        />
      ) : null}
    </Card>
  );
}
