import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  ACTUALS_PURPOSES,
  PAYMENT_PURPOSE_LABELS,
  type PaymentPurpose,
} from "@/features/accounts/lib/payment-purposes";
import { categoryLabel } from "@/features/expenses/server/serialize";

/**
 * Case expense account — CASE expenses only (office expenses never appear).
 *
 *   CREDIT (+)  money the client gave for expenses: paid CashPayment with an
 *               "actuals" purpose (expense advance, court fee, stamp, …)
 *   DEBIT  (−)  money the office spent on the case: OfficeExpense kind="case"
 *   BALANCE     credit − debit  (> 0 = money left, < 0 = client owes)
 *
 * Lawyer's fee payments (advance / partial / full / consultation) are never
 * counted here.
 */

export type LedgerEntry = {
  date: string;
  kind: "credit" | "debit";
  /** CashPayment or OfficeExpense unitId. */
  unitId: string;
  label: string;
  note: string | null;
  amount: number;
  runningBalance: number;
};

export type CaseExpenseLedger = {
  caseUnitId: string;
  received: number;
  spent: number;
  balance: number;
  /** Payments marked pending — not counted until paid. */
  pendingReceived: number;
  entries: LedgerEntry[];
};

export type ClientLedgerRow = {
  /** null = client money not linked to a case. */
  caseUnitId: string | null;
  caseLabel: string;
  received: number;
  spent: number;
  balance: number;
};

export type ClientExpenseLedger = {
  clientUnitId: string;
  rows: ClientLedgerRow[];
  received: number;
  spent: number;
  balance: number;
};

const ACTUALS = [...ACTUALS_PURPOSES] as PaymentPurpose[];

