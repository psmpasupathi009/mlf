import type { OfficeTask, Prisma } from "@prisma/client";
import { apiHandler, jsonFail, jsonOk, jsonOkList, parsePagination } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { writeAudit, pickAuditFields } from "@/lib/audit";
import { createOfficeTaskSchema } from "@/lib/validations/tasks.schema";
import { enrichTasks } from "@/features/tasks/server/enrich";
import { buildTaskListWhere } from "@/features/tasks/server/list-where";
import { istDateKey, istDayBounds } from "@/lib/utils/ist";
import { notifyUser, scheduleNotify } from "@/lib/notifications/notify";
import { isStaffUser } from "@/lib/auth/client-portal";

const TASK_CREATE_AUDIT_KEYS = [
  "title",
  "description",
  "priority",
  "kind",
  "status",
  "startDate",
  "dueDate",
  "workDate",
  "assigneeUnitId",
  "caseUnitId",
  "instructions",
  "notes",
] as const;

/**
 * GET /api/tasks — company-wide work list for anyone with tasks.view.
 * Query: tab=all|pending|completed, status, kind, workDate, assigneeUnitId,
 * createdByUnitId, mine=1, priority, due=overdue|today, from/to, q.
 */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "tasks", "view");
  if (!user) return response;

  const { searchParams } = new URL(request.url);
  const { page, pageSize, skip } = parsePagination(searchParams);
  const where = await buildTaskListWhere(searchParams, user);

  const sort = searchParams.get("sort")?.trim();
  const orderBy: Prisma.OfficeTaskOrderByWithRelationInput[] =
    sort === "due"
      ? [{ dueDate: "asc" }, { createdAt: "desc" }]
      : sort === "completed"
        ? [{ completedAt: "desc" }, { updatedAt: "desc" }]
        : [{ createdAt: "desc" }];

  const [rows, total] = await Promise.all([
    prisma.officeTask.findMany({ where, orderBy, skip, take: pageSize }),
    prisma.officeTask.count({ where }),
  ]);

  return jsonOkList(await enrichTasks(rows), { page, pageSize, total });
});

export const POST = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "tasks", "create");
  if (!user) return response;

  const raw = await request.json();
  const parsed = createOfficeTaskSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonFail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400,
      parsed.error.issues
    );
  }
  const input = parsed.data;

  let caseUnitId: string | undefined;
  if (input.caseUnitId) {
    const caseItem = await prisma.case.findUnique({
      where: { unitId: input.caseUnitId },
      select: { unitId: true },
    });
    if (!caseItem) return jsonFail("VALIDATION", "Case not found", 400);
    caseUnitId = caseItem.unitId;
  }

  // New work starts pending; only editors may create already-closed rows.
  const status = input.status ?? "pending";
  const todayStart = istDayBounds(istDateKey()).start;
  const startDate = input.startDate ?? todayStart;
  const workDate = input.workDate ?? startDate;

  type Target = { assigneeUnitId: string; assigneeId: string };
  let targets: Target[] = [];

  if (input.assignToAllStaff) {
    const staff = await prisma.user.findMany({
      where: { isActive: true, NOT: { roles: { equals: ["client"] } } },
      select: { id: true, unitId: true, roles: true },
      orderBy: { name: "asc" },
    });
    targets = staff
      .filter((p) => isStaffUser(p.roles))
      .map((p) => ({ assigneeUnitId: p.unitId, assigneeId: p.id }));
    if (targets.length === 0) {
      return jsonFail("VALIDATION", "No active staff to assign", 400);
    }
  } else if (input.assigneeUnitId) {
    const person = await prisma.user.findUnique({
      where: { unitId: input.assigneeUnitId },
      select: { id: true, unitId: true, isActive: true, roles: true },
    });
    if (!person || !person.isActive || !isStaffUser(person.roles)) {
      return jsonFail("VALIDATION", "Assignee not found", 400);
    }
    targets = [{ assigneeUnitId: person.unitId, assigneeId: person.id }];
  } else {
    return jsonFail("VALIDATION", "Pick an employee to assign this work to", 400);
  }

  const createdRows: OfficeTask[] = [];
  for (const target of targets) {
    const unitId = await nextUnitId("officeTask");
    const created = await prisma.officeTask.create({
      data: {
        unitId,
        title: input.title,
        description: input.description || undefined,
        instructions: input.instructions || undefined,
        priority: input.priority ?? "medium",
        kind: input.kind ?? "general",
        status,
        startDate,
        dueDate: input.dueDate ?? undefined,
        workDate,
        assigneeUnitId: target.assigneeUnitId,
        assigneeId: target.assigneeId,
        caseUnitId,
        notes: input.notes || undefined,
        finishNote: input.finishNote || undefined,
        completedAt: status === "completed" ? new Date() : undefined,
        createdById: user.id,
      },
    });
    createdRows.push(created);

    await prisma.officeTaskProgress.create({
      data: {
        unitId: await nextUnitId("officeTaskProgress"),
        taskUnitId: created.unitId,
        actorId: user.id,
        actorUnitId: user.unitId,
        fromStatus: null,
        toStatus: status,
        remarks: "Assigned",
      },
    });

    await writeAudit({
      actorUnitId: user.unitId,
      action: "task.create",
      entity: "OfficeTask",
      entityUnitId: created.unitId,
      meta: {
        after: pickAuditFields(
          created as Record<string, unknown>,
          TASK_CREATE_AUDIT_KEYS
        ),
        ...(input.assignToAllStaff ? { assignToAllStaff: true } : {}),
      },
    });

    if (target.assigneeId !== user.id) {
      scheduleNotify(async () => {
        await notifyUser({
          userId: target.assigneeId,
          userUnitId: target.assigneeUnitId,
          type: "task_assigned",
          title: `Work assigned: ${created.title}`,
          body: created.description ?? created.notes ?? null,
          href: `/tasks?q=${encodeURIComponent(created.unitId)}&tab=all`,
          meta: { taskUnitId: created.unitId },
        });
      });
    }
  }

  const summaries = await enrichTasks(createdRows);
  return jsonOk(
    { task: summaries[0], tasks: summaries, createdCount: summaries.length },
    201
  );
});
