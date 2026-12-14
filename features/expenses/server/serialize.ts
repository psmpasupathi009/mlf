import type { OfficeExpense } from "@prisma/client";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_PAYMENT_MODE_LABELS,
  type ExpenseCategory,
  type ExpensePaymentModeValue,
  type ExpenseKind,
  normalizeExpenseKind,
} from "@/features/expenses/lib/categories";

export type ExpenseActor = {
  unitId: string;
  name: string | null;
};

export type ExpenseCaseRef = {
  unitId: string;
  /** e.g. "OS 98/25" — falls back to the case id. */
  label: string;
};

export type ExpenseSummary = {
  unitId: string;
  kind: ExpenseKind;
  caseUnitId: string | null;
  clientUnitId: string | null;
  case: ExpenseCaseRef | null;
  expenseDate: string;
  category: string;
  /** Typed name when category = others. */
  otherCategory: string | null;
  categoryLabel: string;
  vendor: string | null;
  description: string;
  amount: number;
  paymentMode: string;
  paymentModeLabel: string;
  billDocumentUnitId: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: ExpenseActor | null;
  voidedBy: ExpenseActor | null;
};

export function categoryLabel(category: string, otherCategory?: string | null): string {
  if (category === "others" && otherCategory?.trim()) return otherCategory.trim();
  return (
    EXPENSE_CATEGORY_LABELS[category as ExpenseCategory] ??
    category.replaceAll("_", " ")
  );
}

export function paymentModeLabel(mode: string): string {
  return (
    EXPENSE_PAYMENT_MODE_LABELS[mode as ExpensePaymentModeValue] ??
    mode.replaceAll("_", " ")
  );
}

export function toExpenseSummary(
  item: OfficeExpense,
  actors?: {
    createdBy?: ExpenseActor | null;
    voidedBy?: ExpenseActor | null;
    caseRef?: ExpenseCaseRef | null;
  }
): ExpenseSummary {
  return {
    unitId: item.unitId,
    kind: normalizeExpenseKind(item.kind),
    caseUnitId: item.caseUnitId ?? null,
    clientUnitId: item.clientUnitId ?? null,
    case: item.caseUnitId
      ? actors?.caseRef ?? { unitId: item.caseUnitId, label: item.caseUnitId }
      : null,
    expenseDate: item.expenseDate.toISOString(),
    category: item.category,
    otherCategory: item.otherCategory ?? null,
    categoryLabel: categoryLabel(item.category, item.otherCategory),
    vendor: item.vendor,
    description: item.description,
    amount: item.amount,
    paymentMode: item.paymentMode,
    paymentModeLabel: paymentModeLabel(item.paymentMode),
    billDocumentUnitId: item.billDocumentUnitId,
    voidedAt: item.voidedAt ? item.voidedAt.toISOString() : null,
    voidReason: item.voidReason,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    createdBy: actors?.createdBy ?? null,
    voidedBy: actors?.voidedBy ?? null,
  };
}
