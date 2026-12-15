import type {
  ChatMember,
  ChatMessage,
  ChatThread,
  Prisma,
  User,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireStaffUser, type GuardResult } from "@/lib/api/guard";
import { requireModuleEnabled } from "@/lib/rbac";
import { jsonFail } from "@/lib/api/response";
import { isStaffUser } from "@/lib/auth/client-portal";
import { nextUnitId } from "@/lib/ids";
import {
  previewOf,
  type ChatContact,
  type ChatMemberDto,
  type ChatMessageDto,
  type ChatThreadDetail,
  type ChatThreadSummary,
} from "@/features/chat/lib/types";

/**
 * Active membership filter. Prisma/Mongo `field: null` does not match a field
 * that was never written, so match both "null" and "unset".
 */
export const ACTIVE_MEMBER: Prisma.ChatMemberWhereInput = {
  OR: [{ leftAt: null }, { leftAt: { isSet: false } }],
};

/** Chat is open to every active staff member (no permission row needed). */
export async function requireChatUser(request: Request): Promise<GuardResult> {
  const modFail = requireModuleEnabled("chat");
  if (modFail) return { user: null, response: modFail };
  return requireStaffUser(request);
}

export function displayName(u: { name: string | null; unitId: string }) {
  return u.name?.trim() || u.unitId;
}

export function toContact(u: {
  unitId: string;
  name: string | null;
  designation: string | null;
}): ChatContact {
  return {
    unitId: u.unitId,
    name: displayName(u),
    designation: u.designation ?? null,
  };
}

/** Active staff users by unitId (clients / inactive never chat). */
export async function findChatPeers(unitIds: string[]) {
  const unique = [...new Set(unitIds.map((u) => u.trim()).filter(Boolean))];
  if (!unique.length) return [];
  const rows = await prisma.user.findMany({
    where: { unitId: { in: unique }, isActive: true },
  });
  return rows.filter((u) => isStaffUser(u.roles));
}

/**
 * Load a thread + my active membership.
 * Returns 404 for both “missing” and “not a member” so ids can’t be probed.
 */
export async function loadMembership(user: User, threadUnitId: string | undefined) {
  const [thread, member] = threadUnitId
    ? await Promise.all([
        prisma.chatThread.findUnique({ where: { unitId: threadUnitId } }),
        prisma.chatMember.findFirst({
          where: { threadUnitId, userId: user.id },
        }),
      ])
    : [null, null];
  if (!thread || !member || member.threadId !== thread.id || member.leftAt) {
    return {
      thread: null,
      member: null,
      response: jsonFail("NOT_FOUND", "Conversation not found", 404),
    } as const;
  }
  return { thread, member, response: null } as const;
}

/** Same as loadMembership, but the thread must be a group and I must be its admin. */
export async function loadGroupAsAdmin(user: User, threadUnitId: string | undefined) {
  const res = await loadMembership(user, threadUnitId);
  if (!res.thread) return res;
  if (res.thread.kind !== "group") {
    return {
      thread: null,
      member: null,
      response: jsonFail("VALIDATION", "This is not a group", 400),
    } as const;
  }
  if (res.member.role !== "admin") {
    return {
      thread: null,
      member: null,
      response: jsonFail("FORBIDDEN", "Only group admins can do this", 403),
    } as const;
  }
  return res;
}

export async function activeMembers(threadId: string) {
  return prisma.chatMember.findMany({
    where: { threadId, ...ACTIVE_MEMBER },
    orderBy: { joinedAt: "asc" },
  });
}

/** Write a message (text or system) and bump the thread preview. */
export async function postMessage(input: {
  thread: ChatThread;
  sender: User | null;
  body: string;
  kind?: "text" | "system";
}): Promise<ChatMessage> {
  const kind = input.kind ?? "text";
  const unitId = await nextUnitId("chatMessage");
  // Same timestamp on the message and the thread preview, so both writes can
  // run together ("You: …" in the list matches on createdAt === lastMessageAt).
  const createdAt = new Date();
  const [msg] = await Promise.all([
    prisma.chatMessage.create({
      data: {
        unitId,
        threadId: input.thread.id,
        threadUnitId: input.thread.unitId,
        senderId: input.sender?.id ?? null,
        senderUnitId: input.sender?.unitId ?? null,
        kind,
        body: input.body,
        createdAt,
      },
    }),
    updateThreadPreview(input, kind, createdAt),
  ]);
  return msg;
}

function updateThreadPreview(
  input: { thread: ChatThread; sender: User | null; body: string },
  kind: "text" | "system",
  createdAt: Date
) {
  return prisma.chatThread.update({
    where: { id: input.thread.id },
    data: {
      lastMessageAt: createdAt,
      lastMessageBody: previewOf(input.body),
      lastSenderName:
        kind === "system" || !input.sender ? null : displayName(input.sender),
    },
  });
}

export function postSystemMessage(thread: ChatThread, body: string) {
  return postMessage({ thread, sender: null, body, kind: "system" });
}

/** Unread = text messages from others after my lastReadAt. */
export function countUnread(member: ChatMember, userId: string) {
  return prisma.chatMessage.count({
    where: {
      threadId: member.threadId,
      kind: "text",
      senderId: { not: userId },
      ...(member.lastReadAt ? { createdAt: { gt: member.lastReadAt } } : {}),
    },
  });
}

