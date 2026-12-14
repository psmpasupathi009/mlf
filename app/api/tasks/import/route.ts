import { createImportHandler } from "@/lib/imports/run-import";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import {
  importTasksSchema,
  officeTaskKindEnum,
  officeTaskPriorityEnum,
} from "@/lib/validations/tasks.schema";
import { parseIstDateInput } from "@/lib/utils/ist";
import { notifyUser, scheduleNotify } from "@/lib/notifications/notify";
import { findCaseByUnitId, findUserByUnitId } from "@/lib/imports/lookups";
import { IMPORT_TASK_COLUMNS } from "@/lib/imports/columns";

export const POST = createImportHandler({
  perm: ["tasks", "create"],
  schema: importTasksSchema,
  columns: IMPORT_TASK_COLUMNS,
  audit: { action: "task.import", entity: "OfficeTask" },
  async processRows(rows, { user, dryRun }) {
    const results = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const rowNum = i + 2;

      const workDate = parseIstDateInput(row.workDate);
      if (!workDate) {
        results.push({
          row: rowNum,
          unitId: null,
          status: "error" as const,
          message: "Invalid workDate (use YYYY-MM-DD)",
        });
        continue;
      }

      let kind = "allotment";
      if (row.kind?.trim()) {
        const kindParsed = officeTaskKindEnum.safeParse(row.kind.trim());
        if (!kindParsed.success) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: `Invalid kind: ${row.kind}`,
          });
          continue;
        }
        kind = kindParsed.data;
      }

      let priority = "medium";
      if (row.priority?.trim()) {
        const p = officeTaskPriorityEnum.safeParse(row.priority.trim().toLowerCase());
        if (!p.success) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: `Invalid priority: ${row.priority} (low / medium / high)`,
          });
          continue;
        }
        priority = p.data;
      }

      let dueDate: Date | undefined;
      if (row.dueDate?.trim()) {
        const parsedDue = parseIstDateInput(row.dueDate.trim());
        if (!parsedDue) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: "Invalid dueDate (use YYYY-MM-DD)",
          });
          continue;
        }
        dueDate = parsedDue;
      }

      let assigneeId: string | undefined;
      let assigneeUnitId: string | undefined;
      if (row.assigneeUnitId?.trim()) {
        const person = await findUserByUnitId(row.assigneeUnitId);
        if (!person) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: `Assignee not found: ${row.assigneeUnitId}`,
          });
          continue;
        }
        assigneeId = person.id;
        assigneeUnitId = person.unitId;
      }

      let caseUnitId: string | undefined;
      if (row.caseUnitId?.trim()) {
        const caseItem = await findCaseByUnitId(row.caseUnitId);
        if (!caseItem) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: `Case not found: ${row.caseUnitId}`,
          });
          continue;
        }
        caseUnitId = caseItem.unitId;
      }

      if (dryRun) {
        results.push({
          row: rowNum,
          unitId: null,
          status: "ok" as const,
          message: `Will create · ${kind} · ${row.workDate}`,
        });
        continue;
      }

      try {
        const unitId = await nextUnitId("officeTask");
        const created = await prisma.officeTask.create({
          data: {
            unitId,
            title: row.title,
            kind,
            status: "pending",
            priority,
            description: row.description?.trim() || undefined,
            startDate: workDate,
            dueDate,
            workDate,
            assigneeUnitId,
            assigneeId,
            caseUnitId,
            createdById: user.id,
          },
        });

        if (assigneeId && assigneeId !== user.id && assigneeUnitId) {
          scheduleNotify(async () => {
            await notifyUser({
              userId: assigneeId!,
              userUnitId: assigneeUnitId!,
              type: "task_assigned",
              title: `Work assigned: ${created.title}`,
              body: created.description ?? null,
              href: `/tasks?q=${encodeURIComponent(created.unitId)}&tab=all`,
              meta: { taskUnitId: created.unitId },
            });
          });
        }

        await prisma.officeTaskProgress.create({
          data: {
            unitId: await nextUnitId("officeTaskProgress"),
            taskUnitId: created.unitId,
            actorId: user.id,
            actorUnitId: user.unitId,
            fromStatus: null,
            toStatus: "pending",
            remarks: "Assigned (CSV import)",
          },
        });

        results.push({
          row: rowNum,
          unitId: created.unitId,
          status: "ok" as const,
          message: "Created",
        });
      } catch {
        results.push({
          row: rowNum,
          unitId: null,
          status: "error" as const,
          message: "Failed to save row",
        });
      }
    }

    return results;
  },
});
