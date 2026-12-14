import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { expenseLedgerForCase } from "@/features/accounts/server/expense-ledger";
import { requireLedgerAccess } from "@/features/accounts/server/ledger-guard";

/** Case expense account: received from client (credit) vs spent on case (debit). */
export const GET = apiHandler(async (request, context) => {
  const { user, response } = await requireLedgerAccess(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const item = unitId
    ? await prisma.case.findUnique({ where: { unitId }, select: { unitId: true } })
    : null;
  if (!item) return jsonFail("NOT_FOUND", "Case not found", 404);

  return jsonOk({ ledger: await expenseLedgerForCase(item.unitId) });
});
