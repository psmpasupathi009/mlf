import { apiHandler, jsonOkList, parsePagination } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { containsInsensitive } from "@/lib/db/search";
import { isStaffUser } from "@/lib/auth/client-portal";

/** Active office employees for assigning / filtering work (tasks.view). */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "tasks", "view");
  if (!user) return response;

  const { searchParams } = new URL(request.url);
  const { page, pageSize, skip } = parsePagination(searchParams);
  const q = searchParams.get("q")?.trim() ?? "";
  const digits = q.replace(/\D/g, "");

  const where = {
    isActive: true,
    NOT: { roles: { equals: ["client" as const] } },
    ...(q
      ? {
          OR: [
            { name: containsInsensitive(q) },
            { unitId: containsInsensitive(q) },
            ...(digits ? [{ mobile: { contains: digits } }] : []),
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { name: "asc" },
      skip,
      take: pageSize,
      select: { unitId: true, name: true, designation: true, roles: true },
    }),
    prisma.user.count({ where }),
  ]);

  return jsonOkList(
    rows
      .filter((r) => isStaffUser(r.roles))
      .map((r) => ({
        unitId: r.unitId,
        name: r.name,
        designation: r.designation ?? null,
      })),
    { page, pageSize, total }
  );
});
