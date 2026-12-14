import type { OfficeTask } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  toOfficeTaskSummary,
  type OfficeTaskSummary,
} from "@/features/tasks/server/serialize";

/**
 * Batch-resolve Assigned To / Assigned By names, case numbers and the latest
 * progress note for a page of tasks (fixed number of queries per page).
 */
export async function enrichTasks(
  rows: OfficeTask[]
): Promise<OfficeTaskSummary[]> {
  if (rows.length === 0) return [];

  const assigneeUnitIds = [
    ...new Set(rows.map((r) => r.assigneeUnitId).filter(Boolean) as string[]),
  ];
  const creatorIds = [
    ...new Set(rows.map((r) => r.createdById).filter(Boolean) as string[]),
  ];
  const caseUnitIds = [
    ...new Set(rows.map((r) => r.caseUnitId).filter(Boolean) as string[]),
  ];
  const taskUnitIds = rows.map((r) => r.unitId);

  const [assignees, creators, cases, progress] = await Promise.all([
    assigneeUnitIds.length
      ? prisma.user.findMany({
          where: { unitId: { in: assigneeUnitIds } },
          select: { unitId: true, name: true },
        })
      : Promise.resolve([]),
    creatorIds.length
      ? prisma.user.findMany({
          where: { id: { in: creatorIds } },
          select: { id: true, unitId: true, name: true },
        })
      : Promise.resolve([]),
    caseUnitIds.length
      ? prisma.case.findMany({
          where: { unitId: { in: caseUnitIds } },
          select: { unitId: true, caseNumber: true },
        })
      : Promise.resolve([]),
    prisma.officeTaskProgress.findMany({
      where: {
        taskUnitId: { in: taskUnitIds },
        OR: [{ progressNote: { not: null } }, { remarks: { not: null } }],
      },
      orderBy: { createdAt: "desc" },
      select: { taskUnitId: true, progressNote: true, remarks: true },
    }),
  ]);

  const assigneeMap = new Map(assignees.map((a) => [a.unitId, a.name]));
  const creatorMap = new Map(creators.map((c) => [c.id, c]));
  const caseMap = new Map(cases.map((c) => [c.unitId, c.caseNumber]));
  const lastNoteMap = new Map<string, string>();
  for (const p of progress) {
    if (lastNoteMap.has(p.taskUnitId)) continue;
    const note = p.progressNote?.trim() || p.remarks?.trim();
    if (note) lastNoteMap.set(p.taskUnitId, note);
  }

  return rows.map((r) => {
    const creator = r.createdById ? creatorMap.get(r.createdById) : undefined;
    return toOfficeTaskSummary(r, {
      assigneeName: r.assigneeUnitId
        ? (assigneeMap.get(r.assigneeUnitId) ?? null)
        : null,
      createdByUnitId: creator?.unitId ?? null,
      createdByName: creator?.name ?? null,
      caseNumber: r.caseUnitId ? (caseMap.get(r.caseUnitId) ?? null) : null,
      lastProgressNote: lastNoteMap.get(r.unitId) ?? null,
    });
  });
}

export async function enrichTask(row: OfficeTask): Promise<OfficeTaskSummary> {
  const [summary] = await enrichTasks([row]);
  return summary!;
}
