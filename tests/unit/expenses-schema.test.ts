import { describe, expect, it } from "vitest";
import {
  createExpenseFieldsSchema,
  updateExpenseSchema,
  voidExpenseSchema,
} from "@/lib/validations/expenses.schema";
import {
  EXPENSE_CATEGORIES,
  categoriesForKind,
} from "@/features/expenses/lib/categories";

describe("createExpenseFieldsSchema", () => {
  const base = {
    expenseDate: "2026-08-08",
    category: "stationery",
    vendor: "Local store",
    description: "A4 paper ream",
    amount: "250",
    paymentMode: "upi",
  };

  it("accepts a full valid create payload", () => {
    const parsed = createExpenseFieldsSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.amount).toBe(250);
      expect(parsed.data.paymentMode).toBe("upi");
      expect(parsed.data.expenseDate).toBeInstanceOf(Date);
    }
  });

  it("defaults empty payment mode to cash", () => {
    const parsed = createExpenseFieldsSchema.safeParse({
      ...base,
      paymentMode: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.paymentMode).toBe("cash");
  });

  it("rejects zero or negative amount", () => {
    expect(
      createExpenseFieldsSchema.safeParse({ ...base, amount: "0" }).success
    ).toBe(false);
    expect(
      createExpenseFieldsSchema.safeParse({ ...base, amount: "-10" }).success
    ).toBe(false);
  });

  it("note (description) is optional", () => {
    expect(
      createExpenseFieldsSchema.safeParse({ ...base, description: "  " })
        .success
    ).toBe(true);
  });

  it("accepts every category for its own kind (office / case)", () => {
    for (const kind of ["office", "case"] as const) {
      for (const category of categoriesForKind(kind)) {
        const parsed = createExpenseFieldsSchema.safeParse({
          ...base,
          kind,
          ...(kind === "case" ? { caseUnitId: "CSE-00001" } : {}),
          category,
          ...(category === "others" ? { otherCategory: "Courier" } : {}),
        });
        expect(parsed.success, `${kind}:${category}`).toBe(true);
      }
    }
    // every category belongs to at least one kind
    for (const category of EXPENSE_CATEGORIES) {
      expect(
        categoriesForKind("office").includes(category) ||
          categoriesForKind("case").includes(category),
        category
      ).toBe(true);
    }
  });

  it("Others needs the typed name of the expense", () => {
    const missing = createExpenseFieldsSchema.safeParse({ ...base, category: "others" });
    expect(missing.success).toBe(false);
    const named = createExpenseFieldsSchema.safeParse({
      ...base,
      category: "others",
      otherCategory: "Courier",
    });
    expect(named.success).toBe(true);
  });

  it("Miscellaneous no longer needs a note", () => {
    expect(createExpenseFieldsSchema.safeParse({ ...base, category: "misc", description: "" }).success).toBe(true);
  });

  it("rejects unknown category", () => {
    expect(
      createExpenseFieldsSchema.safeParse({
        ...base,
        category: "not_a_real_category",
      }).success
    ).toBe(false);
  });
});

describe("updateExpenseSchema", () => {
  it("allows partial update", () => {
    const parsed = updateExpenseSchema.safeParse({ amount: 99 });
    expect(parsed.success).toBe(true);
  });

  it("allows empty paymentMode to be omitted", () => {
    const parsed = updateExpenseSchema.safeParse({ paymentMode: "" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.paymentMode).toBeUndefined();
  });
});

describe("voidExpenseSchema", () => {
  it("requires a reason", () => {
    expect(voidExpenseSchema.safeParse({ reason: "" }).success).toBe(false);
    expect(
      voidExpenseSchema.safeParse({ reason: "Entered twice" }).success
    ).toBe(true);
  });
});
