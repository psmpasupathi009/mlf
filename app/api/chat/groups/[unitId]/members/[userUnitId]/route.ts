import { apiHandler, jsonFail, jsonOk, parseBody } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { setChatMemberRoleSchema } from "@/lib/validations/chat.schema";
import {
  ACTIVE_MEMBER,
  activeMembers,
  buildThreadDetail,
  displayName,
  loadGroupAsAdmin,
  loadMembership,
  postSystemMessage,
  requireChatUser,
} from "@/features/chat/server/chat";

async function loadTarget(threadId: string, userUnitId: string | undefined) {
  if (!userUnitId) return null;
  const target = await prisma.chatMember.findFirst({
    where: { threadId, userUnitId, ...ACTIVE_MEMBER },
  });
  if (!target) return null;
  const u = await prisma.user.findUnique({ where: { id: target.userId } });
  return { target, name: u ? displayName(u) : userUnitId };
}

/**
 * Remove a member (group admin) or leave the group (yourself).
 * If the last group admin leaves, the longest-standing member becomes admin.
 */
export const DELETE = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId, userUnitId } = (await context.params) ?? {};
  const leaving = userUnitId === user.unitId;
  const res = leaving
    ? await loadMembership(user, unitId)
    : await loadGroupAsAdmin(user, unitId);
  if (!res.thread) return res.response;
  if (res.thread.kind !== "group") {
    return jsonFail("VALIDATION", "This is not a group", 400);
  }

  const found = await loadTarget(res.thread.id, userUnitId);
  if (!found) return jsonFail("NOT_FOUND", "Member not found", 404);

  await prisma.chatMember.update({
    where: { id: found.target.id },
    data: { leftAt: new Date(), role: "member" },
  });

  const rest = await activeMembers(res.thread.id);
  if (rest.length && !rest.some((m) => m.role === "admin")) {
    await prisma.chatMember.update({
      where: { id: rest[0].id },
      data: { role: "admin" },
    });
  }

  await Promise.all([
    postSystemMessage(
      res.thread,
      leaving
        ? `${found.name} left`
        : `${displayName(user)} removed ${found.name}`
    ),
    writeAudit({
      actorUnitId: user.unitId,
      action: leaving ? "chat_group.leave" : "chat_group.remove_member",
      entity: "ChatThread",
      entityUnitId: res.thread.unitId,
      meta: { memberUnitId: userUnitId },
    }),
  ]);

  if (leaving) return jsonOk({ left: true });
  return jsonOk({ thread: await buildThreadDetail(user, res.member) });
});

/** Make / remove group admin — group admins only. */
export const PATCH = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId, userUnitId } = (await context.params) ?? {};
  const res = await loadGroupAsAdmin(user, unitId);
  if (!res.thread) return res.response;

  const parsed = parseBody(setChatMemberRoleSchema, await request.json());
  if (!parsed.success) return parsed.response;
  const { role } = parsed.data;

  const found = await loadTarget(res.thread.id, userUnitId);
  if (!found) return jsonFail("NOT_FOUND", "Member not found", 404);

  if (found.target.role !== role) {
    if (role === "member") {
      const admins = (await activeMembers(res.thread.id)).filter(
        (m) => m.role === "admin"
      );
      if (admins.length <= 1) {
        return jsonFail("VALIDATION", "A group needs at least one admin", 400);
      }
    }
    await prisma.chatMember.update({
      where: { id: found.target.id },
      data: { role },
    });
    await Promise.all([
      postSystemMessage(
        res.thread,
        role === "admin"
          ? `${displayName(user)} made ${found.name} a group admin`
          : `${found.name} is no longer a group admin`
      ),
      writeAudit({
        actorUnitId: user.unitId,
        action: "chat_group.role",
        entity: "ChatThread",
        entityUnitId: res.thread.unitId,
        meta: { memberUnitId: userUnitId, role },
      }),
    ]);
  }

  const me = await prisma.chatMember.findUnique({ where: { id: res.member.id } });
  return jsonOk({ thread: await buildThreadDetail(user, me ?? res.member) });
});
