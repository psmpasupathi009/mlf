import { apiHandler, jsonOk } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { containsInsensitive } from "@/lib/db/search";
import { isStaffUser } from "@/lib/auth/client-portal";
import { requireChatUser, toContact } from "@/features/chat/server/chat";

/** Active office staff I can chat with (everyone except me). */
export const GET = apiHandler(async (request) => {
  const { user, response } = await requireChatUser(request);
  if (!user) return response;

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const digits = q.replace(/\D/g, "");

  const rows = await prisma.user.findMany({
    where: {
      isActive: true,
      id: { not: user.id },
      ...(q
        ? {
            OR: [
              { name: containsInsensitive(q) },
              { unitId: containsInsensitive(q) },
              ...(digits ? [{ mobile: { contains: digits } }] : []),
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    take: 300,
    select: { unitId: true, name: true, designation: true, roles: true },
  });

  return jsonOk({
    contacts: rows.filter((r) => isStaffUser(r.roles)).map(toContact),
  });
});
