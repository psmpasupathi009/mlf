import { z } from "zod";
import { apiHandler, jsonOk, parseBody } from "@/lib/api/response";
import { requireUser } from "@/lib/api/guard";
import { prisma } from "@/lib/db/prisma";

const tokenSchema = z
  .string()
  .trim()
  .regex(/^Expo(nent)?PushToken\[[^\]]+\]$/, "Invalid push token");

const registerSchema = z.object({
  token: tokenSchema,
  platform: z.enum(["android", "ios"]),
});

const unregisterSchema = z.object({ token: tokenSchema });

/**
 * Register this phone for push (mobile app, after login). A token belongs to one
 * device, so it moves to whoever logged in last on that device.
 */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  const parsed = parseBody(registerSchema, await request.json());
  if (!parsed.success) return parsed.response;
  const { token, platform } = parsed.data;

  await prisma.deviceToken.upsert({
    where: { token },
    create: { token, platform, userId: user.id, userUnitId: user.unitId },
    update: { platform, userId: user.id, userUnitId: user.unitId },
  });
  return jsonOk({ registered: true });
});

/** Stop pushes to this phone (mobile app, on logout): DELETE /api/devices?token=…. Owner only. */
export const DELETE = apiHandler(async (request) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  // ?token=… (DELETE bodies are unreliable across clients).
  const token = new URL(request.url).searchParams.get("token");
  const parsed = parseBody(unregisterSchema, { token });
  if (!parsed.success) return parsed.response;

  await prisma.deviceToken.deleteMany({ where: { token: parsed.data.token, userId: user.id } });
  return jsonOk({ removed: true });
});
