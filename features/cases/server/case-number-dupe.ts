import { prisma } from "@/lib/db/prisma";
import {
  caseNumberLabel,
  isSameCourtCase,
  type CaseIdentity,
} from "@/features/cases/lib/case-number";

/**
 * Finds another case that is the same court case: same number + year, same
 * case type, same court (see isSameCourtCase). Spelling differences such as
 * "4/2023" vs "4 OF 2023" still count as the same case.
 */
export async function findDuplicateCase(
  input: CaseIdentity & { excludeId?: string }
): Promise<{ unitId: string; message: string } | null> {
  if (!input.caseNumber?.trim()) return null;

  const candidates = await prisma.case.findMany({
    where: {
      caseNumber: { not: null },
      ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
    },
    select: {
      unitId: true,
      caseNumber: true,
      caseType: true,
      caseYear: true,
      courtName: true,
    },
  });

  const hit = candidates.find((c) => isSameCourtCase(input, c));
  if (!hit) return null;
  const where = hit.courtName ? ` at ${hit.courtName}` : "";
  return {
    unitId: hit.unitId,
    message: `${caseNumberLabel(input)} already exists${where} (case ${hit.unitId})`,
  };
}
