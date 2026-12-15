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

/** "CRL.A" / "Crl. A" / "crla" → "CRLA". */
export function normalizeCaseTypeToken(value: string | null | undefined): string {
  return (value ?? "").replace(/[^a-z]/gi, "").toUpperCase();
}

function normalizeYear(value: string | number | null | undefined): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(n) || n <= 0) return null;
  if (n < 100) return 2000 + n;
  if (n >= 1900 && n <= 2200) return n;
  return null;
}

/** Words written inside case numbers that are not part of the type ("OS No 5 of 2024"). */
const CASE_NUMBER_FILLER = new Set(["NO", "NOS", "OF", "NUMBER", "CASE"]);

/** "III-Additional District Court, Gobi" → "IIIADDITIONALDISTRICTCOURTGOBI" (for loose court matching). */
export function normalizeCourtText(value: string | null | undefined): string {
  return (value ?? "").replace(/[^a-z0-9]/gi, "").toUpperCase();
}

/** A case reference broken into parts, so "OS/98/2025" and OS + 98 + 2025 compare equal. */
export type CaseRefParts = {
  /** Normalised case types the reference could be (field and/or prefix in the number). */
  types: string[];
  /** Main number without leading zeros, e.g. "98". Null when no number. */
  number: string | null;
  year: number | null;
};

/**
 * Splits a case number like "OS/98/2025", "Crl.A 45/23" or "98" into type,
 * number and year. An explicit caseType / caseYear (form or import columns) is
 * added alongside whatever is embedded in the number.
 */
export function parseCaseRef(input: {
  caseNumber?: string | null;
  caseType?: string | null;
  caseYear?: string | number | null;
}): CaseRefParts {
  const tokens = (input.caseNumber ?? "")
    .trim()
    // "7of2025" → "7 of 2025"
    .replace(/(\d)([a-z])/gi, "$1 $2")
    .replace(/([a-z])(\d)/gi, "$1 $2")
    .split(/[\s/\-.,():#]+/)
    .filter(Boolean);
  const alpha = tokens.filter(
    (t) => /^[a-z]+$/i.test(t) && !CASE_NUMBER_FILLER.has(t.toUpperCase())
  );
  const numeric = tokens.filter((t) => /^\d+$/.test(t));

  const types = new Set<string>();
  const explicitType = normalizeCaseTypeToken(input.caseType);
  if (explicitType) types.add(explicitType);
  const embeddedType = normalizeCaseTypeToken(alpha.join(""));
  if (embeddedType) types.add(embeddedType);

  const main = numeric[0] ? String(Number(numeric[0])) : null;
  const yearFromNumber =
    numeric.length > 1 ? normalizeYear(numeric[numeric.length - 1]) : null;
  const year = normalizeYear(input.caseYear ?? null) ?? yearFromNumber;

  return { types: [...types], number: main, year };
}

/**
 * True when a looked-up reference fits a stored case. Number must match;
 * type and year are compared only when both sides know them.
 */
export function caseRefMatches(query: CaseRefParts, stored: CaseRefParts): boolean {
  if (!query.number || query.number !== stored.number) return false;
  if (query.types.length > 0 && stored.types.length > 0) {
    if (!query.types.some((t) => stored.types.includes(t))) return false;
  }
  if (query.year != null && stored.year != null && query.year !== stored.year) {
    return false;
  }
  return true;
}

/** CNR compare: case and separators ignored. */
export function normalizeCnr(value: string | null | undefined): string {
  return (value ?? "").replace(/[^a-z0-9]/gi, "").toUpperCase();
}

export type CaseIdentity = {
  caseNumber: string | null | undefined;
  caseType: string | null | undefined;
  caseYear: number | null | undefined;
  courtName?: string | null;
};

/**
 * True when two cases are the same court case: same number and year, case
 * types overlap, and not at two different courts. "4/2023" and "4 OF 2023"
 * are the same; OS 490/2023 at Gobi and at Sathyamangalam are not.
 */
export function isSameCourtCase(a: CaseIdentity, b: CaseIdentity): boolean {
  const pa = parseCaseRef(a);
  const pb = parseCaseRef(b);
  if (!pa.number || pa.number !== pb.number) return false;
  if (pa.year !== pb.year) return false;
  if (pa.types.length === 0 || pb.types.length === 0) {
    if (pa.types.length !== pb.types.length) return false;
  } else if (!pa.types.some((t) => pb.types.includes(t))) {
    return false;
  }
  const ca = normalizeCourtText(a.courtName);
  const cb = normalizeCourtText(b.courtName);
  if (ca && cb && ca !== cb) return false;
  return true;
}
