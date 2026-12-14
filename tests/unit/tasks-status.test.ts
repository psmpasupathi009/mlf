import { describe, expect, it } from "vitest";
import {
  LEGACY_TASK_STATUS_MAP,
  OPEN_TASK_STATUSES,
  decideCheckout,
  isOpenTaskStatus,
  normalizeTaskStatus,
  statusesForTab,
} from "@/features/tasks/lib/status";
import { defaultAllowed } from "@/config/company/permissions-defaults";

describe("status migration map", () => {
  it("maps open → pending and done → completed", () => {
    expect(LEGACY_TASK_STATUS_MAP).toEqual({ open: "pending", done: "completed" });
    expect(normalizeTaskStatus("open")).toBe("pending");
    expect(normalizeTaskStatus("done")).toBe("completed");
    expect(normalizeTaskStatus("in_progress")).toBe("in_progress");
  });
});

describe("incomplete predicate", () => {
  it("treats pending / in_progress / on_hold (and legacy open) as incomplete", () => {
    for (const s of [...OPEN_TASK_STATUSES, "open"]) {
      expect(isOpenTaskStatus(s)).toBe(true);
    }
  });

  it("never counts completed or cancelled", () => {
    for (const s of ["completed", "done", "cancelled"]) {
      expect(isOpenTaskStatus(s)).toBe(false);
    }
  });

  it("maps list tabs to statuses", () => {
    expect(statusesForTab("all")).toBeNull();
    expect(statusesForTab("pending")).toEqual(OPEN_TASK_STATUSES);
    expect(statusesForTab("completed")).toEqual(["completed"]);
  });
});

describe("check-out allow/deny matrix", () => {
  it("allows when all work is complete, regardless of requests", () => {
    for (const requestStatus of [null, "pending", "approved", "rejected"] as const) {
      expect(decideCheckout({ incompleteCount: 0, requestStatus })).toEqual({
        allowed: true,
        via: "no_incomplete",
      });
    }
  });

  it("allows incomplete work only with an unused approved request", () => {
    expect(decideCheckout({ incompleteCount: 2, requestStatus: "approved" })).toEqual({
      allowed: true,
      via: "approved_request",
    });
    expect(
      decideCheckout({ incompleteCount: 2, requestStatus: "approved", requestConsumed: true })
    ).toEqual({ allowed: false, code: "CHECKOUT_REASON_REQUIRED" });
  });

  it("blocks while a request is pending", () => {
    expect(decideCheckout({ incompleteCount: 1, requestStatus: "pending" })).toEqual({
      allowed: false,
      code: "CHECKOUT_APPROVAL_PENDING",
    });
  });

  it("asks for a reason when there is no request or it was rejected", () => {
    for (const requestStatus of [null, "rejected"] as const) {
      expect(decideCheckout({ incompleteCount: 1, requestStatus })).toEqual({
        allowed: false,
        code: "CHECKOUT_REASON_REQUIRED",
      });
    }
  });
});

describe("work allotment permissions", () => {
  it("only admin / sub_admin can edit any task or approve checkout", () => {
    for (const role of ["admin", "sub_admin"] as const) {
      expect(defaultAllowed(role, "tasks", "edit")).toBe(true);
      expect(defaultAllowed(role, "tasks", "approve_checkout")).toBe(true);
    }
    for (const role of ["staff", "advocate", "accountant", "client"] as const) {
      expect(defaultAllowed(role, "tasks", "edit")).toBe(false);
      expect(defaultAllowed(role, "tasks", "approve_checkout")).toBe(false);
    }
  });

  it("advocates can still assign; staff only view", () => {
    expect(defaultAllowed("advocate", "tasks", "create")).toBe(true);
    expect(defaultAllowed("staff", "tasks", "create")).toBe(false);
    expect(defaultAllowed("staff", "tasks", "view")).toBe(true);
  });
});
