import { NextResponse } from "next/server";
import { apiHandler, jsonFail, jsonOk, parsePagination } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { writeAudit, pickAuditFields } from "@/lib/audit";
import { createExpenseFieldsSchema } from "@/lib/validations/expenses.schema";
import { categoryLabel, toExpenseSummary } from "@/features/expenses/server/serialize";
import {
  findCaseForExpense,
  resolveExpenseActorsByIds,
  resolveExpenseCasesByUnitIds,
} from "@/features/expenses/server/actors";
import {
  buildExpensesSummaryWhere,
  buildExpensesWhere,
  OFFICE_KIND_WHERE,
  parseExpensesFilters,
} from "@/features/expenses/server/filters";
import { storage } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { clientRateKey } from "@/lib/rate-limit/client-key";
import { compliance } from "@/config/company/compliance";

export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "expenses", "view");
  if (!user) return response;

  const { searchParams } = new URL(request.url);
  const { page, pageSize, skip } = parsePagination(searchParams);
  const filters = parseExpensesFilters(searchParams);
  const where = buildExpensesWhere(filters);
  const summaryWhere = buildExpensesSummaryWhere(filters);

  const sumWhere = (extra: object) => ({ AND: [summaryWhere, extra] });
  const [rows, total, aggregate, officeAgg, caseAgg] = await Promise.all([
    prisma.officeExpense.findMany({
      where,
      orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.officeExpense.count({ where }),
    prisma.officeExpense.aggregate({
      where: summaryWhere,
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.officeExpense.aggregate({
      where: sumWhere(OFFICE_KIND_WHERE),
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.officeExpense.aggregate({
      where: sumWhere({ kind: "case" }),
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const [actorMap, caseMap] = await Promise.all([
    resolveExpenseActorsByIds(rows.flatMap((r) => [r.createdById, r.voidedById])),
    resolveExpenseCasesByUnitIds(rows.map((r) => r.caseUnitId)),
  ]);

  const data = rows.map((r) =>
    toExpenseSummary(r, {
      createdBy: r.createdById ? actorMap.get(r.createdById) ?? null : null,
      voidedBy: r.voidedById ? actorMap.get(r.voidedById) ?? null : null,
      caseRef: r.caseUnitId ? caseMap.get(r.caseUnitId) ?? null : null,
    })
  );

  return NextResponse.json({
    ok: true,
    data,
    meta: { page, pageSize, total },
    summary: {
      totalAmount: aggregate._sum.amount ?? 0,
      entryCount: aggregate._count._all,
      officeAmount: officeAgg._sum.amount ?? 0,
      officeCount: officeAgg._count._all,
      caseAmount: caseAgg._sum.amount ?? 0,
      caseCount: caseAgg._count._all,
    },
  });
});

/** Multipart create: fields + required bill file. */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "expenses", "create");
  if (!user) return response;

  const limited = await rateLimit(
    clientRateKey(request, "expense-create", user.unitId),
    30,
    15 * 60 * 1000
  );
  if (!limited.allowed) {
    return jsonFail(
      "RATE_LIMITED",
      "Too many submissions. Try again in a few minutes.",
      429
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return jsonFail("VALIDATION", "Send the expense as a multipart form", 400);
  }

  const form = await request.formData();
  // Bill / receipt is optional.
  const rawFile = form.get("file");
  const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
  if (file && file.size > compliance.uploads.maxBytes) {
    return jsonFail("VALIDATION", "File too large (max 10 MB)", 400);
  }

  const parsed = createExpenseFieldsSchema.safeParse({
    expenseDate: form.get("expenseDate")?.toString() ?? "",
    category: form.get("category")?.toString() ?? "",
    vendor: form.get("vendor")?.toString() ?? "",
    description: form.get("description")?.toString() ?? "",
    otherCategory: form.get("otherCategory")?.toString() ?? "",
    amount: form.get("amount")?.toString() ?? "",
    paymentMode: form.get("paymentMode")?.toString() || "cash",
    kind: form.get("kind")?.toString() || "office",
    caseUnitId: form.get("caseUnitId")?.toString() ?? "",
  });
  if (!parsed.success) {
    return jsonFail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400,
      parsed.error.issues
    );
  }
  const input = parsed.data;

  const linkedCase =
    input.kind === "case" && input.caseUnitId
      ? await findCaseForExpense(input.caseUnitId)
      : null;
  if (input.kind === "case" && !linkedCase) {
    return jsonFail("VALIDATION", "Case not found", 400);
  }

  const expenseUnitId = await nextUnitId("expense");

  let stored: Awaited<ReturnType<typeof storage.put>> | null = null;
  if (file) {
    try {
      stored = await storage.put({
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type || "application/octet-stream",
        originalName: file.name,
        folder: expenseUnitId,
      });
    } catch (error) {
      return jsonFail(
        "VALIDATION",
        error instanceof Error ? error.message : "Upload failed",
        400
      );
    }
  }

  const otherCategory =
    input.category === "others" ? input.otherCategory?.trim() || null : null;

  let created = await prisma.officeExpense.create({
    data: {
      unitId: expenseUnitId,
      expenseDate: input.expenseDate,
      category: input.category,
      otherCategory,
      vendor: input.vendor?.trim() ? input.vendor.trim() : undefined,
      // Note is optional; keep the record readable without one.
      description: input.description?.trim() || otherCategory || categoryLabel(input.category),
      amount: input.amount,
      paymentMode: input.paymentMode,
      kind: input.kind,
      ...(linkedCase
        ? {
            caseId: linkedCase.id,
            caseUnitId: linkedCase.unitId,
            clientUnitId: linkedCase.clientUnitId,
          }
        : {}),
      createdById: user.id,
    },
  });

  if (stored) {
    const document = await prisma.document.create({
      data: {
        unitId: await nextUnitId("document"),
        title: `Bill — ${expenseUnitId}`,
        docType: "receipt",
        expenseId: created.id,
        expenseUnitId: created.unitId,
        fileKey: stored.key,
        mimeType: stored.mimeType,
        size: stored.size,
        originalName: stored.originalName,
        uploadedById: user.id,
      },
    });
    created = await prisma.officeExpense.update({
      where: { id: created.id },
      data: {
        billDocumentId: document.id,
        billDocumentUnitId: document.unitId,
      },
    });
  }

  await writeAudit({
    actorUnitId: user.unitId,
    action: "expense.create",
    entity: "OfficeExpense",
    entityUnitId: created.unitId,
    meta: {
      after: pickAuditFields(created as Record<string, unknown>, [
        "expenseDate",
        "category",
        "vendor",
        "description",
        "amount",
        "paymentMode",
        "billDocumentUnitId",
        "kind",
        "caseUnitId",
        "otherCategory",
      ] as const),
    },
  });

  return jsonOk(
    {
      expense: toExpenseSummary(created, {
        caseRef: linkedCase ? { unitId: linkedCase.unitId, label: linkedCase.label } : null,
      }),
    },
    201
  );
});
