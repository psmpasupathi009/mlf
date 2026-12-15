import { apiHandler, jsonFail, jsonOk, parseBody } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { addChatGroupMembersSchema } from "@/lib/validations/chat.schema";
import {
  buildThreadDetail,
  displayName,
  findChatPeers,
  joinNames,
  loadGroupAsAdmin,
  postSystemMessage,
  requireChatUser,
} from "@/features/chat/server/chat";

/** Add people to a group — group admins only. Re-adds people who left. */
export const POST = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const res = await loadGroupAsAdmin(user, unitId);
  if (!res.thread) return res.response;

  const parsed = parseBody(addChatGroupMembersSchema, await request.json());
  if (!parsed.success) return parsed.response;

  const peers = await findChatPeers(parsed.data.memberUnitIds);
  const existing = await prisma.chatMember.findMany({
    where: { threadId: res.thread.id, userId: { in: peers.map((p) => p.id) } },
  });
  const now = new Date();
  const added: typeof peers = [];

  const writes: Promise<unknown>[] = [];
  for (const p of peers) {
    const row = existing.find((m) => m.userId === p.id);
    if (row && !row.leftAt) continue; // already in the group
    if (row) {
      writes.push(prisma.chatMember.update({
        where: { id: row.id },
        data: { leftAt: null, role: "member", joinedAt: now, lastReadAt: now },
      }));
    } else {
      writes.push(prisma.chatMember.create({
        data: {
          threadId: res.thread.id,
          threadUnitId: res.thread.unitId,
          userId: p.id,
          userUnitId: p.unitId,
          role: "member",
          lastReadAt: now,
          leftAt: null,
        },
      }));
    }
    added.push(p);
  }
  await Promise.all(writes);

  if (!added.length) {
    return jsonFail("VALIDATION", "Everyone picked is already in the group", 400);
  }

  await Promise.all([
    postSystemMessage(
      res.thread,
      `${displayName(user)} added ${joinNames(added.map(displayName))}`
    ),
    writeAudit({
      actorUnitId: user.unitId,
      action: "chat_group.add_members",
      entity: "ChatThread",
      entityUnitId: res.thread.unitId,
      meta: { memberUnitIds: added.map((p) => p.unitId) },
    }),
  ]);

  return jsonOk({ thread: await buildThreadDetail(user, res.member) });
});
