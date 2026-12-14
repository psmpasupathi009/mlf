import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requirePerm, requireUser } from "@/lib/api/guard";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { writeAudit, pickAuditFields, diffAudit } from "@/lib/audit";
import {
  ASSIGNEE_UPDATE_KEYS,
  updateOfficeTaskSchema,
} from "@/lib/validations/tasks.schema";
import { enrichTask } from "@/features/tasks/server/enrich";
import { notifyTaskAdmins } from "@/features/tasks/server/notify-admins";
import { notifyUser, scheduleNotify } from "@/lib/notifications/notify";
import { isStaffUser } from "@/lib/auth/client-portal";
import {
  ASSIGNEE_TASK_STATUSES,
  TASK_STATUS_LABELS,
  normalizeTaskStatus,
} from "@/features/tasks/lib/status";

const TASK_AUDIT_KEYS = [
  "title",
  "description",
  "instructions",
  "priority",
  "kind",
  "status",
  "startDate",
  "dueDate",
  "workDate",
  "assigneeUnitId",
  "caseUnitId",
  "notes",
  "finishNote",
  "completedAt",
] as const;

const clean = (v: string | undefined) =>
  v === undefined ? undefined : v.trim() === "" ? null : v.trim();

/** GET /api/tasks/[unitId] — one task (tasks.view). */
export const GET = apiHandler(async (request, context) => {
  const { user, response } = await requirePerm(request, "tasks", "view");
  if (!user) return response;
  const { unitId } = (await context.params) ?? {};
  const item = unitId
    ? await prisma.officeTask.findUnique({ where: { unitId } })
    : null;
  if (!item) return jsonFail("NOT_FOUND", "Task not found", 404);
  return jsonOk({ task: await enrichTask(item) });
});

/**
 * PATCH /api/tasks/[unitId]
 * - tasks.edit: edit / reassign / cancel any task.
 * - Assignee (no tasks.edit): own task only — status among the work statuses
 *   plus progress note / remarks. Nothing else.
 */
