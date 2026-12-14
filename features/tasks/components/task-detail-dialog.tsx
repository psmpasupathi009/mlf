"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormError } from "@/shared/components/feedback/form-error";
import { UnitIdBadge } from "@/shared/components/data/unit-id-badge";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import type {
  OfficeTaskProgressSummary,
  OfficeTaskSummary,
} from "@/features/tasks/server/serialize";
import {
  ASSIGNEE_TASK_STATUSES,
  TASK_STATUS_LABELS,
  normalizeTaskStatus,
  type TaskStatus,
} from "@/features/tasks/lib/status";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
  shortDay,
} from "@/features/tasks/components/task-badges";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: OfficeTaskSummary | null;
  /** Assignee or editor — shows the update form. */
  canUpdate: boolean;
  /** Editor (tasks.edit) — may also cancel. */
  canCancel?: boolean;
  onSaved: () => void;
};

function when(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

/** View work details + history; assignee updates status / progress here. */
export function TaskDetailDialog({
  open,
  onOpenChange,
  task,
  canUpdate,
  canCancel = false,
  onSaved,
}: Props) {
  const current = task ? normalizeTaskStatus(task.status) : "pending";
  const [status, setStatus] = useState<TaskStatus>(current);
  const [progressNote, setProgressNote] = useState("");
  const [remarks, setRemarks] = useState("");
  const [history, setHistory] = useState<OfficeTaskProgressSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async (unitId: string) => {
    setHistoryLoading(true);
    const res = await apiFetch<{ progress: OfficeTaskProgressSummary[] }>(
      `/api/tasks/${unitId}/progress`
    );
    setHistoryLoading(false);
    if (res.ok) {
      setHistory(
        (res.data as unknown as { progress: OfficeTaskProgressSummary[] }).progress ?? []
      );
    }
  }, []);

  useEffect(() => {
    if (!open || !task) return;
    setStatus(normalizeTaskStatus(task.status));
    setProgressNote("");
    setRemarks("");
    setError("");
    setHistory([]);
    void loadHistory(task.unitId);
  }, [open, task, loadHistory]);

  const statusOptions: TaskStatus[] = canCancel
    ? [...ASSIGNEE_TASK_STATUSES, "cancelled"]
    : [...ASSIGNEE_TASK_STATUSES];
  const isClosed = current === "cancelled";
  const statusChanged = status !== current;
  const dirty = statusChanged || progressNote.trim() !== "" || remarks.trim() !== "";

  async function submit() {
    if (!task) return;
    setError("");
    if (!dirty) {
      setError("Change the status or add a progress note");
      return;
    }
    if (statusChanged && status === "completed" && !progressNote.trim() && !remarks.trim()) {
      setError("Add a short note on what was completed");
      return;
    }
    setBusy(true);
    const res = await apiFetch(`/api/tasks/${task.unitId}`, {
      method: "PATCH",
      json: {
        ...(statusChanged ? { status } : {}),
        ...(progressNote.trim() ? { progressNote: progressNote.trim() } : {}),
        ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
      },
    });
    setBusy(false);
    if (!res.ok) {
      setError(getErrorMessage(res.data as Record<string, unknown>, "Failed to update work"));
      return;
    }
    toast.success(
      statusChanged ? `Marked ${TASK_STATUS_LABELS[status].toLowerCase()}` : "Progress saved"
    );
    onSaved();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!busy ? onOpenChange(next) : undefined)}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{task?.title ?? "Work"}</DialogTitle>
          <DialogDescription>
            {canUpdate && !isClosed
              ? "Update the status and add progress. Admins are notified."
              : "Work details and history."}
          </DialogDescription>
        </DialogHeader>
        {task ? (
          <DialogBody className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <UnitIdBadge value={task.unitId} />
              <TaskStatusBadge status={task.status} />
              <TaskPriorityBadge priority={task.priority} />
            </div>

            <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm min-[400px]:grid-cols-2 [&_dd]:break-words">
              <div>
                <dt className="text-xs text-muted-foreground">Assigned to</dt>
                <dd className="text-navy">{task.assigneeName || task.assigneeUnitId || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Assigned by</dt>
                <dd className="text-navy">{task.createdByName || task.createdByUnitId || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Start</dt>
                <dd>{shortDay(task.startDateKey || task.workDateKey)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Due</dt>
                <dd>{shortDay(task.dueDateKey)}</dd>
              </div>
              {task.caseUnitId ? (
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">Case</dt>
                  <dd>{task.caseNumber || task.caseUnitId}</dd>
                </div>
              ) : null}
            </dl>

            {task.description || task.notes ? (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Description</p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-navy">
                  {task.description || task.notes}
                </p>
              </div>
            ) : null}
            {task.instructions ? (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Instructions</p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-navy">{task.instructions}</p>
              </div>
            ) : null}

            {canUpdate && !isClosed ? (
              <div className="grid gap-3 rounded-xl border border-border/80 bg-muted/20 p-3">
                <div className="grid gap-2">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((s) => (
                        <SelectItem key={s} value={s}>
                          {TASK_STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="task-progress">Progress note</Label>
                  <Textarea
                    id="task-progress"
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    rows={3}
                    placeholder={
                      status === "completed"
                        ? "What was completed / handed over?"
                        : "What has been done so far?"
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="task-remarks">Remarks (optional)</Label>
                  <Textarea
                    id="task-remarks"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={2}
                    placeholder="Blockers, waiting on someone, etc."
                  />
                </div>
                <FormError>{error}</FormError>
              </div>
            ) : null}

            <div>
              <p className="text-xs font-medium text-muted-foreground">History</p>
              {historyLoading ? (
                <p className="mt-2 text-sm text-muted-foreground">Loading…</p>
              ) : history.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No updates yet.</p>
              ) : (
                <ol className="mt-2 space-y-2">
                  {history.map((h) => (
                    <li
                      key={h.unitId}
                      className="rounded-lg border border-border/60 bg-card px-3 py-2 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <span className="font-medium text-navy">
                          {h.actorName || h.actorUnitId}
                        </span>
                        <span>{when(h.createdAt)}</span>
                        {h.fromStatus && h.fromStatus !== h.toStatus ? (
                          <span>
                            {TASK_STATUS_LABELS[normalizeTaskStatus(h.fromStatus)]} →{" "}
                            {TASK_STATUS_LABELS[normalizeTaskStatus(h.toStatus)]}
                          </span>
                        ) : !h.fromStatus ? (
                          <span>{TASK_STATUS_LABELS[normalizeTaskStatus(h.toStatus)]}</span>
                        ) : null}
                      </div>
                      {h.progressNote ? <p className="mt-1">{h.progressNote}</p> : null}
                      {h.remarks ? (
                        <p className="mt-1 text-muted-foreground">{h.remarks}</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </DialogBody>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Close
          </Button>
          {canUpdate && !isClosed ? (
            <Button type="button" onClick={() => void submit()} disabled={busy || !dirty}>
              {busy ? "Saving…" : "Save update"}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
