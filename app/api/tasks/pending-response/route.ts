import { apiHandler, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/api/guard";
import { isClientOnlyUser } from "@/lib/auth/client-portal";
import { findIncompleteWork } from "@/features/tasks/server/pending-response";
import { evaluateCheckoutGate } from "@/features/tasks/server/checkout-gate";
import { toCheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";

/**
 * Current user's incomplete work for today (+ overdue) and today's checkout
 * request state. Drives the check-out reason dialog and the logout reminder.
 */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  if (isClientOnlyUser(user.roles)) {
    return jsonOk({
      tasks: [] as const,
      count: 0,
      checkoutRequest: null,
      canCheckOut: true,
    });
  }

  const [tasks, gate] = await Promise.all([
    findIncompleteWork(user.unitId),
    evaluateCheckoutGate(user),
  ]);
  return jsonOk({
    tasks,
    count: tasks.length,
    checkoutRequest: gate.request ? toCheckoutRequestSummary(gate.request) : null,
    canCheckOut: gate.decision.allowed,
    gateCode: gate.decision.allowed ? null : gate.decision.code,
  });
});
