import { Prisma } from "@prisma/client";
import { apiHandler, jsonFail, jsonOk, parseBody } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { openDirectThreadSchema } from "@/lib/validations/chat.schema";
import { pairKeyFor } from "@/features/chat/lib/types";
import {
  buildSummaries,
  ACTIVE_MEMBER,
  buildThreadDetail,
  findChatPeers,
  requireChatUser,
} from "@/features/chat/server/chat";

/** My conversations (private + groups), newest first. */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const memberships = await prisma.chatMember.findMany({
    where: { userId: user.id, ...ACTIVE_MEMBER },
  });
  return jsonOk({ threads: await buildSummaries(user, memberships) });
});

/** Open (get or create) a private chat with another staff member. */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const parsed = parseBody(openDirectThreadSchema, await request.json());
  if (!parsed.success) return parsed.response;

  const [peer] = await findChatPeers([parsed.data.userUnitId]);
  if (!peer) return jsonFail("NOT_FOUND", "Person not found", 404);
  if (peer.id === user.id) {
    return jsonFail("VALIDATION", "You can’t chat with yourself", 400);
  }

  const pairKey = pairKeyFor(user.id, peer.id);
  let thread = await prisma.chatThread.findUnique({ where: { pairKey } });

  if (!thread) {
    try {
      const unitId = await nextUnitId("chatThread");
      thread = await prisma.chatThread.create({
        data: { unitId, kind: "direct", pairKey, createdById: user.id },
      });
      await prisma.chatMember.createMany({
        data: [user, peer].map((u) => ({
          threadId: thread!.id,
          threadUnitId: thread!.unitId,
          userId: u.id,
          userUnitId: u.unitId,
          role: "member",
          lastReadAt: null,
          leftAt: null,
        })),
      });
    } catch (e) {
      // Both people opened the chat at the same moment — use the winner.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        thread = await prisma.chatThread.findUnique({ where: { pairKey } });
      } else {
        throw e;
      }
    }
  }
  if (!thread) return jsonFail("SERVER_ERROR", "Could not open chat", 500);

  const member = await prisma.chatMember.findUnique({
    where: { threadId_userId: { threadId: thread.id, userId: user.id } },
  });
  if (!member) return jsonFail("SERVER_ERROR", "Could not open chat", 500);

  return jsonOk({ thread: await buildThreadDetail(user, member) });
});
