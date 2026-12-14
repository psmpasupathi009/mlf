import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { expenseLedgerForClient } from "@/features/accounts/server/expense-ledger";
import { requireLedgerAccess } from "@/features/accounts/server/ledger-guard";

/** Client expense account: one row per case (received / spent / balance). */
export const GET = apiHandler(async (request, context) => {
  const { user, response } = await requireLedgerAccess(request);
  if (!user) return response;

  const { unitId } = (await context.params) ?? {};
  const client = unitId
    ? await prisma.client.findUnique({ where: { unitId }, select: { unitId: true } })
    : null;
  if (!client) return jsonFail("NOT_FOUND", "Client not found", 404);

  return jsonOk({ ledger: await expenseLedgerForClient(client.unitId) });
});
