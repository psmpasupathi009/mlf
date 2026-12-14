import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Route-level tests for HRMS check-in / check-out and the checkout-approval
 * gate, with an in-memory Prisma stand-in (no database).
 */

type Att = {
  id: string;
  unitId: string;
  userId: string;
  userUnitId: string;
  date: string;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  notes: string | null;
  checkInLat: number | null;
  checkInLng: number | null;
  checkInAccuracy: number | null;
  checkOutLat: number | null;
  checkOutLng: number | null;
  checkOutAccuracy: number | null;
  createdAt: Date;
  updatedAt: Date;
};

type Req = {
  id: string;
  unitId: string;
  userId: string;
  userUnitId: string;
  date: string;
  status: string;
  consumedAt: Date | null;
  createdAt: Date;
  whyIncomplete: string;
  currentProgress: string;
  expectedCompletion: string;
  taskUnitIds: string[];
  approvedById: string | null;
  approvedByUnitId: string | null;
  decidedAt: Date | null;
  rejectReason: string | null;
  updatedAt: Date;
};

const db = vi.hoisted(() => ({
  attendance: [] as Att[],
  requests: [] as Req[],
  incompleteCount: 0,
  onLeave: false,
  holiday: null as null | { title: string },
  seq: 0,
}));

const USER = vi.hoisted(() => ({
  id: "u1",
  unitId: "EMP-00021",
  name: "Super Admin",
  roles: ["admin"],
  isActive: true,
}));

vi.mock("@/lib/api/guard", () => ({
  requirePerm: vi.fn(async () => ({ user: USER, response: null })),
  requireUser: vi.fn(async () => ({ user: USER, response: null })),
}));

vi.mock("@/lib/ids", () => ({
  nextUnitId: vi.fn(async (entity: string) => `${entity.toUpperCase()}-${++db.seq}`),
}));

vi.mock("@/lib/audit", () => ({ writeAudit: vi.fn(async () => undefined) }));

vi.mock("@/lib/notifications/notify", () => ({
  scheduleNotify: vi.fn(),
  notifyUsers: vi.fn(),
  notifyUser: vi.fn(),
}));

vi.mock("@/features/hrms/server/office-holiday", () => ({
  findOfficeHolidayForDate: vi.fn(async () => db.holiday),
}));

vi.mock("@/features/tasks/server/notify-admins", () => ({
  findCheckoutApprovers: vi.fn(async () => []),
}));

vi.mock("@/features/tasks/server/pending-response", () => ({
  countIncompleteWork: vi.fn(async () => db.incompleteCount),
  findIncompleteWork: vi.fn(async () =>
    Array.from({ length: db.incompleteCount }, (_, i) => ({ unitId: `TSK-${i + 1}` }))
  ),
}));

vi.mock("@/lib/db/prisma", () => {
  const findAtt = (userId: string, date: string) =>
    db.attendance.find((a) => a.userId === userId && a.date === date) ?? null;
  return {
    prisma: {
      attendance: {
        findUnique: vi.fn(
          async ({ where }: { where: { userId_date: { userId: string; date: string } } }) =>
            findAtt(where.userId_date.userId, where.userId_date.date)
        ),
        create: vi.fn(async ({ data }: { data: Partial<Att> }) => {
          const row: Att = {
            id: `a${db.attendance.length + 1}`,
            unitId: data.unitId!,
            userId: data.userId!,
            userUnitId: data.userUnitId!,
            date: data.date!,
            checkInAt: data.checkInAt ?? null,
            checkOutAt: null,
            notes: data.notes ?? null,
            checkInLat: data.checkInLat ?? null,
            checkInLng: data.checkInLng ?? null,
            checkInAccuracy: data.checkInAccuracy ?? null,
            checkOutLat: null,
            checkOutLng: null,
            checkOutAccuracy: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          db.attendance.push(row);
          return row;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<Att> }) => {
          const row = db.attendance.find((a) => a.id === where.id)!;
          Object.assign(row, data);
          return row;
        }),
      },
      leaveRequest: {
        findFirst: vi.fn(async () => (db.onLeave ? { unitId: "LVE-1" } : null)),
      },
      checkoutRequest: {
        findFirst: vi.fn(async ({ where }: { where: { userId: string; date: string } }) => {
          const rows = db.requests
            .filter((r) => r.userId === where.userId && r.date === where.date)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          return rows[0] ?? null;
        }),
        create: vi.fn(async ({ data }: { data: Partial<Req> }) => {
          const row = {
            id: `r${db.requests.length + 1}`,
            consumedAt: null,
            approvedById: null,
            approvedByUnitId: null,
            decidedAt: null,
            rejectReason: null,
            createdAt: new Date(Date.now() + db.requests.length),
            updatedAt: new Date(),
            ...data,
          } as Req;
          db.requests.push(row);
          return row;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<Req> }) => {
          const row = db.requests.find((r) => r.id === where.id)!;
          Object.assign(row, data);
          return row;
        }),
      },
      user: { findMany: vi.fn(async () => [{ unitId: USER.unitId, name: USER.name }]) },
    },
  };
});

import { POST as checkIn } from "@/app/api/hrms/attendance/check-in/route";
import { POST as checkOut } from "@/app/api/hrms/attendance/check-out/route";
import { POST as submitReason } from "@/app/api/hrms/checkout-requests/route";
import { istDateKey } from "@/lib/utils/ist";

const LOC = { latitude: 11.341, longitude: 77.7172, accuracy: 20 };

