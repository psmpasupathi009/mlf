/**
 * One-shot: rename office case ids CSE-##### → MLF-##### everywhere they are stored.
 *
 *   npx tsx scripts/migrate-case-prefix.ts           # dry run: report only
 *   npx tsx scripts/migrate-case-prefix.ts --apply   # write changes
 *
 * Updates Case.unitId, every caseUnitId link (hearings, payments, waivers,
 * expenses, documents, appointments, dak, tasks), audit log ids/meta and
 * notification links/text. Soft-deleted rows are included (raw Mongo commands).
 * The IdCounter row ("case") is untouched, so numbering continues.
 * Document fileKeys are storage paths (e.g. mlf/docs/CSE-00001/…) and are left
 * as-is so existing files keep resolving. Chat messages are not rewritten.
 * Safe to re-run: only values still starting with CSE- are changed.
 */
import { PrismaClient, type Prisma } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const swap = (s: string) => s.replace(/\bCSE-(\d+)\b/g, "MLF-$1");

/** Collection → field holding a case id (collections are named after Prisma models). */
const ID_FIELDS: [collection: string, field: string][] = [
  ["Case", "unitId"],
  ["Hearing", "caseUnitId"],
  ["CashPayment", "caseUnitId"],
  ["FeeWaiver", "caseUnitId"],
  ["OfficeExpense", "caseUnitId"],
  ["Document", "caseUnitId"],
  ["Appointment", "caseUnitId"],
  ["DakEntry", "caseUnitId"],
  ["OfficeTask", "caseUnitId"],
  ["AuditLog", "entityUnitId"],
];

async function renameField(collection: string, field: string): Promise<number> {
  const q = { [field]: { $regex: "^CSE-" } };
  if (!APPLY) {
    const res = (await prisma.$runCommandRaw({ count: collection, query: q })) as { n: number };
    return res.n;
  }
  const res = (await prisma.$runCommandRaw({
    update: collection,
    updates: [
      {
        q,
        // Server-side: "MLF-" + everything after "CSE-"
        u: [{ $set: { [field]: { $concat: ["MLF-", { $substrCP: [`$${field}`, 4, 64] }] } } }],
        multi: true,
      },
    ],
  })) as { nModified: number };
  return res.nModified;
}

async function main() {
  console.log(APPLY ? "APPLYING changes" : "DRY RUN (pass --apply to write)");

  const clash = (await prisma.$runCommandRaw({
    count: "Case",
    query: { unitId: { $regex: "^MLF-" } },
  })) as { n: number };
  const pending = (await prisma.$runCommandRaw({
    count: "Case",
    query: { unitId: { $regex: "^CSE-" } },
  })) as { n: number };
  if (clash.n > 0 && pending.n > 0) {
    // Mixed state is fine only if numbers don't overlap; check precisely.
    const cses = await prisma.case.findMany({
      where: { unitId: { startsWith: "CSE-" } },
      select: { unitId: true },
    });
    const hit = await prisma.case.findMany({
      where: { unitId: { in: cses.map((c) => swap(c.unitId)) } },
      select: { unitId: true },
    });
    if (hit.length) throw new Error(`Target ids already exist: ${hit.map((h) => h.unitId).join(", ")}`);
  }

  const totals: Record<string, number> = {};
  for (const [collection, field] of ID_FIELDS) {
    totals[`${collection}.${field}`] = await renameField(collection, field);
  }

  // Notifications: links / text mentioning case ids.
  const notes = await prisma.notification.findMany({
    where: {
      OR: [
        { href: { contains: "CSE-" } },
        { title: { contains: "CSE-" } },
        { body: { contains: "CSE-" } },
      ],
    },
    select: { id: true, href: true, title: true, body: true, meta: true },
  });
  if (APPLY) {
    // Text fields: one server-side update ("CSE-" only ever appears as a case id prefix).
    const rep = (f: string) => ({ $replaceAll: { input: `$${f}`, find: "CSE-", replacement: "MLF-" } });
    await prisma.$runCommandRaw({
      update: "Notification",
      updates: [
        {
          q: { $or: [{ href: { $regex: "CSE-" } }, { title: { $regex: "CSE-" } }, { body: { $regex: "CSE-" } }] },
          u: [{ $set: { href: rep("href"), title: rep("title"), body: rep("body") } }],
          multi: true,
        },
      ],
    });
    // meta JSON: only rows whose meta actually mentions a case id.
    const metaRows = notes.flatMap((n) => {
      if (n.meta == null) return [];
      const before = JSON.stringify(n.meta);
      const after = swap(before);
      return after === before ? [] : [{ id: n.id, meta: JSON.parse(after) as Prisma.InputJsonValue }];
    });
    await runChunked(metaRows, (n) =>
      prisma.notification.update({ where: { id: n.id }, data: { meta: n.meta } })
    );
  }
  totals["Notification (href/title/body)"] = notes.length;

  // Audit meta JSON (free-form): rewrite only rows that mention a case id.
  const changed: { id: string; meta: Prisma.InputJsonValue }[] = [];
  let cursor: string | undefined;
  for (;;) {
    const batch = await prisma.auditLog.findMany({
      where: { meta: { not: null } },
      select: { id: true, meta: true },
      orderBy: { id: "asc" },
      take: 5000,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (!batch.length) break;
    for (const a of batch) {
      const before = JSON.stringify(a.meta);
      const after = swap(before);
      if (after !== before) changed.push({ id: a.id, meta: JSON.parse(after) });
    }
    cursor = batch[batch.length - 1].id;
  }
  if (APPLY) {
    await runChunked(changed, (a) => prisma.auditLog.update({ where: { id: a.id }, data: { meta: a.meta } }));
  }
  totals["AuditLog.meta"] = changed.length;

  console.log(APPLY ? "Updated:" : "Would update:");
  console.table(totals);
}

async function runChunked<T>(items: T[], fn: (item: T) => Promise<unknown>, size = 20) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn));
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
