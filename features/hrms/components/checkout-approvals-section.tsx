"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { cn } from "@/lib/utils/cn";
import type { CheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";
import { ListSkeleton } from "@/shared/components/feedback/skeleton";

type ListBody = { data: CheckoutRequestSummary[]; meta: { total: number } };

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

/** Approver inbox for "check out with incomplete work" requests. */
export function CheckoutApprovalsSection({
  currentUserUnitId,
  canDecideOwn = false,
  onPendingCountChange,
}: {
  currentUserUnitId: string;
  /** Super Admin only: may approve or reject their own request. */
  canDecideOwn?: boolean;
  onPendingCountChange?: (n: number) => void;
}) {
  const [tab, setTab] = useState<"pending" | "decided">("pending");
  const [rows, setRows] = useState<CheckoutRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<CheckoutRequestSummary | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<ListBody>(
      `/api/hrms/checkout-requests?status=${tab}&pageSize=50`
    );
    setLoading(false);
    if (!res.ok) {
      toast.error(getErrorMessage(res.data as Record<string, unknown>, "Failed to load requests"));
      return;
    }
    const body = res.data as unknown as ListBody;
    setRows(body.data ?? []);
    if (tab === "pending") onPendingCountChange?.(body.meta?.total ?? 0);
  }, [tab, onPendingCountChange]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function decide(row: CheckoutRequestSummary, decision: "approved" | "rejected", reason?: string) {
    setBusyId(row.unitId);
    const res = await apiFetch(`/api/hrms/checkout-requests/${row.unitId}/decide`, {
      method: "POST",
      json: { decision, ...(reason ? { rejectReason: reason } : {}) },
    });
    setBusyId(null);
    if (!res.ok) {
      toast.error(getErrorMessage(res.data as Record<string, unknown>, "Failed to save decision"));
      return false;
    }
    toast.success(decision === "approved" ? "Checkout approved" : "Request rejected");
    void load();
    return true;
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0">
        <CardTitle>Checkout approvals</CardTitle>
        <p className="text-sm text-muted-foreground">
          Employees with unfinished work ask here before checking out. Approving only lets them
          check out — they still tap Check out themselves.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["pending", "decided"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                tab === t
                  ? "bg-brand text-brand-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-navy"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <ListSkeleton className="p-4" />
        ) : rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            {tab === "pending" ? "No requests waiting." : "No decided requests yet."}
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {rows.map((r) => {
              const own = r.userUnitId === currentUserUnitId && !canDecideOwn;
              return (
                <li key={r.unitId} className="space-y-2 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy">
                        {r.userName || r.userUnitId}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {r.date} · asked {when(r.createdAt)} · {r.taskUnitIds.length} item
                        {r.taskUnitIds.length === 1 ? "" : "s"} open
                      </p>
                    </div>
                    <Badge
                      variant={
                        r.status === "approved"
                          ? "success"
                          : r.status === "rejected"
                            ? "destructive"
                            : "warning"
                      }
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <dl className="grid gap-1.5 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">Why incomplete</dt>
                      <dd>{r.whyIncomplete}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Current progress</dt>
                      <dd>{r.currentProgress}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Expected completion</dt>
                      <dd>{r.expectedCompletion}</dd>
                    </div>
                  </dl>
                  {r.taskUnitIds.length ? (
                    <p className="text-xs text-muted-foreground">
                      Work: {r.taskUnitIds.join(", ")}
                    </p>
                  ) : null}
                  {r.status === "rejected" && r.rejectReason ? (
                    <p className="text-xs text-destructive">Rejected: {r.rejectReason}</p>
                  ) : null}
                  {r.status !== "pending" && (r.approvedByName || r.approvedByUnitId) ? (
                    <p className="text-xs text-muted-foreground">
                      By {r.approvedByName || r.approvedByUnitId}
                      {r.decidedAt ? ` · ${when(r.decidedAt)}` : ""}
                      {r.consumedAt ? " · checked out" : ""}
                    </p>
                  ) : null}
                  {r.status === "pending" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={own || busyId === r.unitId}
                        onClick={() => void decide(r, "approved")}
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={own || busyId === r.unitId}
                        onClick={() => {
                          setRejectReason("");
                          setRejectTarget(r);
                        }}
                      >
                        Reject
                      </Button>
                      {own ? (
                        <span className="basis-full text-xs text-muted-foreground sm:basis-auto">
                          Another approver must decide your request
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Reject checkout request</DialogTitle>
            <DialogDescription>
              {rejectTarget
                ? `${rejectTarget.userName || rejectTarget.userUnitId} will be asked to finish or resubmit.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-2">
            <Label htmlFor="co-reject">Reason</Label>
            <Textarea
              id="co-reject"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="e.g. Please finish the filing before leaving"
            />
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={Boolean(busyId) || rejectReason.trim().length < 3}
              onClick={async () => {
                if (!rejectTarget) return;
                const ok = await decide(rejectTarget, "rejected", rejectReason.trim());
                if (ok) setRejectTarget(null);
              }}
            >
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
