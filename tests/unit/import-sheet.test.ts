import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cellText, readSheetRows } from "@/lib/imports/read-sheet";
import { normalizeImportDate } from "@/lib/imports/dates";

describe("normalizeImportDate", () => {
  it("accepts ISO and Indian day-first dates", () => {
    expect(normalizeImportDate("2026-01-15")).toBe("2026-01-15");
    expect(normalizeImportDate("15-01-2026")).toBe("2026-01-15");
    expect(normalizeImportDate("5/1/26")).toBe("2026-01-05");
    expect(normalizeImportDate("15.01.2026")).toBe("2026-01-15");
  });

  it("rejects impossible or unknown dates", () => {
    expect(normalizeImportDate("31-02-2026")).toBeNull();
    expect(normalizeImportDate("Jan 15")).toBeNull();
    expect(normalizeImportDate("")).toBeNull();
  });
});

describe("cellText", () => {
  it("turns Excel cell values into plain text", () => {
    expect(cellText(new Date(Date.UTC(2026, 0, 15)))).toBe("2026-01-15");
    expect(cellText(2025)).toBe("2025");
    expect(cellText({ richText: [{ text: "OS/" }, { text: "1" }] })).toBe("OS/1");
    expect(cellText(null)).toBe("");
  });
});

describe("readSheetRows", () => {
  it("reads the hearings sample workbook like a CSV", async () => {
    const file = readFileSync(
      path.join(process.cwd(), "public/samples/hearings.sample.xlsx")
    );
    const buffer = file.buffer.slice(
      file.byteOffset,
      file.byteOffset + file.byteLength
    ) as ArrayBuffer;
    const rows = await readSheetRows(buffer);
    expect(rows).toEqual([
      { caseNumber: "OS/123/2024", hearingDate: "2026-01-15", purpose: "Arguments", notes: "" },
      { caseNumber: "CC/45/2025", hearingDate: "2026-01-20", purpose: "Evidence", notes: "Bring witness" },
    ]);
  });
});
