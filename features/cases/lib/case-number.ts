/**
 * Court case numbers repeat across case types and years (O.P. 98/25 and
 * O.S. 98/25 are different cases). A duplicate is the same case type + number
 * + year. Numbers are compared loosely: "98 / 25" == "98/25", "os/98" == "OS/98".
 */
export function normalizeCaseNumber(value: string | null | undefined): string {
  return (value ?? "")
    .trim()
    .replace(/\s*([/\-.])\s*/g, "$1")
    .replace(/\s+/g, " ")
    .toUpperCase();
}

export type CaseNumberKey = {
  caseNumber: string | null | undefined;
  caseType: string | null | undefined;
  caseYear: number | null | undefined;
};

/** Identity key for duplicate checks; null when the case has no number. */
export function caseNumberKey(k: CaseNumberKey): string | null {
  const num = normalizeCaseNumber(k.caseNumber);
  if (!num) return null;
  return `${(k.caseType ?? "").trim().toUpperCase()}|${num}|${k.caseYear ?? ""}`;
}

export function caseNumberLabel(k: CaseNumberKey): string {
  const parts = [k.caseType?.trim(), k.caseNumber?.trim()].filter(Boolean);
  const year = k.caseYear ? ` (${k.caseYear})` : "";
  return `${parts.join(" ")}${year}`;
}
