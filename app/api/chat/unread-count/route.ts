import { apiHandler, jsonOk } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import {
  ACTIVE_MEMBER,
  countUnread,
  requireChatUser,
} from "@/features/chat/server/chat";

/** Total unread chat messages for the sidebar badge. */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const memberships = await prisma.chatMember.findMany({
    where: { userId: user.id, ...ACTIVE_MEMBER },
  });
  const counts = await Promise.all(memberships.map((m) => countUnread(m, user.id)));
  return jsonOk({ count: counts.reduce((a, b) => a + b, 0) });
});
