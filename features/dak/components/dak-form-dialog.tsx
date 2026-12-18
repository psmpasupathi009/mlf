"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DialogForm,
} from "@/components/ui/dialog";
import { DatePicker } from "@/shared/components/forms/date-picker";
import { FormError } from "@/shared/components/feedback/form-error";
import { CasePicker } from "@/features/cases/components/case-picker";
import { ClientPicker } from "@/features/clients/components/client-picker";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import type { DakSummary } from "@/features/dak/server/serialize";
import {
  DAK_DIRECTION_OPTIONS,
  DAK_MODE_OPTIONS,
} from "@/lib/validations/dak.schema";
import { istDateKey } from "@/lib/utils/ist";
import { Field } from "@/shared/components/forms/field";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: DakSummary | null;
  onSaved: () => void;
};

export function DakFormDialog({ open, onOpenChange, entry, onSaved }: Props) {
  const isEdit = Boolean(entry);
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [entryDate, setEntryDate] = useState(istDateKey());
  const [subject, setSubject] = useState("");
  const [fromTo, setFromTo] = useState("");
  const [mode, setMode] = useState("");
  const [trackingNo, setTrackingNo] = useState("");
  const [caseLink, setCaseLink] = useState<{
    unitId: string;
    label: string;
  } | null>(null);
  const [clientLink, setClientLink] = useState<{
    unitId: string;
    name: string;
  } | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (entry) {
      setDirection(entry.direction === "out" ? "out" : "in");
      setEntryDate(entry.entryDateKey);
      setSubject(entry.subject);
      setFromTo(entry.fromTo ?? "");
      setMode(entry.mode ?? "");
      setTrackingNo(entry.trackingNo ?? "");
      setCaseLink(
        entry.caseUnitId
          ? {
              unitId: entry.caseUnitId,
              label: entry.caseNumber
                ? `${entry.caseNumber} (${entry.caseUnitId})`
                : entry.caseUnitId,
            }
          : null
      );
      setClientLink(
        entry.clientUnitId
          ? {
              unitId: entry.clientUnitId,
              name: entry.clientName || entry.clientUnitId,
            }
          : null
      );
      setNotes(entry.notes ?? "");
    } else {
      setDirection("in");
      setEntryDate(istDateKey());
      setSubject("");
      setFromTo("");
      setMode("");
      setTrackingNo("");
      setCaseLink(null);
      setClientLink(null);
      setNotes("");
    }
    setError("");
  }, [open, entry]);

  async function handleSubmit() {
    setError("");
    if (!subject.trim()) {
      setError("Subject is required");
      return;
    }
    if (!entryDate) {
      setError("Select entry date");
      return;
    }

    setBusy(true);
    const body = {
      direction,
      entryDate,
      subject: subject.trim(),
      fromTo: fromTo.trim() || "",
      mode: mode || "",
      trackingNo: trackingNo.trim() || "",
      caseUnitId: caseLink?.unitId ?? "",
      clientUnitId: clientLink?.unitId ?? "",
      notes: notes.trim() || "",
    };

    const res = isEdit
      ? await apiFetch(`/api/dak/${entry!.unitId}`, {
          method: "PATCH",
          json: body,
        })
      : await apiFetch("/api/dak", { method: "POST", json: body });

    setBusy(false);
    if (!res.ok) {
      setError(
        getErrorMessage(
          res.data as Record<string, unknown>,
          isEdit ? "Failed to update postal entry" : "Failed to add postal entry"
        )
      );
      return;
    }

    toast.success(isEdit ? "Postal entry updated" : "Postal entry added");
    onSaved();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit postal entry" : "Add postal entry"}</DialogTitle>
          <DialogDescription>
            Register incoming or outgoing post for the office postal book.
          </DialogDescription>
        </DialogHeader>
        <DialogForm onSubmit={handleSubmit}>
        <DialogBody className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Direction">
              <Select
                value={direction}
                onValueChange={(v) => setDirection(v as "in" | "out")}
              >
                <SelectTrigger className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAK_DIRECTION_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Entry date" required>
              <DatePicker value={entryDate} onChange={setEntryDate} />
            </Field>
          </div>

          <Field label="Subject" required>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="What is this post about?"
              className="h-11"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={direction === "in" ? "From" : "To"}>
              <Input
                value={fromTo}
                onChange={(e) => setFromTo(e.target.value)}
                placeholder="Name / office"
                className="h-11"
              />
            </Field>
            <Field label="Mode">
              <Select
                value={mode || "__none"}
                onValueChange={(v) => setMode(v === "__none" ? "" : v)}
              >
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">—</SelectItem>
                  {DAK_MODE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Tracking no." optional>
            <Input
              value={trackingNo}
              onChange={(e) => setTrackingNo(e.target.value)}
              className="h-11"
            />
          </Field>

          <CasePicker value={caseLink} onChange={setCaseLink} />

          <ClientPicker
            value={clientLink}
            onChange={setClientLink}
            label="Client (optional)"
            placeholder="Link a client…"
          />

          <Field label="Notes" optional>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Anything to note"
            />
          </Field>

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
          <Button type="submit" loading={busy}>
            {busy ? "Saving…" : isEdit ? "Save changes" : "Add entry"}
          </Button>
        </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
