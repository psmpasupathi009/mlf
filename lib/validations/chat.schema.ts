import { z } from "zod";
import {
  CHAT_GROUP_NAME_MAX,
  CHAT_MESSAGE_MAX,
} from "@/features/chat/lib/types";

const unitIdList = z
  .array(z.string().trim().min(1))
  .max(200, "Max 200 members at a time");

export const sendChatMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Type a message")
    .max(CHAT_MESSAGE_MAX, `Max ${CHAT_MESSAGE_MAX} characters`),
});

export const openDirectThreadSchema = z.object({
  userUnitId: z.string().trim().min(1, "Pick a person"),
});

export const groupNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a group name")
  .max(CHAT_GROUP_NAME_MAX, `Max ${CHAT_GROUP_NAME_MAX} characters`);

export const createChatGroupSchema = z.object({
  name: groupNameSchema,
  memberUnitIds: unitIdList.min(1, "Add at least one member"),
});

export const renameChatGroupSchema = z.object({ name: groupNameSchema });

export const addChatGroupMembersSchema = z.object({
  memberUnitIds: unitIdList.min(1, "Pick at least one person"),
});

export const setChatMemberRoleSchema = z.object({
  role: z.enum(["admin", "member"]),
});
