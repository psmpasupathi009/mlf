import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { checkInOutSchema } from "@/lib/validations/hrms.schema";
import { toAttendanceSummary } from "@/features/hrms/server/serialize";
import { evaluateCheckoutGate } from "@/features/tasks/server/checkout-gate";

/**
 * Check-out gate:
 * 1. No incomplete work → check out.
 * 2. Approved (unused) checkout request today → check out, mark it consumed.
 * 3. Otherwise 400 CHECKOUT_REASON_REQUIRED / CHECKOUT_APPROVAL_PENDING so the
 *    UI opens the reason dialog or shows "awaiting approval".
 */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "hrms", "own_attendance");
  if (!user) return response;

  const raw = await request.json().catch(() => ({}));
  const parsed = checkInOutSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonFail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400,
      parsed.error.issues
    );
  }

  const gate = await evaluateCheckoutGate(user);
  const today = gate.date;

  const { latitude, longitude, accuracy, notes } = parsed.data;
  const existing = await prisma.attendance.findUnique({
    where: { userId_date: { userId: user.id, date: today } },
  });

  if (!existing?.checkInAt) {
    return jsonFail("CONFLICT", "Check in before checking out", 409);
  }
  if (existing.checkOutAt) {
    return jsonFail("CONFLICT", "Already checked out today", 409);
  }

  if (!gate.decision.allowed) {
    const n = gate.incompleteCount;
    const what = `${n} incomplete work item${n === 1 ? "" : "s"}`;
    return jsonFail(
      gate.decision.code,
      gate.decision.code === "CHECKOUT_APPROVAL_PENDING"
        ? `You have ${what}. Your checkout request is waiting for admin approval.`
        : `You have ${what}. Submit a reason for admin approval before checking out.`,
      400,
      { incompleteCount: n, checkoutRequestUnitId: gate.request?.unitId ?? null }
    );
  }

  const record = await prisma.attendance.update({
    where: { id: existing.id },
    data: {
      checkOutAt: new Date(),
      notes: notes || existing.notes,
      checkOutLat: latitude,
      checkOutLng: longitude,
      checkOutAccuracy: accuracy ?? null,
    },
  });

  if (gate.decision.via === "approved_request" && gate.request) {
    await prisma.checkoutRequest.update({
      where: { id: gate.request.id },
      data: { consumedAt: new Date() },
    });
  }

  return jsonOk({ attendance: toAttendanceSummary(record) });
});
