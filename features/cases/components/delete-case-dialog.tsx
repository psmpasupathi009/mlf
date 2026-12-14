"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, getErrorMessage } from "@/lib/api/client";

type Linked = {
  payments: number;
  waivers: number;
  hearings: number;
  documents: number;
  tasks: number;
  dak: number;
  appointments: number;
};

type CheckResponse = {
  linked: Linked;
  canDelete: boolean;
  blockedReason: string | null;
};

/**
 * Two-step confirmation: shows what the delete removes / unlinks, then the
 * user must type the case id (CSE…) before the Delete button unlocks.
 */
export function DeleteCaseDialog({
  open,
  onOpenChange,
  caseUnitId,
  caseLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseUnitId: string;
  caseLabel: string;
}) {
  const router = useRouter();
  const [check, setCheck] = useState<CheckResponse | null>(null);
  const [checkError, setCheckError] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCheck(null);
    setCheckError("");
    setTyped("");
    void apiFetch<CheckResponse>(`/api/cases/${caseUnitId}?check=1`, {
      method: "DELETE",
    }).then(({ ok, data }) => {
      if (cancelled) return;
      if (ok && data) setCheck(data);
      else setCheckError(getErrorMessage(data as Record<string, unknown>, "Could not check this case"));
    });
    return () => {
      cancelled = true;
    };
  }, [open, caseUnitId]);

  const confirmed = typed.trim().toUpperCase() === caseUnitId.toUpperCase();

  async function doDelete() {
    setBusy(true);
    const { ok, data } = await apiFetch(`/api/cases/${caseUnitId}`, {
      method: "DELETE",
    });
    setBusy(false);
    if (!ok) {
      toast.error(getErrorMessage(data as Record<string, unknown>, "Could not delete case"));
      return;
    }
    toast.success(`Case ${caseUnitId} deleted`);
    onOpenChange(false);
    router.push("/cases");
  }

  const l = check?.linked;

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Delete case {caseLabel}?</DialogTitle>
          <DialogDescription>
            The case will disappear from the site. It is kept in the database
            for records — ask your developer if it must be brought back.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3 text-sm">
          {checkError ? (
            <p className="text-destructive">{checkError}</p>
          ) : !check || !l ? (
            <p className="text-muted-foreground">Checking linked records…</p>
          ) : !check.canDelete ? (
            <p className="rounded-xl border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-destructive">
              {check.blockedReason}
            </p>
          ) : (
            <>
              <ul className="space-y-1 rounded-xl border border-border/80 bg-muted/25 px-3 py-2.5 text-muted-foreground">
                <li>
                  <strong className="text-foreground">Hidden from the site</strong> with the case:{" "}
                  {l.hearings} hearing(s), {l.documents} document(s)
                </li>
                <li>
                  <strong className="text-foreground">Not changed</strong>: {l.payments} payment(s),{" "}
                  {l.waivers} fee waiver(s), {l.tasks} task(s), {l.dak} dak entr
                  {l.dak === 1 ? "y" : "ies"}, {l.appointments} appointment(s)
                </li>
                <li>The record is kept in the database (not erased).</li>
              </ul>
              <div className="space-y-2">
                <Label htmlFor="delete-case-confirm">
                  Type <span className="font-mono font-semibold">{caseUnitId}</span> to confirm
                </Label>
                <Input
                  id="delete-case-confirm"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  placeholder={caseUnitId}
                />
              </div>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!check?.canDelete || !confirmed || busy}
            onClick={() => void doDelete()}
          >
            {busy ? "Deleting…" : "Delete case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
