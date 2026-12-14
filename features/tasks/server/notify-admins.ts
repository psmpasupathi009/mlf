import type { OfficeTask } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  findUsersWithPermission,
  mergeUserRefs,
  notifyUsers,
  type NotifyUserRef,
} from "@/lib/notifications/notify";

/**
 * "Relevant admins" for a task: its creator plus checkout approvers
 * (tasks.approve_checkout — admin / sub_admin by default). Not every
 * tasks.create holder, so plain staff are not spammed.
 */
export async function findTaskAdminRecipients(
  task: Pick<OfficeTask, "createdById">,
  excludeUserId?: string
): Promise<NotifyUserRef[]> {
  const [creator, approvers, admins] = await Promise.all([
    task.createdById
      ? prisma.user.findFirst({
          where: { id: task.createdById, isActive: true },
          select: { id: true, unitId: true },
        })
      : Promise.resolve(null),
    findUsersWithPermission("tasks", "approve_checkout"),
    // Admin holds the full catalog even if RolePermission rows lag behind.
    prisma.user.findMany({
      where: { isActive: true, roles: { has: "admin" } },
      select: { id: true, unitId: true },
    }),
  ]);
  return mergeUserRefs(creator ? [creator] : [], approvers, admins).filter(
    (u) => u.id !== excludeUserId
  );
}

/** Checkout approvers (for new checkout reasons). */
export async function findCheckoutApprovers(
  excludeUserId?: string
): Promise<NotifyUserRef[]> {
  const [approvers, admins] = await Promise.all([
    findUsersWithPermission("tasks", "approve_checkout"),
    prisma.user.findMany({
      where: { isActive: true, roles: { has: "admin" } },
      select: { id: true, unitId: true },
    }),
  ]);
  return mergeUserRefs(approvers, admins).filter((u) => u.id !== excludeUserId);
}

export async function notifyTaskAdmins(
  task: Pick<OfficeTask, "createdById" | "unitId" | "title">,
  opts: {
    actorId: string;
    type: string;
    title: string;
    body?: string | null;
  }
) {
  const recipients = await findTaskAdminRecipients(task, opts.actorId);
  if (recipients.length === 0) return;
  await notifyUsers(
    recipients.map((r) => ({
      userId: r.id,
      userUnitId: r.unitId,
      type: opts.type,
      title: opts.title,
      body: opts.body ?? null,
      href: `/tasks?q=${encodeURIComponent(task.unitId)}&tab=all`,
      meta: { taskUnitId: task.unitId },
    }))
  );
}
