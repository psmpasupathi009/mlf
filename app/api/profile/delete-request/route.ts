import { z } from "zod";
import { apiHandler, jsonOk, parseBody } from "@/lib/api/response";
import { requireUser } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { isClientOnlyUser } from "@/lib/auth/client-portal";
import { findUsersByRoles, notifyUsers } from "@/lib/notifications/notify";

const bodySchema = z.object({ reason: z.string().trim().max(500).optional() });

const ACTION = "account.delete_request";
const REPEAT_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * "Delete my account" from the mobile app (required by Google Play / App Store).
 * Records the request in the audit log and notifies admins, who deactivate / delete
 * the login (see /legal/delete-account for what is kept). Repeats within 24 h are ignored.
 */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  const parsed = parseBody(bodySchema, await request.json().catch(() => ({})));
  if (!parsed.success) return parsed.response;

  const recent = await prisma.auditLog.findFirst({
    where: {
      action: ACTION,
      actorUnitId: user.unitId,
      createdAt: { gte: new Date(Date.now() - REPEAT_WINDOW_MS) },
    },
    select: { id: true },
  });
  if (recent) return jsonOk({ requested: true, alreadyRequested: true });

  const client = isClientOnlyUser(user.roles);
  const who = user.name?.trim() || user.unitId;

  await writeAudit({
    actorUnitId: user.unitId,
    action: ACTION,
    entity: client ? "Client" : "User",
    entityUnitId: client ? (user.clientUnitId ?? user.unitId) : user.unitId,
    meta: { reason: parsed.data.reason ?? null, roles: user.roles },
  });

  const admins = await findUsersByRoles(["admin"]);
  await notifyUsers(
    admins.map((a) => ({
      userId: a.id,
      userUnitId: a.unitId,
      type: "system",
      title: "Account deletion requested",
      body: `${who} (${client ? (user.clientUnitId ?? user.unitId) : user.unitId}) asked to delete their account.${
        parsed.data.reason ? ` Reason: ${parsed.data.reason}` : ""
      }`,
      href: client && user.clientUnitId ? `/clients/${user.clientUnitId}` : `/employees/${user.unitId}`,
    }))
  );

  return jsonOk({ requested: true, alreadyRequested: false });
});
