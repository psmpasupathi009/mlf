import { prisma } from "@/lib/db/prisma";
import { withDbRetry } from "@/lib/db/unreachable";

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSec: number;
};

/** Concurrent writes to the same counter row (P2034 write conflict, P2002 on first create). */
function isContention(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "P2034" || code === "P2002";
}

const CONTENTION_ATTEMPTS = 10;

function denied(resetAt: Date, now: Date): RateLimitResult {
  return {
    allowed: false,
    retryAfterSec: Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000)),
  };
}

/**
 * Mongo-backed rate limit (works across instances).
 * Every step is an atomic conditional write, so simultaneous requests for the
 * same key can't all slip through (e.g. many parallel requests on a new or
 * expired window). Lost races / write conflicts re-read and try again; if the
 * key stays contended, the request is refused (fail closed) rather than erroring.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  for (let attempt = 1; attempt <= CONTENTION_ATTEMPTS; attempt++) {
    try {
      const result = await rateLimitOnce(key, limit, windowMs);
      if (result) return result;
    } catch (error) {
      if (!isContention(error)) throw error;
    }
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * attempt));
  }
  return { allowed: false, retryAfterSec: 1 };
}

/** One attempt. Returns null when another request won a race — caller retries. */
function rateLimitOnce(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult | null> {
  return withDbRetry(async () => {
    const now = new Date();

    // 1. Live window with room left: atomic increment.
    const bumped = await prisma.rateLimit.updateMany({
      where: { key, resetAt: { gt: now }, count: { lt: limit } },
      data: { count: { increment: 1 } },
    });
    if (bumped.count === 1) return { allowed: true, retryAfterSec: 0 };

    const existing = await prisma.rateLimit.findUnique({ where: { key } });
    const resetAt = new Date(now.getTime() + windowMs);

    // 2. Live window that is full.
    if (existing && existing.resetAt.getTime() > now.getTime()) {
      return existing.count >= limit ? denied(existing.resetAt, now) : null;
    }

    // 3. Expired window: only the request that still sees the old resetAt
    //    gets to start the new window.
    if (existing) {
      const claimed = await prisma.rateLimit.updateMany({
        where: { key, resetAt: existing.resetAt },
        data: { count: 1, resetAt },
      });
      return claimed.count === 1 ? { allowed: true, retryAfterSec: 0 } : null;
    }

    // 4. First request for this key (unique index on key rejects a twin → P2002 → retry).
    await prisma.rateLimit.create({ data: { key, count: 1, resetAt } });
    return { allowed: true, retryAfterSec: 0 };
  });
}
