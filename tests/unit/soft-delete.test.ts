import { describe, expect, it } from "vitest";
import { hideDeleted, NOT_DELETED } from "@/lib/db/prisma";

describe("soft delete filter", () => {
  it("hides deleted rows on list reads", () => {
    expect(hideDeleted("findMany", { where: { clientId: "c1" } })).toEqual({
      where: { AND: [{ clientId: "c1" }, NOT_DELETED] },
    });
    expect(hideDeleted("count", {})).toEqual({ where: { AND: [{}, NOT_DELETED] } });
  });

  it("keeps the unique key at top level for findUnique", () => {
    expect(hideDeleted("findUnique", { where: { unitId: "CSE-1" } })).toEqual({
      where: { unitId: "CSE-1", AND: [NOT_DELETED] },
    });
  });

  it("does not touch writes", () => {
    const args = { where: { id: "1" }, data: {} };
    expect(hideDeleted("update", args)).toBe(args);
    expect(hideDeleted("updateMany", args)).toBe(args);
  });

  it("respects an explicit deletedAt filter", () => {
    const args = { where: { deletedAt: { not: null } } };
    expect(hideDeleted("findMany", args)).toBe(args);
  });

  it("matches never-deleted rows whether the field is missing or null", () => {
    expect(NOT_DELETED.OR).toEqual([{ deletedAt: { isSet: false } }, { deletedAt: null }]);
  });
});
