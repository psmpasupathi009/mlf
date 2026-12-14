import { Badge } from "@/components/ui/badge";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  normalizeTaskStatus,
  type TaskPriority,
} from "@/features/tasks/lib/status";

const STATUS_VARIANT = {
  pending: "warning",
  in_progress: "default",
  on_hold: "outline",
  completed: "success",
  cancelled: "muted",
} as const;

export function TaskStatusBadge({ status }: { status: string }) {
  const s = normalizeTaskStatus(status);
  return (
    <Badge variant={STATUS_VARIANT[s]} className="normal-case">
      {TASK_STATUS_LABELS[s]}
    </Badge>
  );
}

const PRIORITY_VARIANT = {
  low: "muted",
  medium: "outline",
  high: "destructive",
} as const;

export function TaskPriorityBadge({ priority }: { priority: string }) {
  const p = (priority in PRIORITY_VARIANT ? priority : "medium") as TaskPriority;
  return (
    <Badge variant={PRIORITY_VARIANT[p]} className="normal-case">
      {TASK_PRIORITY_LABELS[p]}
    </Badge>
  );
}

/** "12 Dec" for an IST YYYY-MM-DD key. */
export function shortDay(key: string | null | undefined): string {
  if (!key) return "—";
  const d = new Date(`${key}T12:00:00+05:30`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(d);
}
