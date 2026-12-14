/** Public chat DTOs — unitIds only (never Mongo ObjectIds). */

export type ChatContact = {
  unitId: string;
  name: string;
  designation: string | null;
};

export type ChatThreadKind = "direct" | "group";

export type ChatThreadSummary = {
  unitId: string;
  kind: ChatThreadKind;
  /** Group name, or the other person's name for direct chats. */
  title: string;
  /** Direct: other person's designation. Group: "N members". */
  subtitle: string | null;
  /** Direct only: the other person. */
  other: ChatContact | null;
  memberCount: number;
  lastMessageAt: string | null;
  lastMessageBody: string | null;
  lastSenderName: string | null;
  unread: number;
};

export type ChatMemberDto = ChatContact & {
  role: "admin" | "member";
  isMe: boolean;
};

export type ChatThreadDetail = ChatThreadSummary & {
  members: ChatMemberDto[];
  /** I am a group admin of this thread (can rename / add / remove). */
  iAmAdmin: boolean;
};

export type ChatMessageDto = {
  unitId: string;
  kind: "text" | "system";
  body: string;
  fromMe: boolean;
  senderUnitId: string | null;
  senderName: string | null;
  createdAt: string;
};

export const CHAT_MESSAGE_MAX = 2000;
export const CHAT_GROUP_NAME_MAX = 80;
export const CHAT_PAGE_SIZE = 50;

/** Roles that may create group chats. */
export const CHAT_GROUP_CREATOR_ROLES = ["admin", "sub_admin"] as const;

export function canCreateGroup(
  roles: readonly string[] | null | undefined
): boolean {
  return Boolean(
    roles?.some((r) => (CHAT_GROUP_CREATOR_ROLES as readonly string[]).includes(r))
  );
}

/** Fired on window after send/read so the sidebar badge refreshes at once. */
export const CHAT_CHANGED_EVENT = "mlf:chat-changed";

export function emitChatChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHAT_CHANGED_EVENT));
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (
    parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")
  ).toUpperCase();
}

export function previewOf(body: string): string {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > 120 ? `${flat.slice(0, 117)}…` : flat;
}

export function pairKeyFor(a: string, b: string): string {
  return [a, b].sort().join("_");
}
