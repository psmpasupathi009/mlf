import { describe, expect, it } from "vitest";
import {
  categoriesForKind,
  isCategoryForKind,
  normalizeExpenseKind,
} from "@/features/expenses/lib/categories";
import { createExpenseFieldsSchema } from "@/lib/validations/expenses.schema";
import { buildExpensesSummaryWhere, buildExpensesWhere, kindWhere } from "@/features/expenses/server/filters";

const base = {
  expenseDate: "2026-12-14",
  description: "Court fee stamp",
  amount: "500",
  paymentMode: "cash",
};

describe("expense kinds", () => {
  it("office and case have their own categories", () => {
    expect(categoriesForKind("case")).toContain("court_fee");
    expect(categoriesForKind("office")).not.toContain("court_fee");
    expect(isCategoryForKind("office", "stationery")).toBe(true);
    expect(isCategoryForKind("case", "stationery")).toBe(false);
  });

  it("old rows without kind count as office", () => {
    expect(normalizeExpenseKind(null)).toBe("office");
    expect(normalizeExpenseKind(undefined)).toBe("office");
    expect(normalizeExpenseKind("case")).toBe("case");
  });

  it("missing kind defaults to office (old clients)", () => {
    const r = createExpenseFieldsSchema.safeParse({ ...base, category: "stationery" });
    expect(r.success && r.data.kind).toBe("office");
  });

  it("case expense needs a case", () => {
    const r = createExpenseFieldsSchema.safeParse({ ...base, category: "court_fee", kind: "case" });
    expect(r.success).toBe(false);
  });

  it("case expense with case and case category is valid", () => {
    const r = createExpenseFieldsSchema.safeParse({
      ...base,
      category: "court_fee",
      kind: "case",
      caseUnitId: "MLF-00001",
    });
    expect(r.success).toBe(true);
  });

  it("office category under case is rejected", () => {
    const r = createExpenseFieldsSchema.safeParse({
      ...base,
      category: "stationery",
      kind: "case",
      caseUnitId: "MLF-00001",
    });
    expect(r.success).toBe(false);
  });

  it("office filter includes rows with no kind", () => {
    expect(kindWhere("office")).toEqual({
      OR: [{ kind: "office" }, { kind: { isSet: false } }, { kind: null }],
    });
    expect(kindWhere("all")).toBeNull();
  });

  it("summary ignores the Office/Case switch", () => {
    expect(buildExpensesSummaryWhere({ kind: "case" })).toEqual(
      buildExpensesWhere({ kind: "all", status: "active" })
    );
  });
});
