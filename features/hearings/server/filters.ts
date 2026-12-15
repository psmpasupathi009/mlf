import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { containsInsensitive } from "@/lib/db/search";
import {
  istAddCalendarDays,
  istDateKey,
  istDayBounds,
} from "@/lib/utils/ist";
import {
  hearingRangeSortsDesc,
  isDayKey,
  parseHearingRange,
  type HearingRange,
} from "@/features/hearings/lib/ranges";
import type { HearingCaseInfo } from "@/features/hearings/lib/case-label";

export type { HearingCaseInfo };

export type HearingListFilters = {
  range: HearingRange;
  q?: string;
  caseUnitId?: string;
  caseType?: string;
  /** Custom range bounds (YYYY-MM-DD, IST), used when range = "custom". */
  from?: string;
  to?: string;
};

export function parseHearingListFilters(
  searchParams: URLSearchParams
): HearingListFilters {
  return {
    range: parseHearingRange(searchParams.get("range")),
    q: searchParams.get("q")?.trim() || undefined,
    caseUnitId: searchParams.get("caseUnitId")?.trim() || undefined,
    caseType: searchParams.get("caseType")?.trim() || undefined,
    from: isDayKey(searchParams.get("from")) ? searchParams.get("from")! : undefined,
    to: isDayKey(searchParams.get("to")) ? searchParams.get("to")! : undefined,
  };
}

function customRangeWhere(from?: string, to?: string): Prisma.HearingWhereInput {
  // Swap if entered backwards, so 20-Jan → 10-Jan still works.
  const [lo, hi] = from && to && from > to ? [to, from] : [from, to];
  if (!lo && !hi) return {};
  return {
    hearingDate: {
      ...(lo ? { gte: istDayBounds(lo).start } : {}),
      ...(hi ? { lte: istDayBounds(hi).end } : {}),
    },
  };
}

function rangeWhere(range: HearingRange): Prisma.HearingWhereInput {
  const todayKey = istDateKey();
  const { start: todayStart, end: todayEnd } = istDayBounds(todayKey);
  switch (range) {
    case "today":
      return { hearingDate: { gte: todayStart, lte: todayEnd } };
    case "tomorrow": {
      const { start, end } = istDayBounds(istAddCalendarDays(todayKey, 1));
      return { hearingDate: { gte: start, lte: end } };
    }
    case "week": {
      const { start: weekEnd } = istDayBounds(istAddCalendarDays(todayKey, 7));
      return { hearingDate: { gte: todayStart, lt: weekEnd } };
    }
    case "upcoming":
      return { hearingDate: { gte: todayStart }, isAdjourned: false };
    case "past":
      return { hearingDate: { lt: todayStart } };
    case "adjourned":
      return { isAdjourned: true };
    case "all":
    case "custom":
      return {};
  }
}

/**
 * Hearing list + export where clause. Search / case type filter go through
 * cases (court no, CNR, filing no, court, client name).
 */
export async function buildHearingListWhere(
  filters: HearingListFilters
): Promise<Prisma.HearingWhereInput> {
  const where: Prisma.HearingWhereInput =
    filters.range === "custom"
      ? customRangeWhere(filters.from, filters.to)
      : rangeWhere(filters.range);

  if (filters.caseUnitId) {
    where.caseUnitId = filters.caseUnitId;
  }

  if (filters.q || filters.caseType) {
    const caseWhere: Prisma.CaseWhereInput = {
      ...(filters.caseUnitId ? { unitId: filters.caseUnitId } : {}),
      ...(filters.caseType ? { caseType: filters.caseType } : {}),
    };
    if (filters.q) {
      const clients = await prisma.client.findMany({
        where: { name: containsInsensitive(filters.q) },
        select: { id: true },
        take: 500,
      });
      caseWhere.OR = [
        { caseNumber: containsInsensitive(filters.q) },
        { filingNumber: containsInsensitive(filters.q) },
        { cnr: containsInsensitive(filters.q) },
        { courtName: containsInsensitive(filters.q) },
        { unitId: containsInsensitive(filters.q) },
        ...(clients.length
          ? [{ clientId: { in: clients.map((c) => c.id) } }]
          : []),
      ];
    }
    const cases = await prisma.case.findMany({
      where: caseWhere,
      select: { id: true },
      take: 5000,
    });
    where.caseId = { in: cases.map((c) => c.id) };
  }

  return where;
}

export function hearingListOrderBy(
  range: HearingRange
): Prisma.HearingOrderByWithRelationInput {
  return { hearingDate: hearingRangeSortsDesc(range) ? "desc" : "asc" };
}


/** Loads case + client info for a page of hearings (one query each). */
export async function loadHearingCases(
  caseIds: string[]
): Promise<Map<string, HearingCaseInfo>> {
  const ids = [...new Set(caseIds)];
  if (ids.length === 0) return new Map();
  const cases = await prisma.case.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      unitId: true,
      caseNumber: true,
      caseType: true,
      caseYear: true,
      filingNumber: true,
      cnr: true,
      courtName: true,
      status: true,
      clientId: true,
      clientUnitId: true,
    },
  });
  const clients = await prisma.client.findMany({
    where: { id: { in: [...new Set(cases.map((c) => c.clientId))] } },
    select: { id: true, name: true },
  });
  const clientName = new Map(clients.map((c) => [c.id, c.name]));
  return new Map(
    cases.map((c) => [
      c.id,
      {
        unitId: c.unitId,
        caseNumber: c.caseNumber,
        caseType: c.caseType,
        caseYear: c.caseYear,
        filingNumber: c.filingNumber,
        cnr: c.cnr,
        courtName: c.courtName,
        status: c.status,
        clientUnitId: c.clientUnitId,
        clientName: clientName.get(c.clientId) ?? null,
      },
    ])
  );
}
