import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { writeAudit, pickAuditFields } from "@/lib/audit";
import { canMutateDocument } from "@/features/documents/server/access";

export const DELETE = apiHandler(async (request, context) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const doc = unitId
    ? await prisma.document.findUnique({ where: { unitId } })
    : null;
  if (!doc) return jsonFail("NOT_FOUND", "Document not found", 404);

  if (!(await canMutateDocument(user, doc))) {
    return jsonFail("FORBIDDEN", "You don’t have access. Ask admin.", 403);
  }

  // Soft delete: keep the record and the stored file; hide it from the site.
  await prisma.document.update({
    where: { id: doc.id },
    data: { deletedAt: new Date() },
  });

  await writeAudit({
    actorUnitId: user.unitId,
    action: "document.delete",
    entity: "Document",
    entityUnitId: doc.unitId,
    meta: {
      before: pickAuditFields(doc as Record<string, unknown>, [
        "title",
        "docType",
        "notes",
        "caseUnitId",
        "clientUnitId",
        "mimeType",
        "size",
        "originalName",
      ] as const),
    },
  });

  return jsonOk({ deleted: true, unitId: doc.unitId });
});
