import type { Prisma } from "@prisma/client";
import { apiHandler, jsonOk } from "@/lib/api/response";
import { taskOverdueWhere } from "@/features/tasks/server/date-where";
import { requirePerm } from "@/lib/api/guard";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/db/prisma";
import { buildTaskListWhere } from "@/features/tasks/server/list-where";
import { istDateKey, istDayBounds } from "@/lib/utils/ist";
import { normalizeTaskStatus, type TaskStatus } from "@/features/tasks/lib/status";

type Row = {
  assigneeUnitId: string;
  assigneeName: string | null;
  total: number;
  overdue: number;
} & Record<TaskStatus, number>;

/**
 * GET /api/tasks/summary — employee-wise work report (editors / approvers).
 * Accepts the same filters as the list (from/to, dateField, kind, priority…).
 */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "tasks", "view");
  if (!user) return response;

  const [canEdit, canApprove] = await Promise.all([
    hasPermission(user, "tasks", "edit"),
    hasPermission(user, "tasks", "approve_checkout"),
  ]);
  const { searchParams } = new URL(request.url);
  // Non-admins only ever see their own row.
  if (!canEdit && !canApprove) searchParams.set("mine", "1");
  searchParams.delete("tab");
  searchParams.delete("status");

  const where = await buildTaskListWhere(searchParams, user);
  const todayStart = istDayBounds(istDateKey()).start;

  // Prisma's Mongo engine panics when a groupBy key is unset on any matched
  // document, so leave unassigned tasks out (the rows below skip them anyway).
  const assigned: Prisma.OfficeTaskWhereInput = { assigneeUnitId: { isSet: true, not: null } };

  const [byStatus, overdue] = await Promise.all([
    prisma.officeTask.groupBy({
      by: ["assigneeUnitId", "status"],
      where: { AND: [where, assigned] },
      _count: { _all: true },
    }),
    prisma.officeTask.groupBy({
      by: ["assigneeUnitId"],
      where: {
        AND: [
          where,
          assigned,
          { status: { in: ["pending", "in_progress", "on_hold", "open"] } },
          taskOverdueWhere(todayStart),
        ],
      },
      _count: { _all: true },
    }),
  ]);

  const map = new Map<string, Row>();
  const rowFor = (unitId: string) => {
    let r = map.get(unitId);
    if (!r) {
      r = {
        assigneeUnitId: unitId,
        assigneeName: null,
        total: 0,
        overdue: 0,
        pending: 0,
        in_progress: 0,
        on_hold: 0,
        completed: 0,
        cancelled: 0,
      };
      map.set(unitId, r);
    }
    return r;
  };
  for (const g of byStatus) {
    if (!g.assigneeUnitId) continue;
    const r = rowFor(g.assigneeUnitId);
    const s = normalizeTaskStatus(g.status);
    r[s] += g._count._all;
    if (s !== "cancelled") r.total += g._count._all;
  }
  for (const g of overdue) {
    if (!g.assigneeUnitId) continue;
    rowFor(g.assigneeUnitId).overdue = g._count._all;
  }

  const people = await prisma.user.findMany({
    where: { unitId: { in: [...map.keys()] } },
    select: { unitId: true, name: true },
  });
  for (const p of people) {
    const r = map.get(p.unitId);
    if (r) r.assigneeName = p.name;
  }

  const rows = [...map.values()].sort(
    (a, b) => b.total - a.total || (a.assigneeName ?? "").localeCompare(b.assigneeName ?? "")
  );
  return jsonOk({ rows });
});
