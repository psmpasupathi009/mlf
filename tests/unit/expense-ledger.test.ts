/* eslint-disable @typescript-eslint/no-explicit-any -- loose mock rows for a pretend database */
import { describe, expect, it, vi } from "vitest";

const calls: { model: string; args: any }[] = [];
const payments: any[] = [];
const expenses: any[] = [];

/** Mimics Prisma-on-MongoDB: a missing field matches `isSet: false`, never `null`. */
function matches(row: any, where: any): boolean {
  return Object.entries(where).every(([k, v]: [string, any]) => {
    if (k === "OR") return (v as any[]).some((w) => matches(row, w));
    if (v && typeof v === "object" && "in" in v) return v.in.includes(row[k]);
    if (v && typeof v === "object" && "isSet" in v) return (k in row) === v.isSet;
    if (v === null) return k in row && row[k] === null;
    return row[k] === v;
  });
}

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    cashPayment: {
      findMany: async (args: any) => {
        calls.push({ model: "cashPayment", args });
        return payments.filter((p) => matches(p, args.where));
      },
      aggregate: async (args: any) => ({
        _sum: { amount: payments.filter((p) => matches(p, args.where)).reduce((s, p) => s + p.amount, 0) },
      }),
    },
    officeExpense: {
      findMany: async (args: any) => {
        calls.push({ model: "officeExpense", args });
        return expenses.filter((e) => matches(e, args.where));
      },
    },
  },
}));

const { buildClientRows, buildLedgerEntries, expenseLedgerForCase } = await import(
  "@/features/accounts/server/expense-ledger"
);

const d = (s: string) => new Date(`${s}T10:00:00.000Z`);
const pay = (unitId: string, type: string, amount: number, date: string, status = "paid") => ({
  unitId, type, amount, status, caseUnitId: "CSE-1", paidOn: d(date), createdAt: d(date), notes: null,
});
const exp = (unitId: string, category: string, amount: number, date: string, extra: any = {}) => ({
  unitId, category, otherCategory: null, amount, caseUnitId: "CSE-1", kind: "case", voidedAt: null,
  expenseDate: d(date), createdAt: d(date), description: "", ...extra,
});

describe("case expense account", () => {
  it("received 5,000, spent 500 + 1,200 → 3,300 left, running balance in date order", async () => {
    payments.length = 0;
    expenses.length = 0;
    payments.push(pay("PAY-1", "expense_advance", 5000, "2026-12-01"));
    expenses.push(exp("EXP-2", "batta_process", 1200, "2026-12-10"));
    expenses.push(exp("EXP-1", "court_fee", 500, "2026-12-03"));

    const l = await expenseLedgerForCase("CSE-1");
    expect(l).toMatchObject({ received: 5000, spent: 1700, balance: 3300 });
    expect(l.entries.map((e) => [e.unitId, e.kind, e.runningBalance])).toEqual([
      ["PAY-1", "credit", 5000],
      ["EXP-1", "debit", 4500],
      ["EXP-2", "debit", 3300],
    ]);
    expect(l.entries[0].label).toContain("Expense advance");
    expect(l.entries[1].label).toBe("Court fee");
  });

  it("does not count lawyer's fee, pending payments, voided payments or office expenses", async () => {
    payments.length = 0;
    expenses.length = 0;
    payments.push(pay("PAY-1", "court_fee", 1000, "2026-12-01"));
    payments.push(pay("FEE-1", "advance", 20000, "2026-12-01")); // lawyer's fee
    payments.push(pay("PAY-P", "expense_advance", 700, "2026-12-02", "pending"));
    payments.push(pay("PAY-V", "expense_advance", 900, "2026-12-02", "void"));
    expenses.push(exp("EXP-1", "court_fee", 300, "2026-12-03"));
    expenses.push(exp("EXP-V", "court_fee", 999, "2026-12-03", { voidedAt: d("2026-12-04") }));
    expenses.push(exp("OFF-1", "stationery", 50, "2026-12-03", { kind: "office" }));

    const l = await expenseLedgerForCase("CSE-1");
    expect(l).toMatchObject({ received: 1000, spent: 300, balance: 700, pendingReceived: 700 });
    expect(l.entries.map((e) => e.unitId)).toEqual(["PAY-1", "EXP-1"]);
  });

  it("overspend shows negative balance (client owes)", () => {
    const entries = buildLedgerEntries(
      [{ unitId: "P", type: "expense_advance", amount: 1000, paidOn: d("2026-12-01"), createdAt: d("2026-12-01"), notes: null }],
      [{ unitId: "E", category: "court_fee", otherCategory: null, amount: 1500, expenseDate: d("2026-12-02"), createdAt: d("2026-12-02"), description: "" }]
    );
    expect(entries.at(-1)?.runningBalance).toBe(-500);
  });

  it("client view: one row per case + not-linked row + totals", () => {
    const r = buildClientRows(
      [
        { caseUnitId: "CSE-1", amount: 5000 },
        { caseUnitId: "CSE-2", amount: 1000 },
        { caseUnitId: null, amount: 200 },
      ],
      [
        { caseUnitId: "CSE-1", amount: 1700 },
        { caseUnitId: "CSE-2", amount: 1500 },
      ],
      new Map([
        ["CSE-1", "OS 98/25"],
        ["CSE-2", "CS 12/26"],
      ])
    );
    expect(r.rows).toEqual([
      { caseUnitId: "CSE-2", caseLabel: "CS 12/26", received: 1000, spent: 1500, balance: -500 },
      { caseUnitId: "CSE-1", caseLabel: "OS 98/25", received: 5000, spent: 1700, balance: 3300 },
      { caseUnitId: null, caseLabel: "Not linked to a case", received: 200, spent: 0, balance: 200 },
    ]);
    expect(r).toMatchObject({ received: 6200, spent: 3200, balance: 3000 });
  });

  it("counts new case expenses saved without a voidedAt field", async () => {
    payments.length = 0;
    expenses.length = 0;
    payments.push(pay("PAY-1", "expense_advance", 1000, "2026-12-01"));
    const fresh = exp("EXP-9", "court_fee", 400, "2026-12-02");
    delete fresh.voidedAt;
    expenses.push(fresh, exp("EXP-10", "notary", 50, "2026-12-03", { voidedAt: d("2026-12-04") }));

    const l = await expenseLedgerForCase("CSE-1");
    expect(l).toMatchObject({ received: 1000, spent: 400, balance: 600 });
  });

  it("queries only case expenses and only paid expense-money purposes", async () => {
    calls.length = 0;
    await expenseLedgerForCase("CSE-1");
    const debit = calls.find((c) => c.model === "officeExpense")!.args.where;
    const credit = calls.find((c) => c.model === "cashPayment")!.args.where;
    expect(debit).toMatchObject({ caseUnitId: "CSE-1", kind: "case" });
    expect(debit.OR).toEqual([{ voidedAt: null }, { voidedAt: { isSet: false } }]);
    expect(credit.status).toBe("paid");
    expect(credit.type.in).toContain("expense_advance");
    expect(credit.type.in).not.toContain("advance");
    expect(credit.type.in).not.toContain("full");
  });
});
