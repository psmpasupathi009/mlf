import { normalizeCaseTypeToken } from "@/features/cases/lib/case-number";

/** Case details shown next to each hearing in the register. */
export type HearingCaseInfo = {
  unitId: string;
  caseNumber: string | null;
  caseType: string | null;
  caseYear: number | null;
  filingNumber: string | null;
  cnr: string | null;
  courtName: string | null;
  status: string;
  clientUnitId: string;
  clientName: string | null;
};

/**
 * Court reference people recognise: "OS 123/2024". Type / year are added only
 * when the number doesn't already contain them. Falls back to filing no, CNR.
 */
export function hearingCaseLabel(
  c: Pick<
    HearingCaseInfo,
    "unitId" | "caseNumber" | "caseType" | "caseYear" | "filingNumber" | "cnr"
  >
): string {
  const num = c.caseNumber?.trim();
  if (num) {
    const type = c.caseType?.trim();
    const hasType =
      !type ||
      normalizeCaseTypeToken(num).startsWith(normalizeCaseTypeToken(type));
    const hasYear = !c.caseYear || num.includes(String(c.caseYear));
    return [
      hasType ? "" : `${type} `,
      num,
      hasYear ? "" : `/${c.caseYear}`,
    ].join("");
  }
  if (c.filingNumber?.trim()) return `Filing ${c.filingNumber.trim()}`;
  if (c.cnr?.trim()) return `CNR ${c.cnr.trim()}`;
  return "Number pending";
}
