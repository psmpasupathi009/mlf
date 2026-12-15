import { formatUnitId, idConfig, type IdEntity } from "@/config/company/ids";
import { prisma } from "@/lib/db/prisma";

/**
 * Atomic sequential unitId via IdCounter.$inc.
 * Never "read max unitId" under concurrency.
 */
export async function nextUnitId(entity: IdEntity): Promise<string> {
  const prefix = idConfig.prefixes[entity];
  // Counter almost always exists: increment straight away (one write, no read).
  try {
    const updated = await incrementWithRetry(entity);
    return formatUnitId(prefix, updated.seq);
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code !== "P2025") throw error;
  }

  // First record of this kind: create the counter at 1.
  try {
    await prisma.idCounter.create({ data: { entity, seq: 1 } });
    return formatUnitId(prefix, 1);
  } catch {
    // Race: another create won — increment theirs instead.
  }
  const updated = await incrementWithRetry(entity);
  return formatUnitId(prefix, updated.seq);
}

const CONFLICT_ATTEMPTS = 8;

/**
 * Many records created at the same moment (e.g. several chat messages) all
 * bump the same counter row; Mongo then aborts some with P2034 (write
 * conflict). An aborted increment never committed, so retrying is safe —
 * no number is skipped or handed out twice.
 */
async function incrementWithRetry(entity: IdEntity) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.idCounter.update({
        where: { entity },
        data: { seq: { increment: 1 } },
      });
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      if (code !== "P2034" || attempt >= CONFLICT_ATTEMPTS) throw error;
      await new Promise((r) => setTimeout(r, 10 + Math.random() * 40 * attempt));
    }
  }
}
