/**
 * One-time Work Allotment upgrade migration (safe to re-run).
 *
 *   npx tsx scripts/migrate-task-status.ts           # dry run (counts only)
 *   npx tsx scripts/migrate-task-status.ts --apply   # write changes
 *
 * 1. OfficeTask.status: open → pending, done → completed; backfill priority /
 *    startDate on old rows.
 * 2. RolePermission: tighten tasks.* per the new defaults (staff loses
 *    create/edit, advocate loses edit) and add tasks.approve_checkout rows.
 *    Existing DB rows are never overwritten at boot, so this is needed once.
 *    Admins can re-grant afterwards in Permissions.
 */
import "dotenv/config";
import { PrismaClient, type UserRole } from "@prisma/client";
import { LEGACY_TASK_STATUS_MAP } from "../features/tasks/lib/status";
import { defaultAllowed } from "../config/company/permissions-defaults";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

const TASK_ACTIONS = ["view", "create", "edit", "approve_checkout"] as const;
const ROLES: UserRole[] = ["admin", "sub_admin", "staff", "advocate", "accountant", "client"];

async function main() {
  console.log(apply ? "APPLY mode" : "DRY RUN (pass --apply to write)");

  for (const [legacy, next] of Object.entries(LEGACY_TASK_STATUS_MAP)) {
    const n = await prisma.officeTask.count({ where: { status: legacy } });
    console.log(`status ${legacy} → ${next}: ${n} row(s)`);
    if (apply && n > 0) {
      await prisma.officeTask.updateMany({
        where: { status: legacy },
        data: { status: next },
      });
    }
  }

  // Backfill fields missing on rows created before the upgrade (Mongo: unset).
  for (const [field, value] of [
    ["priority", "medium"],
  ] as const) {
    const res = (await prisma.$runCommandRaw({
      count: "OfficeTask",
      query: { [field]: { $exists: false } },
    })) as { n?: number };
    console.log(`backfill ${field}=${value}: ${res.n ?? 0} row(s)`);
    if (apply && (res.n ?? 0) > 0) {
      await prisma.$runCommandRaw({
        update: "OfficeTask",
        updates: [
          { q: { [field]: { $exists: false } }, u: { $set: { [field]: value } }, multi: true },
        ],
      });
    }
  }

  for (const role of ROLES) {
    for (const action of TASK_ACTIONS) {
      const allowed = role === "admin" ? true : defaultAllowed(role, "tasks", action);
      const existing = await prisma.rolePermission.findUnique({
        where: { role_module_action: { role, module: "tasks", action } },
        select: { allowed: true },
      });
      if (existing?.allowed === allowed) continue;
      console.log(
        `permission ${role} tasks.${action}: ${existing ? existing.allowed : "missing"} → ${allowed}`
      );
      if (apply) {
        await prisma.rolePermission.upsert({
          where: { role_module_action: { role, module: "tasks", action } },
          create: { role, module: "tasks", action, allowed },
          update: { allowed },
        });
      }
    }
  }

  console.log(apply ? "Done." : "Dry run complete — re-run with --apply.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
