import { describe, expect, it } from "vitest";
import {
  canCreateGroup,
  initials,
  pairKeyFor,
  previewOf,
} from "@/features/chat/lib/types";
import {
  createChatGroupSchema,
  sendChatMessageSchema,
} from "@/lib/validations/chat.schema";

describe("chat helpers", () => {
  it("pairKeyFor is order-independent", () => {
    expect(pairKeyFor("b1", "a2")).toBe(pairKeyFor("a2", "b1"));
    expect(pairKeyFor("b1", "a2")).toBe("a2_b1");
  });

  it("only admin / sub_admin can create groups", () => {
    expect(canCreateGroup(["admin"])).toBe(true);
    expect(canCreateGroup(["sub_admin"])).toBe(true);
    expect(canCreateGroup(["staff", "advocate"])).toBe(false);
    expect(canCreateGroup(["accountant"])).toBe(false);
    expect(canCreateGroup(["client"])).toBe(false);
    expect(canCreateGroup([])).toBe(false);
    expect(canCreateGroup(null)).toBe(false);
  });

  it("previewOf flattens whitespace and truncates", () => {
    expect(previewOf("  hi\n\nthere ")).toBe("hi there");
    const long = previewOf("x".repeat(300));
    expect(long.length).toBe(118);
    expect(long.endsWith("…")).toBe(true);
  });

  it("initials", () => {
    expect(initials("Ravi Kumar S")).toBe("RS");
    expect(initials("ravi")).toBe("R");
    expect(initials("  ")).toBe("?");
  });
});

describe("chat schemas", () => {
  it("rejects empty / too long messages", () => {
    expect(sendChatMessageSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(sendChatMessageSchema.safeParse({ body: "x".repeat(2001) }).success).toBe(false);
    expect(sendChatMessageSchema.safeParse({ body: " hello " }).data?.body).toBe("hello");
  });

  it("group needs a name and at least one member", () => {
    expect(createChatGroupSchema.safeParse({ name: "", memberUnitIds: ["EMP-1"] }).success).toBe(false);
    expect(createChatGroupSchema.safeParse({ name: "Team", memberUnitIds: [] }).success).toBe(false);
    expect(createChatGroupSchema.safeParse({ name: "Team", memberUnitIds: ["EMP-1"] }).success).toBe(true);
  });
});
