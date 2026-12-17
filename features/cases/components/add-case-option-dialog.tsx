"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import type { CaseOptionDto } from "@/features/cases/lib/case-options";
import { FormError } from "@/shared/components/feedback/form-error";
import { Field } from "@/shared/components/forms/field";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "case_type" | "case_stage";
  /** Required when kind = case_stage. */
  caseType?: string;
  onAdded: (option: CaseOptionDto) => void;
};

/** Small dialog: add a new case type or status to the shared dropdown list. */
export function AddCaseOptionDialog({
  open,
  onOpenChange,
  kind,
  caseType,
  onAdded,
}: Props) {
  const [value, setValue] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isType = kind === "case_type";

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setValue("");
      setLabel("");
      setError("");
    });
  }, [open]);

  async function handleSave() {
    setError("");
    const v = value.trim();
    if (!v) {
      setError(isType ? "Enter the case type code / name" : "Enter the status");
      return;
    }
    setBusy(true);
    const { ok, data } = await apiFetch<{ option: CaseOptionDto }>(
      "/api/cases/options",
      {
        method: "POST",
        json: {
          kind,
          value: v,
          label: isType ? label.trim() : "",
          caseType: isType ? "" : caseType ?? "",
        },
      }
    );
    setBusy(false);
    if (!ok || !data?.option) {
      setError(
        getErrorMessage(data as unknown as Record<string, unknown>, "Could not add")
      );
      return;
    }
    toast.success(
      isType ? `Case type “${data.option.label}” added` : `Status “${data.option.label}” added`
    );
    onAdded(data.option);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="z-[60]">
        <DialogHeader className="border-b border-border/80 px-4 py-3 pr-11 sm:px-5">
          <DialogTitle>{isType ? "Add case type" : "Add status"}</DialogTitle>
          <DialogDescription>
            {isType
              ? "New type is saved for the whole office and appears in the list."
              : `New status is saved for case type ${caseType || "—"} and appears in the list.`}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3 px-4 py-4 sm:px-5"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="cso-value">
              {isType ? "Case type code / name" : "Status"}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cso-value"
              className="h-11"
              autoFocus
              value={value}
              maxLength={80}
              onChange={(e) => setValue(e.target.value)}
              placeholder={isType ? "e.g. RCOP" : "e.g. Mediation report"}
            />
          </div>
          {isType ? (
            <Field label="Full name" htmlFor="cso-label" optional>
              <Input
                id="cso-label"
                className="h-11"
                value={label}
                maxLength={120}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. RCOP — Rent Control O.P."
              />
            </Field>
          ) : null}
          {error ? <FormError>{error}</FormError> : null}
          <button type="submit" hidden />
        </form>
        <DialogFooter className="border-t border-border/80 bg-muted/30 px-4 py-3 sm:px-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={busy}>
            {busy ? "Adding…" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
