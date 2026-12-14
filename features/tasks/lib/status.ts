/**
 * Work allotment status + priority rules shared by API, UI and scripts.
 * Pure module — safe to import from client and server.
 */

export const TASK_STATUSES = [
  "pending",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Statuses that still count as unfinished work (checkout gate, Pending tab). */
export const OPEN_TASK_STATUSES = ["pending", "in_progress", "on_hold"] as const;
export type OpenTaskStatus = (typeof OPEN_TASK_STATUSES)[number];

/** Statuses an assignee may set on their own task (no tasks.edit needed). */
export const ASSIGNEE_TASK_STATUSES = [
  "pending",
  "in_progress",
  "on_hold",
  "completed",
] as const;

export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** One-time remap of pre-upgrade statuses. */
export const LEGACY_TASK_STATUS_MAP: Record<string, TaskStatus> = {
  open: "pending",
  done: "completed",
};

export function normalizeTaskStatus(status: string): TaskStatus {
  if ((TASK_STATUSES as readonly string[]).includes(status)) {
    return status as TaskStatus;
  }
  return LEGACY_TASK_STATUS_MAP[status] ?? "pending";
}

export function isOpenTaskStatus(status: string): boolean {
  return (OPEN_TASK_STATUSES as readonly string[]).includes(
    normalizeTaskStatus(status)
  );
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  on_hold: "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export type TaskTab = "all" | "pending" | "completed";

/** Status filter for a list tab — `null` means no status filter. */
export function statusesForTab(tab: TaskTab): readonly TaskStatus[] | null {
  if (tab === "pending") return OPEN_TASK_STATUSES;
  if (tab === "completed") return ["completed"];
  return null;
}

export type CheckoutRequestStatus = "pending" | "approved" | "rejected";

export type CheckoutDecisionInput = {
  incompleteCount: number;
  /** Status of today's latest checkout request, if any. */
  requestStatus: CheckoutRequestStatus | null;
  /** Approved request already used for a check-out. */
  requestConsumed?: boolean;
};

export type CheckoutDecision =
  | { allowed: true; via: "no_incomplete" | "approved_request" }
  | {
      allowed: false;
      code: "CHECKOUT_REASON_REQUIRED" | "CHECKOUT_APPROVAL_PENDING";
    };

/** Pure check-out gate: no incomplete work, or an unused approved request. */
export function decideCheckout(input: CheckoutDecisionInput): CheckoutDecision {
  if (input.incompleteCount <= 0) {
    return { allowed: true, via: "no_incomplete" };
  }
  if (input.requestStatus === "approved" && !input.requestConsumed) {
    return { allowed: true, via: "approved_request" };
  }
  if (input.requestStatus === "pending") {
    return { allowed: false, code: "CHECKOUT_APPROVAL_PENDING" };
  }
  return { allowed: false, code: "CHECKOUT_REASON_REQUIRED" };
}
