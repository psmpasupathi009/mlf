"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import type { CheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";
import { TaskStatusBadge } from "@/features/tasks/components/task-badges";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tasks: OfficeTaskSummary[];
  /** Today's latest request, if any (pending / rejected / approved). */
  request: CheckoutRequestSummary | null;
  /** Called after a new request is submitted. */
  onSubmitted: () => void;
};

/**
 * Check-out with incomplete work: explain why → admin approves → employee
 * clicks Check out again (approval does not check out automatically).
 */
export function CheckoutReasonDialog({
  open,
  onOpenChange,
  tasks,
  request,
  onSubmitted,
}: Props) {
  const [whyIncomplete, setWhyIncomplete] = useState("");
  const [currentProgress, setCurrentProgress] = useState("");
  const [expectedCompletion, setExpectedCompletion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setWhyIncomplete("");
    setCurrentProgress("");
    setExpectedCompletion("");
    setError("");
  }, [open]);

  const awaiting = request?.status === "pending";
  const rejected = request?.status === "rejected";

  async function submit() {
    setError("");
    if (
      whyIncomplete.trim().length < 3 ||
      currentProgress.trim().length < 3 ||
      expectedCompletion.trim().length < 2
    ) {
      setError("Fill in all three fields");
      return;
    }
    setBusy(true);
    const res = await apiFetch("/api/hrms/checkout-requests", {
      method: "POST",
      json: {
        whyIncomplete: whyIncomplete.trim(),
        currentProgress: currentProgress.trim(),
        expectedCompletion: expectedCompletion.trim(),
      },
    });
    setBusy(false);
    if (!res.ok) {
      setError(getErrorMessage(res.data as Record<string, unknown>, "Failed to submit"));
      return;
    }
    toast.success("Sent for admin approval");
    onSubmitted();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!busy ? onOpenChange(next) : undefined)}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>
            {awaiting ? "Waiting for checkout approval" : "Work not complete"}
          </DialogTitle>
          <DialogDescription>
            {awaiting
              ? "An admin has been notified. Once approved, click Check out again."
              : `You have ${tasks.length} unfinished item${tasks.length === 1 ? "" : "s"}. Finish them, or give a reason so an admin can approve your check-out.`}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-4">
          {tasks.length > 0 ? (
            <ul className="space-y-2">
              {tasks.slice(0, 8).map((t) => (
                <li
                  key={t.unitId}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate text-navy">{t.title}</span>
                  <TaskStatusBadge status={t.status} />
                </li>
              ))}
              {tasks.length > 8 ? (
                <li className="text-xs text-muted-foreground">+{tasks.length - 8} more</li>
              ) : null}
            </ul>
          ) : null}

          {awaiting && request ? (
            <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-medium">Your reason</p>
              <p className="mt-1">{request.whyIncomplete}</p>
              <p className="mt-1 text-xs">Expected completion: {request.expectedCompletion}</p>
            </div>
          ) : (
            <>
              {rejected && request ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm">
                  <p className="font-medium text-destructive">Previous request rejected</p>
                  {request.rejectReason ? (
                    <p className="mt-1 text-muted-foreground">{request.rejectReason}</p>
                  ) : null}
                </div>
              ) : null}
              <div className="grid gap-2">
                <Label htmlFor="co-why">Why is the work incomplete?</Label>
                <Textarea
                  id="co-why"
                  value={whyIncomplete}
                  onChange={(e) => setWhyIncomplete(e.target.value)}
                  rows={3}
                  placeholder="e.g. Waiting for client documents"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="co-progress">Current progress</Label>
                <Textarea
                  id="co-progress"
                  value={currentProgress}
                  onChange={(e) => setCurrentProgress(e.target.value)}
                  rows={2}
                  placeholder="What is done so far?"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="co-expected">Expected completion</Label>
                <Input
                  id="co-expected"
                  value={expectedCompletion}
                  onChange={(e) => setExpectedCompletion(e.target.value)}
                  placeholder="e.g. Tomorrow 11 AM"
                  className="h-11"
                />
              </div>
              <FormError>{error}</FormError>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button asChild variant="outline">
            <Link href="/tasks?mine=1&tab=pending" onClick={() => onOpenChange(false)}>
              Update my work
            </Link>
          </Button>
          {awaiting ? (
            <Button type="button" onClick={() => onOpenChange(false)}>
              OK
            </Button>
          ) : (
            <Button type="button" disabled={busy} onClick={() => void submit()}>
              {busy ? "Sending…" : "Send for approval"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
