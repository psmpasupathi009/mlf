import type { Prisma } from "@prisma/client";
import { taskDateEmpty } from "@/features/tasks/server/date-where";
import { prisma } from "@/lib/db/prisma";
import { istDateKey, istDayBounds } from "@/lib/utils/ist";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import { enrichTasks } from "@/features/tasks/server/enrich";
import { OPEN_TASK_STATUSES } from "@/features/tasks/lib/status";

/** Legacy `open` rows still count until the status migration has run. */
const INCOMPLETE_STATUSES = [...OPEN_TASK_STATUSES, "open"];

/**
 * Incomplete work for the checkout gate: assigned to this employee, status
 * pending / in_progress / on_hold, and due or worked today or earlier (IST).
 * Cancelled and completed work never blocks.
 */
export function incompleteWorkWhere(
  assigneeUnitId: string,
  dateKey: string
): Prisma.OfficeTaskWhereInput {
  const { start, end } = istDayBounds(dateKey);
  return {
    status: { in: INCOMPLETE_STATUSES },
    assigneeUnitId,
    OR: [
      { workDate: { lte: end } },
      { dueDate: { lte: end } },
      {
        AND: [
          taskDateEmpty("workDate"),
          taskDateEmpty("dueDate"),
          { createdAt: { gte: start, lte: end } },
        ],
      },
    ],
  };
}

/** Today's (and overdue) incomplete work for this assignee. */
export async function findIncompleteWork(
  assigneeUnitId: string,
  dateKey: string = istDateKey()
): Promise<OfficeTaskSummary[]> {
  const rows = await prisma.officeTask.findMany({
    where: incompleteWorkWhere(assigneeUnitId, dateKey),
    orderBy: [{ dueDate: "asc" }, { workDate: "asc" }, { createdAt: "asc" }],
  });
  return enrichTasks(rows);
}

export async function countIncompleteWork(
  assigneeUnitId: string,
  dateKey: string = istDateKey()
): Promise<number> {
  return prisma.officeTask.count({
    where: incompleteWorkWhere(assigneeUnitId, dateKey),
  });
}
