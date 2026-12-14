import { apiHandler, jsonOk } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { loadMembership, requireChatUser } from "@/features/chat/server/chat";

/** Mark everything in this conversation as read for me. */
export const POST = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const res = await loadMembership(user, unitId);
  if (!res.member) return res.response;

  await prisma.chatMember.update({
    where: { id: res.member.id },
    data: { lastReadAt: new Date() },
  });
  return jsonOk({ ok: true });
});
