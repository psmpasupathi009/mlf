import { prisma } from "@/lib/db/prisma";
import { normalizeMobile } from "@/lib/auth/mobile";
import {
  caseNumberLabel,
  caseRefMatches,
  normalizeCnr,
  normalizeCourtText,
  parseCaseRef,
} from "@/features/cases/lib/case-number";

export type ImportClientRef = {
  id: string;
  unitId: string;
  mobile: string;
};

export type ImportCaseRef = {
  id: string;
  unitId: string;
  clientId: string;
  clientUnitId: string;
  status: string;
  caseNumber: string | null;
  caseType: string | null;
  caseYear: number | null;
  filingNumber: string | null;
  cnr: string | null;
  nextHearingAt: Date | null;
  primaryAdvocateMobile: string | null;
  advocateMobiles: string[];
  state: string | null;
  district: string | null;
  city: string | null;
  courtName: string | null;
};

export type ImportUserRef = {
  id: string;
  unitId: string;
  roles: string[];
};

export async function findClientByUnitId(
  unitId: string
): Promise<ImportClientRef | null> {
  const id = unitId.trim();
  if (!id) return null;
  return prisma.client.findUnique({
    where: { unitId: id },
    select: { id: true, unitId: true, mobile: true },
  });
}

export async function findClientByMobile(
  mobileInput: string
): Promise<ImportClientRef | null> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) return null;
  return prisma.client.findFirst({
    where: { mobile },
    select: { id: true, unitId: true, mobile: true },
  });
}

const IMPORT_CASE_SELECT = {
  id: true,
  unitId: true,
  clientId: true,
  clientUnitId: true,
  status: true,
  caseNumber: true,
  caseType: true,
  caseYear: true,
  filingNumber: true,
  cnr: true,
  nextHearingAt: true,
  primaryAdvocateMobile: true,
  advocateMobiles: true,
  state: true,
  district: true,
  city: true,
  courtName: true,
} as const;

export async function findCaseByUnitId(
  unitId: string
): Promise<ImportCaseRef | null> {
  const id = unitId.trim();
  if (!id) return null;
  return prisma.case.findUnique({
    where: { unitId: id },
    select: IMPORT_CASE_SELECT,
  });
}

export type CaseRefInput = {
  caseType?: string;
  caseNumber?: string;
  caseYear?: string;
  cnr?: string;
  /** Legacy: system id (CSE-00012). Used only when no number / CNR given. */
  caseUnitId?: string;
  /** Optional court name (or part of it) to tell apart same number in different courts. */
  court?: string;
};

export type CaseRefResult =
  | { case: ImportCaseRef; error?: undefined }
  | { case?: undefined; error: string };

/** Human label for a row's case reference, for error messages. */
export function caseRefInputLabel(input: CaseRefInput): string {
  if (input.cnr?.trim()) return `CNR ${input.cnr.trim()}`;
  const year = Number(input.caseYear);
  return (
    caseNumberLabel({
      caseType: input.caseType,
      caseNumber: input.caseNumber,
      caseYear: Number.isInteger(year) && year > 0 ? year : null,
    }) || input.caseUnitId?.trim() || "—"
  );
}

/** Pure matching over an already-loaded case list (unit-testable). */
export function matchCaseRef(
  cases: ImportCaseRef[],
  input: CaseRefInput
): CaseRefResult {
  const label = caseRefInputLabel(input);

  const cnr = normalizeCnr(input.cnr);
  if (cnr) {
    const hit = cases.find((c) => normalizeCnr(c.cnr) === cnr);
    if (hit) return { case: hit };
    if (!input.caseNumber?.trim()) {
      return { error: `No case with ${label}` };
    }
  }

  if (input.caseNumber?.trim()) {
    const query = parseCaseRef(input);
    if (!query.number) {
      return { error: `caseNumber "${input.caseNumber}" has no number in it` };
    }
    let hits = cases.filter((c) => caseRefMatches(query, parseCaseRef(c)));
    const court = normalizeCourtText(input.court);
    if (court) {
      hits = hits.filter((c) => normalizeCourtText(c.courtName).includes(court));
      if (hits.length === 0) {
        return { error: `No case ${label} at a court matching "${input.court}"` };
      }
    }
    if (hits.length === 1) return { case: hits[0]! };
    if (hits.length === 0) return { error: `No case ${label}` };
    const courts = new Set(hits.map((c) => normalizeCourtText(c.courtName)));
    const first = parseCaseRef(hits[0]!);
    const sameCase =
      courts.size === 1 &&
      !courts.has("") &&
      first.types.length > 0 &&
      first.year != null &&
      hits.every((c) => {
        const p = parseCaseRef(c);
        return caseRefMatches(first, p) && caseRefMatches(p, first);
      });
    if (sameCase) {
      // Same number, same court: the case was registered more than once.
      return {
        error: `${label} is registered ${hits.length} times at ${hits[0]!.courtName || "the same court"} (${hits
          .map((c) => c.unitId)
          .join(", ")}) — remove the duplicate case, or use cnr`,
      };
    }
    const where = hits
      .slice(0, 3)
      .map((c) => c.courtName || c.unitId)
      .join("; ");
    const more = hits.length > 3 ? "; …" : "";
    const hint = query.types.length && query.year
      ? "add a court column (or cnr)"
      : "add caseType and caseYear, or a court column";
    return {
      error: `${label} matches ${hits.length} cases (${where}${more}) — ${hint}`,
    };
  }

  const unitId = input.caseUnitId?.trim();
  if (unitId) {
    const hit = cases.find((c) => c.unitId === unitId);
    return hit ? { case: hit } : { error: `No case ${unitId}` };
  }

  return { error: "Give caseType + caseNumber + caseYear, or cnr" };
}

/** Loads all cases once, then resolves rows by number / CNR in memory. */
export function createCaseRefResolver() {
  let loaded: Promise<ImportCaseRef[]> | null = null;
  return async (input: CaseRefInput): Promise<CaseRefResult> => {
    loaded ??= prisma.case.findMany({ select: IMPORT_CASE_SELECT });
    return matchCaseRef(await loaded, input);
  };
}

export async function findUserByUnitId(
  unitId: string
): Promise<ImportUserRef | null> {
  const id = unitId.trim();
  if (!id) return null;
  return prisma.user.findUnique({
    where: { unitId: id },
    select: { id: true, unitId: true, roles: true },
  });
}

/** True when case belongs to client. */
export function caseBelongsToClient(
  caseItem: { clientUnitId: string },
  clientUnitId: string
): boolean {
  return caseItem.clientUnitId === clientUnitId;
}
