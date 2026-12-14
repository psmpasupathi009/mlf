import { jsonFail } from "@/lib/api/response";
import { requireStaffUser } from "@/lib/api/guard";
import { hasPermission } from "@/lib/rbac";

/** Office staff with accounts.view or expenses.view may see expense accounts. */
export async function requireLedgerAccess(request: Request) {
  const { user, response } = await requireStaffUser(request);
  if (!user) return { user: null, response };
  const allowed =
    (await hasPermission(user.id, "accounts", "view")) ||
    (await hasPermission(user.id, "expenses", "view"));
  if (!allowed) {
    return {
      user: null,
      response: jsonFail("FORBIDDEN", "You don’t have access. Ask admin.", 403),
    };
  }
  return { user, response: null };
}
