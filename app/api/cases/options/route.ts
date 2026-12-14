import { apiHandler, jsonFail, jsonOk, parseBody } from "@/lib/api/response";
import { requirePerm } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { createCaseOptionSchema } from "@/lib/validations/cases.schema";
import { CASE_TYPES } from "@/config/company/case-types";
import {
  getStageOptionsForCaseType,
  isStageAllowedForCaseType,
  stageValidationMessage,
} from "@/config/company/case-stages";
import { isClientOnlyUser } from "@/lib/auth/client-portal";
import type { CaseOptionDto } from "@/features/cases/lib/case-options";

function toDto(o: {
  id: string;
  kind: string;
  value: string;
  label: string;
  caseType: string | null;
}): CaseOptionDto {
  return {
    id: o.id,
    kind: o.kind === "case_stage" ? "case_stage" : "case_type",
    value: o.value,
    label: o.label,
    caseType: o.caseType ?? null,
  };
}

const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** All office-added case types + statuses (small list; form merges with built-ins). */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "cases", "view");
  if (!user) return response;

  const rows = await prisma.caseOption.findMany({
    orderBy: { createdAt: "asc" },
    take: 1000,
  });
  return jsonOk({ options: rows.map(toDto) });
});

export const POST = apiHandler(async (request) => {
  const { user, response } = await requirePerm(request, "cases", "create");
  if (!user) return response;
  if (isClientOnlyUser(user.roles)) {
    return jsonFail("FORBIDDEN", "You don’t have access. Ask admin.", 403);
  }

  const parsed = parseBody(createCaseOptionSchema, await request.json());
  if (!parsed.success) return parsed.response;
  const { kind, value } = parsed.data;
  const caseType = kind === "case_stage" ? parsed.data.caseType || null : null;
  const label = parsed.data.label || value;

  // Already a built-in value? Return it so the form just selects it.
  if (kind === "case_type") {
    const builtIn = CASE_TYPES.find(
      (t) => same(t.value, value) || same(t.label, value)
    );
    if (builtIn) {
      return jsonFail("CONFLICT", `“${builtIn.label}” already exists`, 409);
    }
  } else {
    const builtIn = getStageOptionsForCaseType(caseType).find((s) =>
      same(s.value, value)
    );
    if (builtIn) {
      return jsonFail("CONFLICT", `“${builtIn.label}” already exists`, 409);
    }
    if (!isStageAllowedForCaseType(value, caseType)) {
      return jsonFail("VALIDATION", stageValidationMessage(value, caseType), 400);
    }
  }

  const dupe = await prisma.caseOption.findFirst({
    where: {
      kind,
      caseType,
      value: { equals: value, mode: "insensitive" },
    },
  });
  if (dupe) {
    return jsonFail("CONFLICT", `“${dupe.label}” already exists`, 409);
  }

  const created = await prisma.caseOption.create({
    data: { kind, value, label, caseType, createdById: user.id },
  });

  await writeAudit({
    actorUnitId: user.unitId,
    action: "case_option.create",
    entity: "CaseOption",
    entityUnitId: null,
    meta: { kind, value, label, caseType },
  });

  return jsonOk({ option: toDto(created) }, 201);
});
