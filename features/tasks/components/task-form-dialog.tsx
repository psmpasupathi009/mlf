"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { DatePicker } from "@/shared/components/forms/date-picker";
import { FormError } from "@/shared/components/feedback/form-error";
import { CasePicker } from "@/features/cases/components/case-picker";
import { StaffPicker, staffLabel } from "@/features/tasks/components/staff-picker";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import {
  OFFICE_TASK_KIND_OPTIONS,
  OFFICE_TASK_PRIORITY_OPTIONS,
} from "@/lib/validations/tasks.schema";
import type { TaskPriority } from "@/features/tasks/lib/status";
import { istDateKey } from "@/lib/utils/ist";

type TaskKind = (typeof OFFICE_TASK_KIND_OPTIONS)[number]["value"];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null = create (assign) new work. */
  task: OfficeTaskSummary | null;
  onSaved: () => void;
};

/** Admin create / edit of a work allotment (tasks.create / tasks.edit). */
export function TaskFormDialog({ open, onOpenChange, task, onSaved }: Props) {
  const isEdit = Boolean(task);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [kind, setKind] = useState<TaskKind>("general");
  const [startDate, setStartDate] = useState(istDateKey());
  const [dueDate, setDueDate] = useState("");
  const [assignToAllStaff, setAssignToAllStaff] = useState(false);
  const [assigneeUnitId, setAssigneeUnitId] = useState<string | null>(null);
  const [assigneeLabel, setAssigneeLabel] = useState<string | null>(null);
  const [caseLink, setCaseLink] = useState<{ unitId: string; label: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? task.notes ?? "");
      setInstructions(task.instructions ?? "");
      setPriority((task.priority as TaskPriority) || "medium");
      setKind((task.kind as TaskKind) || "general");
      setStartDate(task.startDateKey || task.workDateKey || istDateKey());
      setDueDate(task.dueDateKey || "");
      setAssignToAllStaff(false);
      setAssigneeUnitId(task.assigneeUnitId);
      setAssigneeLabel(
        task.assigneeUnitId
          ? staffLabel({ unitId: task.assigneeUnitId, name: task.assigneeName })
          : null
      );
      setCaseLink(
        task.caseUnitId
          ? {
              unitId: task.caseUnitId,
              label: task.caseNumber
                ? `${task.caseNumber} (${task.caseUnitId})`
                : task.caseUnitId,
            }
          : null
      );
    } else {
      setTitle("");
      setDescription("");
      setInstructions("");
      setPriority("medium");
      setKind("general");
      setStartDate(istDateKey());
      setDueDate("");
      setAssignToAllStaff(false);
      setAssigneeUnitId(null);
      setAssigneeLabel(null);
      setCaseLink(null);
    }
    setError("");
  }, [open, task]);

  async function handleSubmit() {
    setError("");
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    if (!assignToAllStaff && !assigneeUnitId) {
      setError("Pick an employee, or choose All staff");
      return;
    }
    if (dueDate && startDate && dueDate < startDate) {
      setError("Due date cannot be before start date");
      return;
    }

    setBusy(true);
    const body = {
      title: title.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      priority,
      kind,
      startDate: startDate || "",
      workDate: startDate || "",
      dueDate: dueDate || "",
      caseUnitId: caseLink?.unitId ?? "",
      ...(isEdit
        ? { assigneeUnitId: assigneeUnitId ?? "" }
        : assignToAllStaff
          ? { assignToAllStaff: true }
          : { assigneeUnitId: assigneeUnitId ?? "" }),
    };

    const res = isEdit
      ? await apiFetch(`/api/tasks/${task!.unitId}`, { method: "PATCH", json: body })
      : await apiFetch("/api/tasks", { method: "POST", json: body });
    setBusy(false);

    if (!res.ok) {
      setError(
        getErrorMessage(
          res.data as Record<string, unknown>,
          isEdit ? "Failed to update work" : "Failed to assign work"
        )
      );
      return;
    }
    const createdCount = (res.data as { createdCount?: number }).createdCount;
    toast.success(
      isEdit
        ? "Work updated"
        : createdCount && createdCount > 1
          ? `Assigned to ${createdCount} staff`
          : "Work assigned"
    );
    onSaved();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit work" : "Assign work"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Change details, dates, priority or reassign."
              : "The employee gets a notification and updates progress until it is completed."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs doing?"
              className="h-11"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Details of the work"
            />
          </div>

          {!isEdit ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border/80 bg-muted/30 px-3 py-3">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-brand"
                checked={assignToAllStaff}
                onChange={(e) => {
                  setAssignToAllStaff(e.target.checked);
                  if (e.target.checked) {
                    setAssigneeUnitId(null);
                    setAssigneeLabel(null);
                  }
                }}
              />
              <span>
                <span className="block text-sm font-medium text-navy">All staff</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Creates one copy of this work for every active employee.
                </span>
              </span>
            </label>
          ) : null}

          <div className="grid gap-2">
            <Label>Assign to</Label>
            <StaffPicker
              value={assignToAllStaff ? null : assigneeUnitId}
              selectedLabel={assignToAllStaff ? null : assigneeLabel}
              onChange={(s) => {
                setAssignToAllStaff(false);
                setAssigneeUnitId(s?.unitId ?? null);
                setAssigneeLabel(s ? staffLabel(s) : null);
              }}
              placeholder={assignToAllStaff ? "All staff selected" : "Select employee"}
              disabled={assignToAllStaff}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                <SelectTrigger className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFICE_TASK_PRIORITY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Type (optional)</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as TaskKind)}>
                <SelectTrigger className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFICE_TASK_KIND_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Start date</Label>
              <DatePicker value={startDate} onChange={setStartDate} />
            </div>
            <div className="grid gap-2">
              <Label>Due date</Label>
              <DatePicker value={dueDate} onChange={setDueDate} />
              {dueDate ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-8 w-fit px-2 text-xs"
                  onClick={() => setDueDate("")}
                >
                  Clear due date
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Optional — without it, the start date counts as the work day.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="task-instructions">Instructions (optional)</Label>
            <Textarea
              id="task-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={2}
              placeholder="Any special instructions"
            />
          </div>

          <CasePicker value={caseLink} onChange={setCaseLink} />

          <FormError>{error}</FormError>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button type="button" onClick={() => void handleSubmit()} disabled={busy}>
            {busy
              ? "Saving…"
              : isEdit
                ? "Save changes"
                : assignToAllStaff
                  ? "Assign to all staff"
                  : "Assign work"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
