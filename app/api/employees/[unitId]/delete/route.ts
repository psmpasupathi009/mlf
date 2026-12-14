import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { writeAudit, pickAuditFields } from "@/lib/audit";
import { wouldRemoveLastAdmin, requireAdminToManageAdmin } from "@/lib/rbac/employee-guards";

/**
 * Delete an employee (employees.delete) — SOFT delete. The user row is kept
 * for history (their name still shows on old tasks, hearings, audit); it is
 * set inactive (cannot sign in), marked `deletedAt`, and hidden from the site.
 */
export const POST = apiHandler(async (request, context) => {
  const { user, response } = await requirePerm(request, "employees", "delete");
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const target = unitId ? await prisma.user.findUnique({ where: { unitId } }) : null;
  if (!target || target.deletedAt) return jsonFail("NOT_FOUND", "Employee not found", 404);

  if (target.id === user.id) {
    return jsonFail("FORBIDDEN", "You can’t delete your own account", 403);
  }
  const manageMsg = requireAdminToManageAdmin(user, target);
  if (manageMsg) return jsonFail("FORBIDDEN", manageMsg, 403);
  if (await wouldRemoveLastAdmin(target, false, target.roles)) {
    return jsonFail("CONFLICT", "This is the last active admin — assign another admin first", 409);
  }

  await prisma.user.update({
    where: { id: target.id },
    data: {
      isActive: false,
      deletedAt: new Date(),
      deletedById: user.id,
      // Kill any open sessions immediately.
      sessionVersion: { increment: 1 },
    },
  });

  await writeAudit({
    actorUnitId: user.unitId,
    action: "employee.delete",
    entity: "User",
    entityUnitId: target.unitId,
    meta: {
      before: pickAuditFields(target as Record<string, unknown>, [
        "name",
        "mobile",
        "roles",
        "designation",
        "isActive",
      ] as const),
      softDelete: true,
    },
  });

  return jsonOk({ deleted: true, unitId: target.unitId });
});
