import { apiHandler, jsonFail, jsonOk, parseBody } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { clientRateKey } from "@/lib/rate-limit/client-key";
import { sendChatMessageSchema } from "@/lib/validations/chat.schema";
import { CHAT_PAGE_SIZE } from "@/features/chat/lib/types";
import {
  buildThreadDetail,
  loadMembership,
  postMessage,
  requireChatUser,
  toMessageDtos,
} from "@/features/chat/server/chat";

function parseDate(v: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Messages, oldest → newest.
 * ?after=ISO → only newer (polling). ?before=ISO → older page. Neither → latest page.
 */
export const GET = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const res = await loadMembership(user, unitId);
  if (!res.member) return res.response;

  const sp = new URL(request.url).searchParams;
  const after = parseDate(sp.get("after"));
  const before = parseDate(sp.get("before"));

  let rows;
  let hasMore = false;
  if (after) {
    rows = await prisma.chatMessage.findMany({
      where: { threadId: res.thread.id, createdAt: { gt: after } },
      orderBy: { createdAt: "asc" },
      take: 200,
    });
  } else {
    const page = await prisma.chatMessage.findMany({
      where: {
        threadId: res.thread.id,
        ...(before ? { createdAt: { lt: before } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: CHAT_PAGE_SIZE + 1,
    });
    hasMore = page.length > CHAT_PAGE_SIZE;
    rows = page.slice(0, CHAT_PAGE_SIZE).reverse();
  }

  // Polls (?after) only need the header again when something about the
  // group changed — those changes always post a system line.
  const needDetail = !after || rows.some((m) => m.kind === "system");
  const [thread, messages] = await Promise.all([
    needDetail ? buildThreadDetail(user, res.member) : Promise.resolve(null),
    toMessageDtos(user, rows),
  ]);
  return jsonOk({ thread, messages, hasMore });
});

/** Send a text message (active members only). */
export const POST = apiHandler(async (request, context) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const res = await loadMembership(user, unitId);
  if (!res.member) return res.response;

  const limited = await rateLimit(
    clientRateKey(request, "chat-send", user.unitId),
    30,
    60 * 1000
  );
  if (!limited.allowed) {
    return jsonFail("RATE_LIMITED", "Too many messages. Wait a moment.", 429);
  }

  const parsed = parseBody(sendChatMessageSchema, await request.json());
  if (!parsed.success) return parsed.response;

  if (res.thread.kind === "direct") {
    const other = await prisma.chatMember.findFirst({
      where: { threadId: res.thread.id, userId: { not: user.id } },
    });
    const peer = other
      ? await prisma.user.findUnique({
          where: { id: other.userId },
          select: { isActive: true },
        })
      : null;
    if (!peer?.isActive) {
      return jsonFail("VALIDATION", "This person is no longer active", 400);
    }
  }

  const msg = await postMessage({
    thread: res.thread,
    sender: user,
    body: parsed.data.body,
  });
  // My own message counts as read up to now.
  const [, [dto]] = await Promise.all([
    prisma.chatMember.update({
      where: { id: res.member.id },
      data: { lastReadAt: msg.createdAt },
    }),
    toMessageDtos(user, [msg]),
  ]);
  return jsonOk({ message: dto }, 201);
});
