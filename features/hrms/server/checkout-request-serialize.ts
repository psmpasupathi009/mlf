import type { CheckoutRequest } from "@prisma/client";

export type CheckoutRequestSummary = {
  unitId: string;
  userUnitId: string;
  userName: string | null;
  date: string;
  whyIncomplete: string;
  currentProgress: string;
  expectedCompletion: string;
  taskUnitIds: string[];
  status: string;
  approvedByUnitId: string | null;
  approvedByName: string | null;
  decidedAt: string | null;
  rejectReason: string | null;
  consumedAt: string | null;
  createdAt: string;
};

export function toCheckoutRequestSummary(
  row: CheckoutRequest,
  extras?: { userName?: string | null; approvedByName?: string | null }
): CheckoutRequestSummary {
  return {
    unitId: row.unitId,
    userUnitId: row.userUnitId,
    userName: extras?.userName ?? null,
    date: row.date,
    whyIncomplete: row.whyIncomplete,
    currentProgress: row.currentProgress,
    expectedCompletion: row.expectedCompletion,
    taskUnitIds: row.taskUnitIds,
    status: row.status,
    approvedByUnitId: row.approvedByUnitId ?? null,
    approvedByName: extras?.approvedByName ?? null,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    rejectReason: row.rejectReason ?? null,
    consumedAt: row.consumedAt ? row.consumedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}
