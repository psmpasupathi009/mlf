import type { CheckoutRequest } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { istDateKey } from "@/lib/utils/ist";
import { countIncompleteWork } from "@/features/tasks/server/pending-response";
import {
  decideCheckout,
  type CheckoutDecision,
  type CheckoutRequestStatus,
} from "@/features/tasks/lib/status";

/** Latest checkout request for this employee on an IST day. */
export async function findLatestCheckoutRequest(
  userId: string,
  dateKey: string
): Promise<CheckoutRequest | null> {
  return prisma.checkoutRequest.findFirst({
    where: { userId, date: dateKey },
    orderBy: { createdAt: "desc" },
  });
}

export type CheckoutGateState = {
  date: string;
  incompleteCount: number;
  request: CheckoutRequest | null;
  decision: CheckoutDecision;
};

/** Evaluate whether this employee may check out right now. */
export async function evaluateCheckoutGate(user: {
  id: string;
  unitId: string;
}): Promise<CheckoutGateState> {
  const date = istDateKey();
  const [incompleteCount, request] = await Promise.all([
    countIncompleteWork(user.unitId, date),
    findLatestCheckoutRequest(user.id, date),
  ]);
  const decision = decideCheckout({
    incompleteCount,
    requestStatus: (request?.status as CheckoutRequestStatus) ?? null,
    requestConsumed: Boolean(request?.consumedAt),
  });
  return { date, incompleteCount, request, decision };
}
