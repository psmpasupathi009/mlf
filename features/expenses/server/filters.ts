import type { Prisma } from "@prisma/client";
import {
  isExpenseCategory,
  type ExpenseCategory,
} from "@/features/expenses/lib/categories";
import { containsInsensitive } from "@/lib/db/search";

export type ExpensesListFilters = {
  category?: string;
  q?: string;
  from?: Date;
  to?: Date;
  /** active (default) | void | all */
  status?: "active" | "void" | "all";
  /** office | case | all (default) */
  kind?: "office" | "case" | "all";
  caseUnitId?: string;
};

function parseDateParam(raw: string | null): Date | undefined {
  if (!raw?.trim()) return undefined;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** Build list/export where from URL search params. */
export function parseExpensesFilters(
  searchParams: URLSearchParams
): ExpensesListFilters {
  const rawStatus = searchParams.get("status")?.trim();
  const status =
    rawStatus === "void" || rawStatus === "all" || rawStatus === "active"
      ? rawStatus
      : "active";

  return {
    category: searchParams.get("category")?.trim() || undefined,
    q: searchParams.get("q")?.trim() || undefined,
    from: parseDateParam(searchParams.get("from")),
    to: parseDateParam(searchParams.get("to")),
    status,
    kind: parseKind(searchParams.get("kind")),
    caseUnitId: searchParams.get("caseUnitId")?.trim() || undefined,
  };
}

function parseKind(raw: string | null): "office" | "case" | "all" {
  const v = raw?.trim();
  return v === "office" || v === "case" ? v : "all";
}

/**
 * Not voided. New rows never write `voidedAt`, and on MongoDB a missing field
 * does not match `null` — so check both.
 */
export const NOT_VOIDED_WHERE: Prisma.OfficeExpenseWhereInput = {
  OR: [{ voidedAt: null }, { voidedAt: { isSet: false } }],
};

/** Old rows have no `kind` field — they are office expenses. */
export const OFFICE_KIND_WHERE: Prisma.OfficeExpenseWhereInput = {
  OR: [{ kind: "office" }, { kind: { isSet: false } }, { kind: null }],
};

export function kindWhere(
  kind: ExpensesListFilters["kind"]
): Prisma.OfficeExpenseWhereInput | null {
  if (kind === "office") return OFFICE_KIND_WHERE;
  if (kind === "case") return { kind: "case" };
  return null;
}

export function buildExpensesWhere(
  filters: ExpensesListFilters
): Prisma.OfficeExpenseWhereInput {
  const and: Prisma.OfficeExpenseWhereInput[] = [];

  if (filters.status === "void") {
    and.push({ voidedAt: { not: null } });
  } else if (filters.status !== "all") {
    and.push(NOT_VOIDED_WHERE);
  }

  if (filters.category && isExpenseCategory(filters.category)) {
    and.push({ category: filters.category as ExpenseCategory });
  }

  if (filters.from || filters.to) {
    and.push({
      expenseDate: {
        ...(filters.from ? { gte: filters.from } : {}),
        ...(filters.to ? { lte: filters.to } : {}),
      },
    });
  }

  const byKind = kindWhere(filters.kind);
  if (byKind) and.push(byKind);
  if (filters.caseUnitId) and.push({ caseUnitId: filters.caseUnitId });

  if (filters.q) {
    const q = filters.q;
    and.push({
      OR: [
        { unitId: containsInsensitive(q) },
        { vendor: containsInsensitive(q) },
        { description: containsInsensitive(q) },
        { voidReason: containsInsensitive(q) },
        { caseUnitId: containsInsensitive(q) },
        { otherCategory: containsInsensitive(q) },
      ],
    });
  }

  return and.length ? { AND: and } : {};
}

/**
 * Where for summary totals — always exclude voided, and ignore the Office/Case
 * switch so the cards always show both totals.
 */
export function buildExpensesSummaryWhere(
  filters: ExpensesListFilters
): Prisma.OfficeExpenseWhereInput {
  return buildExpensesWhere({ ...filters, status: "active", kind: "all" });
}