export const PATCH = apiHandler(async (request, context) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const item = unitId
    ? await prisma.officeTask.findUnique({ where: { unitId } })
    : null;
  if (!item) return jsonFail("NOT_FOUND", "Task not found", 404);

  const raw = await request.json();
  const parsed = updateOfficeTaskSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonFail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400,
      parsed.error.issues
    );
  }
  const input = parsed.data;

  const canEdit = await hasPermission(user.id, "tasks", "edit");
  const isAssignee = item.assigneeUnitId === user.unitId;
  const providedKeys = (Object.keys(input) as (keyof typeof input)[]).filter(
    (k) => input[k] !== undefined
  );

  if (!canEdit) {
    if (!isAssignee) {
      return jsonFail(
        "FORBIDDEN",
        "Only the assigned employee or an admin can update this work.",
        403
      );
    }
    const allowed = new Set<string>(ASSIGNEE_UPDATE_KEYS);
    const extra = providedKeys.filter((k) => !allowed.has(k));
    if (extra.length > 0) {
      return jsonFail(
        "FORBIDDEN",
        "You can only change status and add progress on your own work.",
        403
      );
    }
    if (
      input.status &&
      !(ASSIGNEE_TASK_STATUSES as readonly string[]).includes(input.status)
    ) {
      return jsonFail("FORBIDDEN", "Ask an admin to cancel this work.", 403);
    }
    if (normalizeTaskStatus(item.status) === "cancelled") {
      return jsonFail("CONFLICT", "This work was cancelled.", 409);
    }
  }

  const fromStatus = normalizeTaskStatus(item.status);
  const nextStatus = input.status ?? fromStatus;
  const statusChanged = nextStatus !== fromStatus;
  const progressNote = clean(input.progressNote);
  const remarks = clean(input.remarks);
  let finishNote = clean(input.finishNote);

  if (!statusChanged && !progressNote && !remarks && providedKeys.length > 0) {
    // Pure field edit (editors) — fine. For assignees there must be content.
    if (!canEdit) {
      return jsonFail("VALIDATION", "Add a progress note or change the status", 400);
    }
  }

  if (statusChanged && nextStatus === "completed") {
    const note = finishNote || progressNote || remarks || item.finishNote?.trim();
    if (!note) {
      return jsonFail(
        "VALIDATION",
        "Add a short completion note before marking completed",
        400
      );
    }
    finishNote = finishNote ?? note;
  }

  let assigneeUpdate:
    | { assigneeUnitId: string | null; assigneeId: string | null }
    | undefined;
  if (input.assigneeUnitId !== undefined) {
    if (input.assigneeUnitId === "") {
      return jsonFail("VALIDATION", "Work must stay assigned to an employee", 400);
    }
    const person = await prisma.user.findUnique({
      where: { unitId: input.assigneeUnitId },
      select: { id: true, unitId: true, isActive: true, roles: true },
    });
    if (!person || !person.isActive || !isStaffUser(person.roles)) {
      return jsonFail("VALIDATION", "Assignee not found", 400);
    }
    assigneeUpdate = { assigneeUnitId: person.unitId, assigneeId: person.id };
  }

  let nextCaseUnitId: string | null | undefined =
    input.caseUnitId === undefined
      ? undefined
      : input.caseUnitId === ""
        ? null
        : input.caseUnitId;
  if (typeof nextCaseUnitId === "string") {
    const caseItem = await prisma.case.findUnique({
      where: { unitId: nextCaseUnitId },
      select: { unitId: true },
    });
    if (!caseItem) return jsonFail("VALIDATION", "Case not found", 400);
    nextCaseUnitId = caseItem.unitId;
  }

  const completedAt =
    nextStatus === "completed"
      ? statusChanged
        ? new Date()
        : item.completedAt
      : null;

  const before = pickAuditFields(item as Record<string, unknown>, TASK_AUDIT_KEYS);

  const updated = await prisma.officeTask.update({
    where: { id: item.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: clean(input.description) }
        : {}),
      ...(input.instructions !== undefined
        ? { instructions: clean(input.instructions) }
        : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.kind !== undefined ? { kind: input.kind } : {}),
      // Always persist the normalized status (migrates legacy rows on touch).
      status: nextStatus,
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      ...(input.workDate !== undefined ? { workDate: input.workDate } : {}),
      ...(assigneeUpdate ?? {}),
      ...(nextCaseUnitId !== undefined ? { caseUnitId: nextCaseUnitId } : {}),
      ...(input.notes !== undefined ? { notes: clean(input.notes) } : {}),
      ...(finishNote !== undefined ? { finishNote } : {}),
      completedAt,
    },
  });

  if (statusChanged || progressNote || remarks) {
    await prisma.officeTaskProgress.create({
      data: {
        unitId: await nextUnitId("officeTaskProgress"),
        taskUnitId: updated.unitId,
        actorId: user.id,
        actorUnitId: user.unitId,
        fromStatus,
        toStatus: nextStatus,
        progressNote: progressNote ?? (statusChanged && nextStatus === "completed" ? finishNote : null),
        remarks,
      },
    });
  }

  const after = pickAuditFields(updated as Record<string, unknown>, TASK_AUDIT_KEYS);
  await writeAudit({
    actorUnitId: user.unitId,
    action: "task.update",
    entity: "OfficeTask",
    entityUnitId: updated.unitId,
    meta: {
      before,
      after,
      changes: diffAudit(before, after),
      ...(canEdit ? {} : { selfUpdate: true }),
    },
  });

  // Notifications (lean): new assignee; admins on assignee progress; the
  // assignee when someone else changes their status.
  const assigneeChanged =
    assigneeUpdate?.assigneeId &&
    assigneeUpdate.assigneeId !== item.assigneeId &&
    assigneeUpdate.assigneeId !== user.id;
  if (assigneeChanged) {
    scheduleNotify(() =>
      notifyUser({
        userId: assigneeUpdate!.assigneeId!,
        userUnitId: assigneeUpdate!.assigneeUnitId!,
        type: "task_assigned",
        title: `Work assigned: ${updated.title}`,
        body: updated.description ?? updated.notes ?? null,
        href: `/tasks?q=${encodeURIComponent(updated.unitId)}&tab=all`,
        meta: { taskUnitId: updated.unitId },
      })
    );
  }

  if (statusChanged || progressNote || remarks) {
    const label = TASK_STATUS_LABELS[nextStatus];
    const note = progressNote || remarks || null;
    if (isAssignee) {
      scheduleNotify(() =>
        notifyTaskAdmins(updated, {
          actorId: user.id,
          type: nextStatus === "completed" && statusChanged ? "task_done" : "task_updated",
          title:
            nextStatus === "completed" && statusChanged
              ? `Work completed: ${updated.title}`
              : `Work ${statusChanged ? `→ ${label}` : "progress"}: ${updated.title}`,
          body: `${user.name ?? user.unitId}${note ? ` — ${note}` : ""}`,
        })
      );
    } else if (statusChanged && updated.assigneeId && updated.assigneeUnitId && !assigneeChanged) {
      scheduleNotify(() =>
        notifyUser({
          userId: updated.assigneeId!,
          userUnitId: updated.assigneeUnitId!,
          type: "task_updated",
          title: `Work ${label.toLowerCase()}: ${updated.title}`,
          body: note,
          href: `/tasks?q=${encodeURIComponent(updated.unitId)}&tab=all`,
          meta: { taskUnitId: updated.unitId },
        })
      );
    }
  }

  return jsonOk({ task: await enrichTask(updated) });
});
