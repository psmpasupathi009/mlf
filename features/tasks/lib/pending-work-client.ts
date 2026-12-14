"use client";

import { apiFetch, getErrorMessage } from "@/lib/api/client";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import type { CheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";

export type PendingWorkState = {
  tasks: OfficeTaskSummary[];
  checkoutRequest: CheckoutRequestSummary | null;
  canCheckOut: boolean;
  gateCode: "CHECKOUT_REASON_REQUIRED" | "CHECKOUT_APPROVAL_PENDING" | null;
};

export type PendingWorkResult =
  | ({ ok: true } & PendingWorkState)
  | { ok: false; error: string };

/** Today's incomplete work + checkout request state for the current user. */
export async function fetchPendingWork(): Promise<PendingWorkResult> {
  const { ok, data } = await apiFetch<PendingWorkState>("/api/tasks/pending-response");
  if (!ok) {
    return {
      ok: false,
      error: getErrorMessage(data as Record<string, unknown>, "Could not check pending work"),
    };
  }
  const body = data as unknown as Partial<PendingWorkState>;
  return {
    ok: true,
    tasks: body.tasks ?? [],
    checkoutRequest: body.checkoutRequest ?? null,
    canCheckOut: body.canCheckOut ?? true,
    gateCode: body.gateCode ?? null,
  };
}
