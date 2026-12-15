import { apiHandler, jsonOk, parseBody } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { renameChatGroupSchema } from "@/lib/validations/chat.schema";
import {
  buildThreadDetail,
  displayName,
  loadGroupAsAdmin,
  postSystemMessage,
  requireChatUser,
} from "@/features/chat/server/chat";

/** Rename a group — group admins only. */
export const PATCH = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const res = await loadGroupAsAdmin(user, unitId);
  if (!res.thread) return res.response;

  const parsed = parseBody(renameChatGroupSchema, await request.json());
  if (!parsed.success) return parsed.response;
  const { name } = parsed.data;

  if (name !== res.thread.name) {
    const thread = await prisma.chatThread.update({
      where: { id: res.thread.id },
      data: { name },
    });
    await Promise.all([
      postSystemMessage(thread, `${displayName(user)} renamed the group to “${name}”`),
      writeAudit({
        actorUnitId: user.unitId,
        action: "chat_group.rename",
        entity: "ChatThread",
        entityUnitId: thread.unitId,
        meta: { before: { name: res.thread.name }, after: { name } },
      }),
    ]);
  }
  return jsonOk({ thread: await buildThreadDetail(user, res.member) });
});