/** Credits: paid (voiding sets status "void"), actuals purpose. */
const creditWhere = { status: "paid" as const, type: { in: ACTUALS } };
/** Debits counted in the account: case expenses, not voided. */
const debitWhere: Prisma.OfficeExpenseWhereInput = {
  kind: "case",
  // Missing voidedAt (never voided) must count — `null` alone misses it on MongoDB.
  OR: [{ voidedAt: null }, { voidedAt: { isSet: false } }],
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

type RawCredit = {
  unitId: string;
  type: string;
  amount: number;
  paidOn: Date | null;
  createdAt: Date;
  notes: string | null;
};
type RawDebit = {
  unitId: string;
  category: string;
  otherCategory: string | null;
  amount: number;
  expenseDate: Date;
  createdAt: Date;
  description: string;
};

/** Merge credits + debits by date and compute the running balance. Pure. */
export function buildLedgerEntries(credits: RawCredit[], debits: RawDebit[]): LedgerEntry[] {
  const items = [
    ...credits.map((c) => ({
      at: (c.paidOn ?? c.createdAt).getTime(),
      tie: c.createdAt.getTime(),
      kind: "credit" as const,
      unitId: c.unitId,
      label: `${PAYMENT_PURPOSE_LABELS[c.type as PaymentPurpose] ?? c.type} — received from client`,
      note: c.notes,
      amount: c.amount,
    })),
    ...debits.map((d) => {
      const label = categoryLabel(d.category, d.otherCategory);
      return {
        at: d.expenseDate.getTime(),
        tie: d.createdAt.getTime(),
        kind: "debit" as const,
        unitId: d.unitId,
        label,
        note: d.description && d.description !== label ? d.description : null,
        amount: d.amount,
      };
    }),
  ].sort((a, b) => a.at - b.at || a.tie - b.tie);

  let running = 0;
  return items.map((i) => {
    running = round2(running + (i.kind === "credit" ? i.amount : -i.amount));
    return {
      date: new Date(i.at).toISOString(),
      kind: i.kind,
      unitId: i.unitId,
      label: i.label,
      note: i.note,
      amount: i.amount,
      runningBalance: running,
    };
  });
}

export async function expenseLedgerForCase(caseUnitId: string): Promise<CaseExpenseLedger> {
  const [credits, debits, pending] = await Promise.all([
    prisma.cashPayment.findMany({
      where: { caseUnitId, ...creditWhere },
      select: { unitId: true, type: true, amount: true, paidOn: true, createdAt: true, notes: true },
    }),
    prisma.officeExpense.findMany({
      where: { caseUnitId, ...debitWhere },
      select: {
        unitId: true,
        category: true,
        otherCategory: true,
        amount: true,
        expenseDate: true,
        createdAt: true,
        description: true,
      },
    }),
    prisma.cashPayment.aggregate({
      where: { caseUnitId, status: "pending" as const, type: { in: ACTUALS } },
      _sum: { amount: true },
    }),
  ]);

  const entries = buildLedgerEntries(credits, debits);
  const received = round2(credits.reduce((s, c) => s + c.amount, 0));
  const spent = round2(debits.reduce((s, d) => s + d.amount, 0));
  return {
    caseUnitId,
    received,
    spent,
    balance: round2(received - spent),
    pendingReceived: pending._sum.amount ?? 0,
    entries,
  };
}

/** Pure: per-case rows + totals from grouped sums. */
export function buildClientRows(
  creditSums: { caseUnitId: string | null; amount: number }[],
  debitSums: { caseUnitId: string | null; amount: number }[],
  caseLabels: Map<string, string>
): Omit<ClientExpenseLedger, "clientUnitId"> {
  const byCase = new Map<string | null, { received: number; spent: number }>();
  const bucket = (id: string | null) => {
    if (!byCase.has(id)) byCase.set(id, { received: 0, spent: 0 });
    return byCase.get(id)!;
  };
  for (const c of creditSums) bucket(c.caseUnitId).received += c.amount;
  for (const d of debitSums) if (d.caseUnitId) bucket(d.caseUnitId).spent += d.amount;

  const rows: ClientLedgerRow[] = [...byCase.entries()]
    .map(([caseUnitId, v]) => ({
      caseUnitId,
      caseLabel: caseUnitId ? caseLabels.get(caseUnitId) ?? caseUnitId : "Not linked to a case",
      received: round2(v.received),
      spent: round2(v.spent),
      balance: round2(v.received - v.spent),
    }))
    // cases first (by label), the "not linked" row last
    .sort((a, b) =>
      a.caseUnitId === null ? 1 : b.caseUnitId === null ? -1 : a.caseLabel.localeCompare(b.caseLabel)
    );

  const received = round2(rows.reduce((s, r) => s + r.received, 0));
  const spent = round2(rows.reduce((s, r) => s + r.spent, 0));
  return { rows, received, spent, balance: round2(received - spent) };
}

export async function expenseLedgerForClient(clientUnitId: string): Promise<ClientExpenseLedger> {
  const [creditGroups, debitGroups] = await Promise.all([
    prisma.cashPayment.groupBy({
      by: ["caseUnitId"],
      where: { clientUnitId, ...creditWhere },
      _sum: { amount: true },
    }),
    prisma.officeExpense.groupBy({
      by: ["caseUnitId"],
      where: { clientUnitId, ...debitWhere },
      _sum: { amount: true },
    }),
  ]);

  const caseIds = [
    ...new Set(
      [...creditGroups, ...debitGroups]
        .map((g) => g.caseUnitId)
        .filter((id): id is string => Boolean(id))
    ),
  ];
  const cases = caseIds.length
    ? await prisma.case.findMany({
        where: { unitId: { in: caseIds } },
        select: { unitId: true, caseType: true, caseNumber: true },
      })
    : [];
  const labels = new Map(
    cases.map((c) => [c.unitId, [c.caseType, c.caseNumber].filter(Boolean).join(" ") || c.unitId])
  );

  return {
    clientUnitId,
    ...buildClientRows(
      creditGroups.map((g) => ({ caseUnitId: g.caseUnitId, amount: g._sum.amount ?? 0 })),
      debitGroups.map((g) => ({ caseUnitId: g.caseUnitId, amount: g._sum.amount ?? 0 })),
      labels
    ),
  };
}
