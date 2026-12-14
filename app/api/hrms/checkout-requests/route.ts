import type { Prisma } from "@prisma/client";
import { apiHandler, jsonFail, jsonOk, jsonOkList, parsePagination } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { writeAudit } from "@/lib/audit";
import { istDateKey } from "@/lib/utils/ist";
import { createCheckoutRequestSchema } from "@/lib/validations/hrms.schema";
import { findIncompleteWork } from "@/features/tasks/server/pending-response";
import { findLatestCheckoutRequest } from "@/features/tasks/server/checkout-gate";
import { findCheckoutApprovers } from "@/features/tasks/server/notify-admins";
import { notifyUsers, scheduleNotify } from "@/lib/notifications/notify";
import { toCheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";

async function withNames(rows: Awaited<ReturnType<typeof prisma.checkoutRequest.findMany>>) {
  const unitIds = [
    ...new Set(
      rows.flatMap((r) => [r.userUnitId, r.approvedByUnitId]).filter(Boolean) as string[]
    ),
  ];
  const people = unitIds.length
    ? await prisma.user.findMany({
        where: { unitId: { in: unitIds } },
        select: { unitId: true, name: true },
      })
    : [];
  const names = new Map(people.map((p) => [p.unitId, p.name]));
  return rows.map((r) =>
    toCheckoutRequestSummary(r, {
      userName: names.get(r.userUnitId) ?? null,
      approvedByName: r.approvedByUnitId ? (names.get(r.approvedByUnitId) ?? null) : null,
    })
  );
}

/**
 * GET /api/hrms/checkout-requests
 * - Employees: own requests (mine=1 implied without tasks.approve_checkout).
 * - Approvers: all, filter status=pending|approved|rejected|decided, date, from/to, userUnitId.
 */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "hrms", "own_attendance");
  if (!user) return response;

  const { searchParams } = new URL(request.url);
  const { page, pageSize, skip } = parsePagination(searchParams);
  const canApprove = await hasPermission(user.id, "tasks", "approve_checkout");
  const mine = searchParams.get("mine") === "1" || !canApprove;
  const status = searchParams.get("status")?.trim();
  const date = searchParams.get("date")?.trim();
  const from = searchParams.get("from")?.trim();
  const to = searchParams.get("to")?.trim();
  const userUnitId = searchParams.get("userUnitId")?.trim();

  const where: Prisma.CheckoutRequestWhereInput = {
    ...(mine ? { userId: user.id } : userUnitId ? { userUnitId } : {}),
    ...(status === "decided"
      ? { status: { in: ["approved", "rejected"] } }
      : status
        ? { status }
        : {}),
    ...(date
      ? { date }
      : from || to
        ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
        : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.checkoutRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.checkoutRequest.count({ where }),
  ]);

  return jsonOkList(await withNames(rows), { page, pageSize, total });
});

/** POST — employee submits why work is incomplete; approvers are notified. */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "hrms", "own_attendance");
  if (!user) return response;

  const raw = await request.json().catch(() => ({}));
  const parsed = createCheckoutRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonFail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400,
      parsed.error.issues
    );
  }

  const date = istDateKey();
  const attendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId: user.id, date } },
    select: { checkInAt: true, checkOutAt: true },
  });
  if (!attendance?.checkInAt) {
    return jsonFail("CONFLICT", "Check in before asking to check out", 409);
  }
  if (attendance.checkOutAt) {
    return jsonFail("CONFLICT", "Already checked out today", 409);
  }

  const incomplete = await findIncompleteWork(user.unitId, date);
  if (incomplete.length === 0) {
    return jsonFail(
      "CONFLICT",
      "No incomplete work — you can check out directly",
      409
    );
  }

  const latest = await findLatestCheckoutRequest(user.id, date);
  if (latest?.status === "pending") {
    return jsonFail("CONFLICT", "Your checkout request is already waiting for approval", 409);
  }
  if (latest?.status === "approved" && !latest.consumedAt) {
    return jsonFail("CONFLICT", "Checkout already approved — you can check out now", 409);
  }

  const created = await prisma.checkoutRequest.create({
    data: {
      unitId: await nextUnitId("checkoutRequest"),
      userId: user.id,
      userUnitId: user.unitId,
      date,
      whyIncomplete: parsed.data.whyIncomplete,
      currentProgress: parsed.data.currentProgress,
      expectedCompletion: parsed.data.expectedCompletion,
      taskUnitIds: incomplete.map((t) => t.unitId),
      status: "pending",
    },
  });

  await writeAudit({
    actorUnitId: user.unitId,
    action: "checkout_request.create",
    entity: "CheckoutRequest",
    entityUnitId: created.unitId,
    meta: { date, taskUnitIds: created.taskUnitIds },
  });

  scheduleNotify(async () => {
    const approvers = await findCheckoutApprovers(user.id);
    await notifyUsers(
      approvers.map((a) => ({
        userId: a.id,
        userUnitId: a.unitId,
        type: "checkout_request",
        title: `Checkout approval: ${user.name ?? user.unitId}`,
        body: `${incomplete.length} incomplete · ${parsed.data.whyIncomplete}`,
        href: "/hrms?section=checkout",
        meta: { checkoutRequestUnitId: created.unitId },
      }))
    );
  });

  const [summary] = await withNames([created]);
  return jsonOk({ request: summary }, 201);
});
