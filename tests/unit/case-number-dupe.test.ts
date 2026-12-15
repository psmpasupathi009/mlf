import { describe, expect, it } from "vitest";
import {
  caseNumberKey,
  caseNumberLabel,
  isSameCourtCase,
  normalizeCaseNumber,
} from "@/features/cases/lib/case-number";

describe("normalizeCaseNumber", () => {
  it("ignores spacing and case", () => {
    expect(normalizeCaseNumber(" 98 / 25 ")).toBe("98/25");
    expect(normalizeCaseNumber("os/98/25")).toBe(normalizeCaseNumber("OS/98/25"));
    expect(normalizeCaseNumber("")).toBe("");
    expect(normalizeCaseNumber(null)).toBe("");
  });
});

describe("caseNumberKey", () => {
  const op = { caseType: "OP", caseNumber: "98/25", caseYear: 2025 };

  it("same number under different case types is not a duplicate", () => {
    expect(caseNumberKey(op)).not.toBe(caseNumberKey({ ...op, caseType: "OS" }));
  });

  it("same number in a different year is not a duplicate", () => {
    expect(caseNumberKey(op)).not.toBe(caseNumberKey({ ...op, caseYear: 2026 }));
    expect(caseNumberKey(op)).not.toBe(caseNumberKey({ ...op, caseNumber: "98/26" }));
  });

  it("same type + number + year is a duplicate", () => {
    expect(caseNumberKey(op)).toBe(caseNumberKey({ ...op, caseNumber: " 98 / 25" }));
  });

  it("no number means no key", () => {
    expect(caseNumberKey({ ...op, caseNumber: "  " })).toBeNull();
  });

  it("labels for messages", () => {
    expect(caseNumberLabel(op)).toBe("OP 98/25 (2025)");
  });
});

describe("isSameCourtCase", () => {
  const base = { caseType: "CC", caseNumber: "4/2023", caseYear: 2023, courtName: "Judicial Magistrate Court, Sathyamangalam" };

  it("catches the same case written differently", () => {
    expect(isSameCourtCase(base, { ...base, caseNumber: "4 OF 2023" })).toBe(true);
    expect(isSameCourtCase(base, { ...base, caseNumber: "CC/4/2023", caseType: null })).toBe(true);
  });

  it("same number at a different court is a different case", () => {
    expect(isSameCourtCase(base, { ...base, courtName: "JM Court, Gobichettipalayam" })).toBe(false);
  });

  it("different type or year is a different case", () => {
    expect(isSameCourtCase(base, { ...base, caseType: "STC" })).toBe(false);
    expect(isSameCourtCase(base, { ...base, caseNumber: "4/2024", caseYear: 2024 })).toBe(false);
  });

  it("missing court on one side is still treated as the same case", () => {
    expect(isSameCourtCase(base, { ...base, courtName: null })).toBe(true);
  });
});
