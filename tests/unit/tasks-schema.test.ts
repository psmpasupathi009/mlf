import { describe, expect, it } from "vitest";
import {
  createOfficeTaskSchema,
  importTasksRowSchema,
  updateOfficeTaskSchema,
} from "@/lib/validations/tasks.schema";

describe("updateOfficeTaskSchema", () => {
  it("rejects whitespace finishNote when marking completed", () => {
    const parsed = updateOfficeTaskSchema.safeParse({
      status: "completed",
      finishNote: "   ",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows completed with a note", () => {
    const parsed = updateOfficeTaskSchema.safeParse({
      status: "completed",
      finishNote: "Filed the papers",
    });
    expect(parsed.success).toBe(true);
  });

  it("allows completed without finishNote (server uses progressNote / stored note)", () => {
    const parsed = updateOfficeTaskSchema.safeParse({
      status: "completed",
      progressNote: "Filed",
    });
    expect(parsed.success).toBe(true);
  });

  it("maps legacy open/done to pending/completed", () => {
    const open = updateOfficeTaskSchema.safeParse({ status: "open" });
    const done = updateOfficeTaskSchema.safeParse({ status: "done", finishNote: "ok" });
    expect(open.success && open.data.status).toBe("pending");
    expect(done.success && done.data.status).toBe("completed");
  });

  it("rejects unknown statuses", () => {
    expect(updateOfficeTaskSchema.safeParse({ status: "archived" }).success).toBe(false);
  });

  it("rejects a due date before the start date", () => {
    const parsed = updateOfficeTaskSchema.safeParse({
      startDate: "2026-12-10",
      dueDate: "2026-12-09",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("createOfficeTaskSchema", () => {
  it("defaults to pending + medium priority", () => {
    const parsed = createOfficeTaskSchema.safeParse({
      title: "Prepare bundle",
      assigneeUnitId: "EMP-00001",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe("pending");
      expect(parsed.data.priority).toBe("medium");
    }
  });

  it("requires finishNote when creating as completed", () => {
    const parsed = createOfficeTaskSchema.safeParse({
      title: "Finish bundle",
      status: "completed",
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects an unknown priority", () => {
    const parsed = createOfficeTaskSchema.safeParse({
      title: "x",
      priority: "urgent",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("importTasksRowSchema", () => {
  it("accepts optional priority / dueDate / description", () => {
    const parsed = importTasksRowSchema.safeParse({
      title: "Call client",
      workDate: "2026-12-14",
      priority: "high",
      dueDate: "2026-12-15",
      description: "Ask for documents",
    });
    expect(parsed.success).toBe(true);
  });
});
