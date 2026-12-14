import type { OfficeTask, OfficeTaskProgress } from "@prisma/client";
import { istDateKey } from "@/lib/utils/ist";
import { normalizeTaskStatus } from "@/features/tasks/lib/status";

export type OfficeTaskSummary = {
  unitId: string;
  title: string;
  description: string | null;
  instructions: string | null;
  priority: string;
  kind: string;
  status: string;
  startDate: string | null;
  startDateKey: string | null;
  dueDate: string | null;
  dueDateKey: string | null;
  workDate: string | null;
  workDateKey: string | null;
  assigneeUnitId: string | null;
  assigneeName: string | null;
  createdByUnitId: string | null;
  createdByName: string | null;
  caseUnitId: string | null;
  caseNumber: string | null;
  notes: string | null;
  finishNote: string | null;
  /** Latest progress note / remark (from history), when loaded. */
  lastProgressNote: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OfficeTaskSummaryExtras = {
  assigneeName?: string | null;
  createdByUnitId?: string | null;
  createdByName?: string | null;
  caseNumber?: string | null;
  lastProgressNote?: string | null;
};

export function toOfficeTaskSummary(
  item: OfficeTask,
  extras?: OfficeTaskSummaryExtras
): OfficeTaskSummary {
  return {
    unitId: item.unitId,
    title: item.title,
    description: item.description ?? null,
    instructions: item.instructions ?? null,
    priority: item.priority ?? "medium",
    kind: item.kind,
    status: normalizeTaskStatus(item.status),
    startDate: item.startDate ? item.startDate.toISOString() : null,
    startDateKey: item.startDate ? istDateKey(item.startDate) : null,
    dueDate: item.dueDate ? item.dueDate.toISOString() : null,
    dueDateKey: item.dueDate ? istDateKey(item.dueDate) : null,
    workDate: item.workDate ? item.workDate.toISOString() : null,
    workDateKey: item.workDate ? istDateKey(item.workDate) : null,
    assigneeUnitId: item.assigneeUnitId,
    assigneeName: extras?.assigneeName ?? null,
    createdByUnitId: extras?.createdByUnitId ?? null,
    createdByName: extras?.createdByName ?? null,
    caseUnitId: item.caseUnitId,
    caseNumber: extras?.caseNumber ?? null,
    notes: item.notes,
    finishNote: item.finishNote,
    lastProgressNote: extras?.lastProgressNote ?? null,
    completedAt: item.completedAt ? item.completedAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export type OfficeTaskProgressSummary = {
  unitId: string;
  taskUnitId: string;
  actorUnitId: string;
  actorName: string | null;
  fromStatus: string | null;
  toStatus: string;
  progressNote: string | null;
  remarks: string | null;
  createdAt: string;
};

export function toOfficeTaskProgressSummary(
  row: OfficeTaskProgress,
  actorName?: string | null
): OfficeTaskProgressSummary {
  return {
    unitId: row.unitId,
    taskUnitId: row.taskUnitId,
    actorUnitId: row.actorUnitId,
    actorName: actorName ?? null,
    fromStatus: row.fromStatus ? normalizeTaskStatus(row.fromStatus) : null,
    toStatus: normalizeTaskStatus(row.toStatus),
    progressNote: row.progressNote,
    remarks: row.remarks,
    createdAt: row.createdAt.toISOString(),
  };
}
