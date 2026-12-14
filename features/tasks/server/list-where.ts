import type { Prisma } from "@prisma/client";
import { taskOverdueWhere } from "@/features/tasks/server/date-where";
import { prisma } from "@/lib/db/prisma";
import { containsInsensitive } from "@/lib/db/search";
import { istDateKey, istDayBounds } from "@/lib/utils/ist";
import {
  LEGACY_TASK_STATUS_MAP,
  OPEN_TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  statusesForTab,
  type TaskTab,
} from "@/features/tasks/lib/status";

/** Include legacy spellings so un-migrated rows still match. */
function withLegacy(statuses: readonly string[]): string[] {
  const out = new Set<string>(statuses);
  for (const [legacy, next] of Object.entries(LEGACY_TASK_STATUS_MAP)) {
    if (out.has(next)) out.add(legacy);
  }
  return [...out];
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Shared filter builder for the task list and Excel export so both read the
 * same query params.
 */
export async function buildTaskListWhere(
  searchParams: URLSearchParams,
  user: { unitId: string }
): Promise<Prisma.OfficeTaskWhereInput> {
  const q = searchParams.get("q")?.trim() ?? "";
  const tabParam = searchParams.get("tab")?.trim() as TaskTab | undefined;
  const statusParam = searchParams.get("status")?.trim();
  const kind = searchParams.get("kind")?.trim();
  const priority = searchParams.get("priority")?.trim();
  const workDate = searchParams.get("workDate")?.trim();
  const assigneeUnitId = searchParams.get("assigneeUnitId")?.trim();
  const createdByUnitId = searchParams.get("createdByUnitId")?.trim();
  const mine = searchParams.get("mine") === "1";
  const due = searchParams.get("due")?.trim();
  const from = searchParams.get("from")?.trim();
  const to = searchParams.get("to")?.trim();
  /** Which date `from`/`to` apply to. */
  const dateField = searchParams.get("dateField")?.trim();

  const and: Prisma.OfficeTaskWhereInput[] = [];

  // Status: explicit status wins; else tab; due filters default to open work.
  let statuses: readonly string[] | null = null;
  if (statusParam && statusParam !== "all") {
    // Old links used status=open to mean "all unfinished work".
    if (statusParam === "open") statuses = OPEN_TASK_STATUSES;
    else {
      const normalized: string = LEGACY_TASK_STATUS_MAP[statusParam] ?? statusParam;
      if ((TASK_STATUSES as readonly string[]).includes(normalized)) {
        statuses = [normalized];
      }
    }
  } else if (tabParam === "pending" || tabParam === "completed") {
    statuses = statusesForTab(tabParam);
  } else if (due && statusParam !== "all") {
    statuses = OPEN_TASK_STATUSES;
  }
  if (statuses) and.push({ status: { in: withLegacy(statuses) } });

  if (kind) and.push({ kind });
  if (priority && (TASK_PRIORITIES as readonly string[]).includes(priority)) {
    and.push({ priority });
  }
  if (mine) and.push({ assigneeUnitId: user.unitId });
  else if (assigneeUnitId) and.push({ assigneeUnitId });

  if (createdByUnitId) {
    const creator = await prisma.user.findUnique({
      where: { unitId: createdByUnitId },
      select: { id: true },
    });
    and.push({ createdById: creator?.id ?? "000000000000000000000000" });
  }

  const todayKey = istDateKey();
  const { start: todayStart, end: todayEnd } = istDayBounds(todayKey);
  if (due === "overdue") {
    and.push(taskOverdueWhere(todayStart));
  } else if (due === "today") {
    and.push({
      OR: [
        { dueDate: { gte: todayStart, lte: todayEnd } },
        { workDate: { gte: todayStart, lte: todayEnd } },
      ],
    });
  } else if (workDate && YMD.test(workDate)) {
    const { start, end } = istDayBounds(workDate);
    and.push({ workDate: { gte: start, lte: end } });
  }

  if ((from && YMD.test(from)) || (to && YMD.test(to))) {
    const range: Prisma.DateTimeNullableFilter = {};
    if (from && YMD.test(from)) range.gte = istDayBounds(from).start;
    if (to && YMD.test(to)) range.lte = istDayBounds(to).end;
    if (dateField === "completed") and.push({ completedAt: range });
    else if (dateField === "due") and.push({ dueDate: range });
    else and.push({ createdAt: range as Prisma.DateTimeFilter });
  }

  if (q) {
    // Employee name search: tasks store only ids, so find matching people first
    // (both the person doing the work and the person who assigned it).
    const people =
      q.length >= 2
        ? await prisma.user.findMany({
            where: { name: containsInsensitive(q) },
            select: { id: true, unitId: true },
            take: 50,
          })
        : [];
    and.push({
      OR: [
        ...(people.length
          ? [
              { assigneeUnitId: { in: people.map((p) => p.unitId) } },
              { createdById: { in: people.map((p) => p.id) } },
            ]
          : []),
        { title: containsInsensitive(q) },
        { description: containsInsensitive(q) },
        { notes: containsInsensitive(q) },
        { finishNote: containsInsensitive(q) },
        { unitId: containsInsensitive(q) },
        { caseUnitId: containsInsensitive(q) },
        { assigneeUnitId: containsInsensitive(q) },
      ],
    });
  }

  return and.length ? { AND: and } : {};
}
