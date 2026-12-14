import type { Prisma } from "@prisma/client";

/**
 * MongoDB: an optional DateTime that was never written is "unset", and
 * Prisma's `{ field: null }` does not match it. Match both.
 */
export function taskDateEmpty(
  field: "dueDate" | "workDate" | "startDate"
): Prisma.OfficeTaskWhereInput {
  return { OR: [{ [field]: null }, { [field]: { isSet: false } }] };
}

/** Unfinished work past due: due before `todayStart`, or undated work from an earlier day. */
export function taskOverdueWhere(todayStart: Date): Prisma.OfficeTaskWhereInput {
  return {
    OR: [
      { dueDate: { lt: todayStart } },
      { AND: [taskDateEmpty("dueDate"), { workDate: { lt: todayStart } }] },
    ],
  };
}