function post(body: unknown) {
  return new Request("http://test.local/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function call(
  handler: (req: Request, ctx: { params?: Promise<Record<string, string>> }) => Promise<Response> | Response,
  body: unknown
) {
  const res = await handler(post(body), {});
  return {
    status: res.status,
    json: (await res.json()) as { error: { code: string; message: string } },
  };
}

const REASON = {
  whyIncomplete: "Waiting for client documents",
  currentProgress: "Draft ready",
  expectedCompletion: "Tomorrow 11 AM",
};

beforeEach(() => {
  db.attendance = [];
  db.requests = [];
  db.incompleteCount = 0;
  db.onLeave = false;
  db.holiday = null;
});

describe("check-in", () => {
  it("checks in once with location, then rejects a second check-in", async () => {
    const first = await call(checkIn, LOC);
    expect(first.status).toBe(200);
    expect(db.attendance).toHaveLength(1);
    expect(db.attendance[0]!.date).toBe(istDateKey());
    expect(db.attendance[0]!.checkInLat).toBe(LOC.latitude);

    const again = await call(checkIn, LOC);
    expect(again.status).toBe(409);
    expect(again.json.error.message).toMatch(/already checked in/i);
  });

  it("requires location", async () => {
    const res = await call(checkIn, {});
    expect(res.status).toBe(400);
    expect(db.attendance).toHaveLength(0);
  });

  it("blocks check-in on an office holiday or approved leave", async () => {
    db.holiday = { title: "Pongal" };
    expect((await call(checkIn, LOC)).status).toBe(409);
    db.holiday = null;
    db.onLeave = true;
    expect((await call(checkIn, LOC)).status).toBe(409);
    expect(db.attendance).toHaveLength(0);
  });
});

describe("check-out", () => {
  it("requires a check-in first", async () => {
    const res = await call(checkOut, LOC);
    expect(res.status).toBe(409);
    expect(res.json.error.message).toMatch(/check in before/i);
  });

  it("checks out directly when there is no incomplete work, only once", async () => {
    await call(checkIn, LOC);
    const out = await call(checkOut, LOC);
    expect(out.status).toBe(200);
    expect(db.attendance[0]!.checkOutAt).toBeInstanceOf(Date);
    expect(db.attendance[0]!.checkOutLat).toBe(LOC.latitude);

    const again = await call(checkOut, LOC);
    expect(again.status).toBe(409);
    expect(again.json.error.message).toMatch(/already checked out/i);
  });

  it("requires location for check-out", async () => {
    await call(checkIn, LOC);
    expect((await call(checkOut, {})).status).toBe(400);
    expect(db.attendance[0]!.checkOutAt).toBeNull();
  });

  it("full approval flow: blocked → reason → pending → approved → check-out consumes approval", async () => {
    await call(checkIn, LOC);
    db.incompleteCount = 2;

    // 1. Blocked, asks for a reason.
    const blocked = await call(checkOut, LOC);
    expect(blocked.status).toBe(400);
    expect(blocked.json.error.code).toBe("CHECKOUT_REASON_REQUIRED");
    expect(db.attendance[0]!.checkOutAt).toBeNull();

    // 2. Submit reason — saved as pending with the open work attached.
    const sent = await call(submitReason, REASON);
    expect(sent.status).toBe(201);
    expect(db.requests).toHaveLength(1);
    expect(db.requests[0]!.status).toBe("pending");
    expect(db.requests[0]!.taskUnitIds).toEqual(["TSK-1", "TSK-2"]);

    // 3. Duplicate submission while pending is refused.
    expect((await call(submitReason, REASON)).status).toBe(409);

    // 4. Still blocked while waiting.
    const waiting = await call(checkOut, LOC);
    expect(waiting.status).toBe(400);
    expect(waiting.json.error.code).toBe("CHECKOUT_APPROVAL_PENDING");

    // 5. Admin approves → check-out works and marks the approval consumed.
    db.requests[0]!.status = "approved";
    const out = await call(checkOut, LOC);
    expect(out.status).toBe(200);
    expect(db.attendance[0]!.checkOutAt).toBeInstanceOf(Date);
    expect(db.requests[0]!.consumedAt).toBeInstanceOf(Date);
  });

  it("rejected request → must resubmit; still blocked until approved", async () => {
    await call(checkIn, LOC);
    db.incompleteCount = 1;
    await call(submitReason, REASON);
    db.requests[0]!.status = "rejected";

    const blocked = await call(checkOut, LOC);
    expect(blocked.json.error.code).toBe("CHECKOUT_REASON_REQUIRED");

    const resent = await call(submitReason, REASON);
    expect(resent.status).toBe(201);
    expect(db.requests).toHaveLength(2);
    expect((await call(checkOut, LOC)).json.error.code).toBe("CHECKOUT_APPROVAL_PENDING");
  });

  it("finishing all work lets the employee check out without approval", async () => {
    await call(checkIn, LOC);
    db.incompleteCount = 1;
    expect((await call(checkOut, LOC)).status).toBe(400);
    db.incompleteCount = 0;
    expect((await call(checkOut, LOC)).status).toBe(200);
  });
});

describe("checkout reason submission", () => {
  it("needs a check-in, incomplete work, and all three fields", async () => {
    db.incompleteCount = 1;
    expect((await call(submitReason, REASON)).status).toBe(409); // not checked in

    await call(checkIn, LOC);
    expect((await call(submitReason, { ...REASON, currentProgress: "" })).status).toBe(400);

    db.incompleteCount = 0;
    const none = await call(submitReason, REASON);
    expect(none.status).toBe(409);
    expect(none.json.error.message).toMatch(/check out directly/i);
  });
});
