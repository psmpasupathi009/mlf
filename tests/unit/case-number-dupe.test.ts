import { describe, expect, it } from "vitest";
import {
  caseNumberKey,
  caseNumberLabel,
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
