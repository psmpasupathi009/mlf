import { PrismaClient } from "@prisma/client";

/**
 * Soft delete: Case, Hearing and Document rows are never removed from the
 * database. Deleting sets `deletedAt`; every read through `prisma` below hides
 * those rows automatically. Use `prismaWithDeleted` only where deleted rows
 * must be seen (e.g. audits, restore).
 */
const READ_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

/** Matches rows that were never soft-deleted (field missing or null). */
export const NOT_DELETED: { OR: ({ deletedAt: { isSet: false } } | { deletedAt: null })[] } = {
  OR: [{ deletedAt: { isSet: false } }, { deletedAt: null }],
};

export function hideDeleted<A extends { where?: unknown }>(operation: string, args: A): A {
  if (!READ_OPS.has(operation)) return args;
  const where = (args.where ?? {}) as Record<string, unknown>;
  // Caller asked about deletedAt explicitly — respect it.
  if ("deletedAt" in where) return args;
  if (operation.startsWith("findUnique")) {
    // Unique lookups must keep the unique key at the top level.
    return { ...args, where: { ...where, AND: [...toArray(where.AND), NOT_DELETED] } };
  }
  return { ...args, where: { AND: [where, NOT_DELETED] } };
}

function toArray(v: unknown): unknown[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

function createClient() {
  const base = new PrismaClient();
  const extended = base.$extends({
    name: "soft-delete",
    query: {
      case: {
        $allOperations({ operation, args, query }) {
          return query(hideDeleted(operation, args as { where?: unknown }) as typeof args);
        },
      },
      hearing: {
        $allOperations({ operation, args, query }) {
          return query(hideDeleted(operation, args as { where?: unknown }) as typeof args);
        },
      },
      document: {
        $allOperations({ operation, args, query }) {
          return query(hideDeleted(operation, args as { where?: unknown }) as typeof args);
        },
      },
    },
  });
  return { base, extended };
}

type Clients = ReturnType<typeof createClient>;

const globalForPrisma = globalThis as unknown as { prismaClients: Clients | undefined };

const clients = globalForPrisma.prismaClients ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prismaClients = clients;

/** Default client — soft-deleted cases, hearings and documents are hidden. */
export const prisma = clients.extended;
/** Raw client that also sees soft-deleted rows. */
export const prismaWithDeleted = clients.base;
