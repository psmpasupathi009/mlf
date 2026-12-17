"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogForm,
} from "@/components/ui/dialog";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { ADJOURN_OUTCOME_OPTIONS } from "@/config/company/form-options";
import { SelectOrOther } from "@/shared/components/forms/select-or-other";
import { DatePicker } from "@/shared/components/forms/date-picker";
import { FormError } from "@/shared/components/feedback/form-error";
import { Field } from "@/shared/components/forms/field";

export function AdjournHearingDialog({
  open,
  onOpenChange,
  hearingUnitId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hearingUnitId: string;
  onSaved: () => void;
}) {
  const [nextHearingDate, setNextHearingDate] = useState("");
  const [outcome, setOutcome] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    setError("");
    if (!nextHearingDate) {
      setError("Next hearing date is required");
      return;
    }
    setBusy(true);
    const { ok, data } = await apiFetch(
      `/api/hearings/${hearingUnitId}/adjourn`,
      {
        method: "POST",
        json: {
          nextHearingDate,
          outcome: outcome || undefined,
          notes: notes || undefined,
        },
      }
    );
    setBusy(false);
    if (!ok) {
      setError(
        getErrorMessage(
          data as Record<string, unknown>,
          "Failed to adjourn hearing"
        )
      );
      return;
    }
    toast.success("Hearing adjourned");
    setNextHearingDate("");
    setOutcome("");
    setNotes("");
    onSaved();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Adjourn hearing</DialogTitle>
          <DialogDescription>
            Mark this hearing adjourned and set the next date.
          </DialogDescription>
        </DialogHeader>
        <DialogForm onSubmit={handleSubmit}>
        <DialogBody className="grid gap-4">
          <Field label="Next hearing date" required>
            <DatePicker value={nextHearingDate} onChange={setNextHearingDate} />
          </Field>
          <Field label="Outcome">
            <SelectOrOther
              value={outcome}
              onChange={setOutcome}
              options={ADJOURN_OUTCOME_OPTIONS}
              placeholder="Select outcome"
              className="h-10"
            />
          </Field>
          <Field label="Notes" htmlFor="adj-notes">
            <Textarea
              id="adj-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          {error ? <FormError>{error}</FormError> : null}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {busy ? "Saving…" : "Adjourn"}
          </Button>
        </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
