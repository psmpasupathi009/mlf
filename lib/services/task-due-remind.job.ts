import { prisma } from "@/lib/db/prisma";
import { istAddCalendarDays, istDateKey, istDayBounds } from "@/lib/utils/ist";
import { notifyUser, type NotifyInput } from "@/lib/notifications/notify";

const OPEN = ["pending", "in_progress", "on_hold", "open"];
const MAX_TASKS = 500;

export type TaskDueRemindResult = {
  dateKey: string;
  tasks: number;
  notified: number;
  skippedDuplicates: number;
};

/**
 * Remind assignee + creator about unfinished work due today or tomorrow (IST).
 * Idempotent per (user, task, day) via notification meta, so re-runs are safe.
 */
export async function runTaskDueRemindJob(
  now: Date = new Date()
): Promise<TaskDueRemindResult> {
  const dateKey = istDateKey(now);
  const { start } = istDayBounds(dateKey);
  const { end } = istDayBounds(istAddCalendarDays(dateKey, 1));

  const tasks = await prisma.officeTask.findMany({
    where: {
      status: { in: OPEN },
      dueDate: { gte: start, lte: end },
      assigneeId: { not: null },
    },
    take: MAX_TASKS,
    orderBy: { dueDate: "asc" },
  });
  if (tasks.length === 0) {
    return { dateKey, tasks: 0, notified: 0, skippedDuplicates: 0 };
  }

  const creatorIds = [
    ...new Set(tasks.map((t) => t.createdById).filter(Boolean) as string[]),
  ];
  const [creators, alreadySent] = await Promise.all([
    creatorIds.length
      ? prisma.user.findMany({
          where: { id: { in: creatorIds }, isActive: true },
          select: { id: true, unitId: true },
        })
      : Promise.resolve([]),
    prisma.notification.findMany({
      where: { type: "task_due_soon", createdAt: { gte: start } },
      select: { userId: true, meta: true },
    }),
  ]);
  const creatorMap = new Map(creators.map((c) => [c.id, c]));
  const sentKeys = new Set(
    alreadySent.map((n) => {
      const m = (n.meta ?? {}) as { taskUnitId?: string; dateKey?: string };
      return `${n.userId}:${m.taskUnitId ?? ""}:${m.dateKey ?? ""}`;
    })
  );

  const inputs: NotifyInput[] = [];
  let skippedDuplicates = 0;
  for (const t of tasks) {
    const dueKey = t.dueDate ? istDateKey(t.dueDate) : dateKey;
    const when = dueKey === dateKey ? "today" : "tomorrow";
    const recipients = [
      t.assigneeId && t.assigneeUnitId
        ? { id: t.assigneeId, unitId: t.assigneeUnitId }
        : null,
      t.createdById ? (creatorMap.get(t.createdById) ?? null) : null,
    ].filter(Boolean) as { id: string; unitId: string }[];

    for (const r of recipients) {
      const key = `${r.id}:${t.unitId}:${dateKey}`;
      if (sentKeys.has(key)) {
        skippedDuplicates++;
        continue;
      }
      sentKeys.add(key);
      inputs.push({
        userId: r.id,
        userUnitId: r.unitId,
        type: "task_due_soon",
        title: `Work due ${when}: ${t.title}`,
        body: t.unitId,
        href: `/tasks?q=${encodeURIComponent(t.unitId)}&tab=all`,
        meta: { taskUnitId: t.unitId, dateKey },
      });
    }
  }

  let notified = 0;
  for (const input of inputs) {
    await notifyUser(input);
    notified++;
  }

  return { dateKey, tasks: tasks.length, notified, skippedDuplicates };
}
