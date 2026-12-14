import { prisma } from "@/lib/db/prisma";
import {
  caseNumberKey,
  caseNumberLabel,
  type CaseNumberKey,
} from "@/features/cases/lib/case-number";

/**
 * Finds another case with the same case type + case number + year.
 * Same number under a different type or year is allowed.
 */
export async function findDuplicateCase(
  input: CaseNumberKey & { excludeId?: string }
): Promise<{ unitId: string; message: string } | null> {
  const key = caseNumberKey(input);
  if (!key) return null;

  const type = input.caseType?.trim() || null;
  const candidates = await prisma.case.findMany({
    where: {
      // Narrow by type when we have one; null/missing types are filtered below.
      ...(type ? { caseType: type } : {}),
      ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
    },
    select: { unitId: true, caseNumber: true, caseType: true, caseYear: true },
  });

  const hit = candidates.find((c) => caseNumberKey(c) === key);
  if (!hit) return null;
  return {
    unitId: hit.unitId,
    message: `${caseNumberLabel(input)} already exists (case ${hit.unitId})`,
  };
}
