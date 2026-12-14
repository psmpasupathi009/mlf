import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { toOfficeTaskProgressSummary } from "@/features/tasks/server/serialize";

/** GET /api/tasks/[unitId]/progress — status / progress history, newest first. */
export const GET = apiHandler(async (request, context) => {
  const { user, response } = await requirePerm(request, "tasks", "view");
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const task = unitId
    ? await prisma.officeTask.findUnique({
        where: { unitId },
        select: { unitId: true },
      })
    : null;
  if (!task) return jsonFail("NOT_FOUND", "Task not found", 404);

  const rows = await prisma.officeTaskProgress.findMany({
    where: { taskUnitId: task.unitId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const actorUnitIds = [...new Set(rows.map((r) => r.actorUnitId))];
  const actors = actorUnitIds.length
    ? await prisma.user.findMany({
        where: { unitId: { in: actorUnitIds } },
        select: { unitId: true, name: true },
      })
    : [];
  const nameMap = new Map(actors.map((a) => [a.unitId, a.name]));

  return jsonOk({
    progress: rows.map((r) =>
      toOfficeTaskProgressSummary(r, nameMap.get(r.actorUnitId) ?? null)
    ),
  });
});
