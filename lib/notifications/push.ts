import { prisma } from "@/lib/db/prisma";

/** Expo push service (https://docs.expo.dev/push-notifications/sending-notifications/). */
const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
/** Expo accepts at most 100 messages per request. */
const BATCH = 100;
const TIMEOUT_MS = 5000;

export type PushPayload = {
  title: string;
  body?: string | null;
  /** Website path the app maps to a screen on tap (mobile src/core/web-href.ts). */
  href?: string | null;
  notificationUnitId?: string;
  type?: string;
};

type PushTicket =
  | { status: "ok"; id: string }
  | { status: "error"; message: string; details?: { error?: string } };

/**
 * Sends a push to every registered device of these users. Best effort: never throws,
 * and tokens Expo reports as DeviceNotRegistered (app uninstalled / logged out) are deleted.
 */
export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<void> {
  try {
    if (!userIds.length) return;
    const devices = await prisma.deviceToken.findMany({
      where: { userId: { in: userIds } },
      select: { token: true },
    });
    if (!devices.length) return;

    const messages = devices.map((d) => ({
      to: d.token,
      title: payload.title,
      body: payload.body ?? undefined,
      sound: "default",
      channelId: "default",
      priority: "high",
      data: {
        href: payload.href ?? null,
        notificationUnitId: payload.notificationUnitId ?? null,
        type: payload.type ?? null,
      },
    }));

    const dead: string[] = [];
    for (let i = 0; i < messages.length; i += BATCH) {
      const batch = messages.slice(i, i + BATCH);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(EXPO_PUSH_URL, {
          method: "POST",
          headers: {
            accept: "application/json",
            "accept-encoding": "gzip, deflate",
            "content-type": "application/json",
          },
          body: JSON.stringify(batch),
          signal: controller.signal,
        });
        const json = (await res.json().catch(() => null)) as { data?: PushTicket[] } | null;
        json?.data?.forEach((ticket, idx) => {
          if (ticket.status === "error" && ticket.details?.error === "DeviceNotRegistered") {
            dead.push(batch[idx]!.to);
          }
        });
      } finally {
        clearTimeout(timer);
      }
    }
    if (dead.length) {
      await prisma.deviceToken.deleteMany({ where: { token: { in: dead } } });
    }
  } catch (e) {
    console.warn("[push] send failed", e);
  }
}