/** Conversation list rows for the given memberships of `user`. */
export async function buildSummaries(
  user: User,
  myMemberships: ChatMember[],
  opts: { includeEmpty?: boolean } = {}
): Promise<ChatThreadSummary[]> {
  if (!myMemberships.length) return [];
  const threadIds = myMemberships.map((m) => m.threadId);

  const [threads, members] = await Promise.all([
    prisma.chatThread.findMany({ where: { id: { in: threadIds } } }),
    prisma.chatMember.findMany({
      where: { threadId: { in: threadIds }, ...ACTIVE_MEMBER },
    }),
  ]);

  const otherIds = new Set<string>();
  for (const t of threads) {
    if (t.kind !== "direct") continue;
    const other = members.find((m) => m.threadId === t.id && m.userId !== user.id);
    if (other) otherIds.add(other.userId);
  }
  // Who wrote the last text message — so the list can say "You: …".
  const lastTextFromMe = async (t: ChatThread) => {
    if (!t.lastSenderName || !t.lastMessageAt) return false;
    const last = await prisma.chatMessage.findFirst({
      where: { threadId: t.id, createdAt: t.lastMessageAt },
      select: { senderId: true },
    });
    return last?.senderId === user.id;
  };

  const [others, unread, fromMe] = await Promise.all([
    otherIds.size
      ? prisma.user.findMany({
          where: { id: { in: [...otherIds] } },
          select: { id: true, unitId: true, name: true, designation: true },
        })
      : Promise.resolve([]),
    Promise.all(myMemberships.map((m) => countUnread(m, user.id))),
    Promise.all(threads.map(lastTextFromMe)),
  ]);
  const fromMeByThread = new Map(threads.map((t, i) => [t.id, fromMe[i]]));
  const unreadByThread = new Map(
    myMemberships.map((m, i) => [m.threadId, unread[i]])
  );

  // A private chat someone opened but never wrote in stays hidden from the
  // other person (WhatsApp-style) — the opener still sees it.
  const visibleThreads = threads.filter(
    (t) =>
      opts.includeEmpty ||
      t.kind === "group" ||
      t.lastMessageAt ||
      t.createdById === user.id
  );

  const rows: ChatThreadSummary[] = visibleThreads.map((t) => {
    const threadMembers = members.filter((m) => m.threadId === t.id);
    let other: ChatContact | null = null;
    if (t.kind === "direct") {
      const om = threadMembers.find((m) => m.userId !== user.id);
      const u = om ? others.find((x) => x.id === om.userId) : null;
      other = u
        ? toContact(u)
        : { unitId: om?.userUnitId ?? "", name: om?.userUnitId ?? "Unknown", designation: null };
    }
    const title = t.kind === "group" ? t.name || "Group" : other!.name;
    const subtitle =
      t.kind === "group"
        ? `${threadMembers.length} member${threadMembers.length === 1 ? "" : "s"}`
        : other?.designation ?? null;
    return {
      unitId: t.unitId,
      kind: t.kind === "group" ? "group" : "direct",
      title,
      subtitle,
      other,
      memberCount: threadMembers.length,
      lastMessageAt: t.lastMessageAt?.toISOString() ?? null,
      lastMessageBody: t.lastMessageBody ?? null,
      lastSenderName: fromMeByThread.get(t.id)
        ? "You"
        : t.lastSenderName ?? null,
      unread: unreadByThread.get(t.id) ?? 0,
    };
  });

  // Newest activity first; empty threads by creation time.
  const activity = new Map(
    visibleThreads.map((t) => [t.unitId, (t.lastMessageAt ?? t.createdAt).getTime()])
  );
  return rows.sort(
    (a, b) => (activity.get(b.unitId) ?? 0) - (activity.get(a.unitId) ?? 0)
  );
}

/** Full header for an open thread: summary + member list. */
export async function buildThreadDetail(
  user: User,
  myMember: ChatMember
): Promise<ChatThreadDetail> {
  const loadMembers = async () => {
    const members = await activeMembers(myMember.threadId);
    const users = await prisma.user.findMany({
      where: { id: { in: members.map((m) => m.userId) } },
      select: { id: true, unitId: true, name: true, designation: true },
    });
    return { members, users };
  };
  const [[summary], { members, users }] = await Promise.all([
    buildSummaries(user, [myMember], { includeEmpty: true }),
    loadMembers(),
  ]);
  const memberDtos: ChatMemberDto[] = members.map((m) => {
    const u = users.find((x) => x.id === m.userId);
    return {
      ...(u
        ? toContact(u)
        : { unitId: m.userUnitId, name: m.userUnitId, designation: null }),
      role: m.role === "admin" ? "admin" : "member",
      isMe: m.userId === user.id,
    };
  });
  // Admins first, then by name.
  memberDtos.sort((a, b) =>
    a.role === b.role ? a.name.localeCompare(b.name) : a.role === "admin" ? -1 : 1
  );
  return {
    ...summary,
    members: memberDtos,
    iAmAdmin: myMember.role === "admin",
  };
}

export async function toMessageDtos(
  user: User,
  messages: ChatMessage[]
): Promise<ChatMessageDto[]> {
  const senderIds = [
    ...new Set(messages.map((m) => m.senderId).filter((x): x is string => !!x)),
  ];
  const senders = senderIds.length
    ? await prisma.user.findMany({
        where: { id: { in: senderIds } },
        select: { id: true, unitId: true, name: true },
      })
    : [];
  return messages.map((m) => {
    const s = m.senderId ? senders.find((x) => x.id === m.senderId) : null;
    return {
      unitId: m.unitId,
      kind: m.kind === "system" ? "system" : "text",
      body: m.body,
      fromMe: m.senderId === user.id,
      senderUnitId: m.senderUnitId ?? null,
      senderName: s ? displayName(s) : m.senderUnitId ?? null,
      createdAt: m.createdAt.toISOString(),
    };
  });
}

/** Join names for system lines: "A, B and C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
