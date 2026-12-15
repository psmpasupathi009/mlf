import {
  apiHandler,
  jsonFail,
  jsonOkList,
  parsePagination,
} from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { isClientOnlyUser } from "@/lib/auth/client-portal";
import { toHearingSummary } from "@/features/cases/server/serialize";
import {
  buildHearingListWhere,
  hearingListOrderBy,
  loadHearingCases,
  parseHearingListFilters,
} from "@/features/hearings/server/filters";

/** Hearing register: all hearings across cases, filtered by date range. */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "cases", "view");
  if (!user) return response;
  if (isClientOnlyUser(user.roles)) {
    return jsonFail("FORBIDDEN", "You don’t have access. Ask admin.", 403);
  }

  const { searchParams } = new URL(request.url);
  const filters = parseHearingListFilters(searchParams);
  const { page, pageSize, skip } = parsePagination(searchParams);
  const where = await buildHearingListWhere(filters);

  const [rows, total] = await Promise.all([
    prisma.hearing.findMany({
      where,
      orderBy: [hearingListOrderBy(filters.range), { createdAt: "asc" }],
      skip,
      take: pageSize,
    }),
    prisma.hearing.count({ where }),
  ]);

  const cases = await loadHearingCases(rows.map((h) => h.caseId));

  return jsonOkList(
    rows.map((h) => ({
      ...toHearingSummary(h),
      case: cases.get(h.caseId) ?? null,
    })),
    { page, pageSize, total }
  );
});
