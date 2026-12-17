import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { isSuperAdminMobile } from "@/lib/auth/mobile";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { decideCheckoutRequestSchema } from "@/lib/validations/hrms.schema";
import { notifyUser, scheduleNotify } from "@/lib/notifications/notify";
import { toCheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";

/**
 * POST /api/hrms/checkout-requests/[unitId]/decide — tasks.approve_checkout.
 * Approval only unlocks the next check-out attempt (no auto check-out:
 * check-out needs the employee's location).
 */
export const POST = apiHandler(async (request, context) => {
  const { user, response } = await requirePerm(request, "tasks", "approve_checkout");
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const item = unitId
    ? await prisma.checkoutRequest.findUnique({ where: { unitId } })
    : null;
  if (!item) return jsonFail("NOT_FOUND", "Checkout request not found", 404);
  if (item.status !== "pending") {
    return jsonFail("CONFLICT", "This request has already been decided", 409);
  }
  // Only the Super Admin may decide their own request; everyone else needs another approver.
  if (item.userId === user.id && !isSuperAdminMobile(user.mobile)) {
    return jsonFail("FORBIDDEN", "You cannot decide your own checkout request", 403);
  }

  const raw = await request.json().catch(() => ({}));
  const parsed = decideCheckoutRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonFail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400,
      parsed.error.issues
    );
  }
  const { decision } = parsed.data;
  const rejectReason =
    decision === "rejected" ? parsed.data.rejectReason?.trim() || null : null;

  // Conditional update guards against two approvers deciding at once.
  const res = await prisma.checkoutRequest.updateMany({
    where: { id: item.id, status: "pending" },
    data: {
      status: decision,
      approvedById: user.id,
      approvedByUnitId: user.unitId,
      decidedAt: new Date(),
      rejectReason,
    },
  });
  if (res.count === 0) {
    return jsonFail("CONFLICT", "This request has already been decided", 409);
  }
  const updated = await prisma.checkoutRequest.findUniqueOrThrow({
    where: { id: item.id },
  });

  await writeAudit({
    actorUnitId: user.unitId,
    action: `checkout_request.${decision}`,
    entity: "CheckoutRequest",
    entityUnitId: updated.unitId,
    meta: { employeeUnitId: updated.userUnitId, date: updated.date, rejectReason },
  });

  scheduleNotify(() =>
    notifyUser({
      userId: updated.userId,
      userUnitId: updated.userUnitId,
      type: "checkout_decided",
      title:
        decision === "approved"
          ? "Checkout approved — you can check out now"
          : "Checkout request rejected",
      body: decision === "rejected" ? rejectReason : null,
      href: "/hrms",
      meta: { checkoutRequestUnitId: updated.unitId, decision },
    })
  );

  const people = await prisma.user.findMany({
    where: { unitId: { in: [updated.userUnitId, user.unitId] } },
    select: { unitId: true, name: true },
  });
  const names = new Map(people.map((p) => [p.unitId, p.name]));
  return jsonOk({
    request: toCheckoutRequestSummary(updated, {
      userName: names.get(updated.userUnitId) ?? null,
      approvedByName: names.get(user.unitId) ?? null,
    }),
  });
});
