import { prisma } from "@/lib/db/prisma";
import type { ExpenseActor, ExpenseCaseRef } from "@/features/expenses/server/serialize";

export async function resolveExpenseActorsByIds(
  ids: Array<string | null | undefined>
): Promise<Map<string, ExpenseActor>> {
  const unique = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id)))
  );
  if (unique.length === 0) return new Map();

  const users = await prisma.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, unitId: true, name: true },
  });

  return new Map(
    users.map((u) => [u.id, { unitId: u.unitId, name: u.name }] as const)
  );
}

function caseLabel(c: { unitId: string; caseType: string | null; caseNumber: string | null }) {
  const label = [c.caseType, c.caseNumber].filter(Boolean).join(" ");
  return label || c.unitId;
}

/** Case number labels for a page of expenses (one query). */
export async function resolveExpenseCasesByUnitIds(
  unitIds: Array<string | null | undefined>
): Promise<Map<string, ExpenseCaseRef>> {
  const unique = Array.from(new Set(unitIds.filter((id): id is string => Boolean(id))));
  if (unique.length === 0) return new Map();
  const cases = await prisma.case.findMany({
    where: { unitId: { in: unique } },
    select: { unitId: true, caseType: true, caseNumber: true },
  });
  return new Map(cases.map((c) => [c.unitId, { unitId: c.unitId, label: caseLabel(c) }] as const));
}

/** Look up the case a case-expense points at (hidden/deleted cases → null). */
export async function findCaseForExpense(caseUnitId: string) {
  const c = await prisma.case.findUnique({
    where: { unitId: caseUnitId },
    select: { id: true, unitId: true, clientUnitId: true, caseType: true, caseNumber: true },
  });
  return c ? { ...c, label: caseLabel(c) } : null;
}
