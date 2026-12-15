import { apiHandler, jsonFail, jsonOk, parseBody } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { writeAudit } from "@/lib/audit";
import { createChatGroupSchema } from "@/lib/validations/chat.schema";
import { canCreateGroup } from "@/features/chat/lib/types";
import {
  buildThreadDetail,
  displayName,
  findChatPeers,
  postSystemMessage,
  requireChatUser,
} from "@/features/chat/server/chat";

/** Create a group chat — admin / sub_admin only. Creator becomes group admin. */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;
  if (!canCreateGroup(user.roles)) {
    return jsonFail("FORBIDDEN", "Only admins can create groups", 403);
  }

  const parsed = parseBody(createChatGroupSchema, await request.json());
  if (!parsed.success) return parsed.response;
  const { name } = parsed.data;

  const peers = (await findChatPeers(parsed.data.memberUnitIds)).filter(
    (p) => p.id !== user.id
  );
  if (!peers.length) {
    return jsonFail("VALIDATION", "Add at least one active staff member", 400);
  }

  const unitId = await nextUnitId("chatThread");
  const thread = await prisma.chatThread.create({
    data: {
      unitId,
      kind: "group",
      pairKey: `group:${unitId}`,
      name,
      createdById: user.id,
    },
  });
  const now = new Date();
  await prisma.chatMember.createMany({
    data: [
      { u: user, role: "admin" },
      ...peers.map((u) => ({ u, role: "member" })),
    ].map(({ u, role }) => ({
      threadId: thread.id,
      threadUnitId: thread.unitId,
      userId: u.id,
      userUnitId: u.unitId,
      role,
      lastReadAt: u.id === user.id ? now : null,
      leftAt: null,
    })),
  });
  await Promise.all([
    postSystemMessage(thread, `${displayName(user)} created group “${name}”`),
    writeAudit({
      actorUnitId: user.unitId,
      action: "chat_group.create",
      entity: "ChatThread",
      entityUnitId: thread.unitId,
      meta: { name, memberUnitIds: peers.map((p) => p.unitId) },
    }),
  ]);

  const me = await prisma.chatMember.findUnique({
    where: { threadId_userId: { threadId: thread.id, userId: user.id } },
  });
  return jsonOk({ thread: await buildThreadDetail(user, me!) }, 201);
});
