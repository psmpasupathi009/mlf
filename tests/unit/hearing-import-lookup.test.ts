import { describe, expect, it } from "vitest";
import { matchCaseRef, type ImportCaseRef } from "@/lib/imports/lookups";
import { parseCaseRef } from "@/features/cases/lib/case-number";
import { hearingCaseLabel } from "@/features/hearings/lib/case-label";

function makeCase(p: Partial<ImportCaseRef> & { unitId: string }): ImportCaseRef {
  return {
    id: p.unitId,
    clientId: "c",
    clientUnitId: "CLI-1",
    status: "active",
    caseNumber: null,
    caseType: null,
    caseYear: null,
    filingNumber: null,
    cnr: null,
    nextHearingAt: null,
    primaryAdvocateMobile: null,
    advocateMobiles: [],
    state: null,
    district: null,
    city: null,
    courtName: null,
    ...p,
  };
}

const cases = [
  makeCase({ unitId: "MLF-1", caseNumber: "OS/123/2024", caseType: "Civil" }),
  makeCase({ unitId: "MLF-2", caseNumber: "98", caseType: "OS", caseYear: 2025 }),
  makeCase({ unitId: "MLF-3", caseNumber: "98", caseType: "OP", caseYear: 2025 }),
  makeCase({ unitId: "MLF-4", caseNumber: "45/2023", caseType: "CRL.A", cnr: "TNER01-000123-2023" }),
];

describe("parseCaseRef", () => {
  it("pulls type, number and year out of one string", () => {
    expect(parseCaseRef({ caseNumber: "OS/0123/24" })).toEqual({
      types: ["OS"],
      number: "123",
      year: 2024,
    });
  });
});

describe("matchCaseRef", () => {
  it("matches type + number + year columns to an embedded number", () => {
    expect(
      matchCaseRef(cases, { caseType: "OS", caseNumber: "123", caseYear: "2024" }).case?.unitId
    ).toBe("MLF-1");
  });

  it("tells apart same number under different case types", () => {
    expect(
      matchCaseRef(cases, { caseType: "OP", caseNumber: "98", caseYear: "2025" }).case?.unitId
    ).toBe("MLF-3");
  });

  it("reports an ambiguous number", () => {
    const r = matchCaseRef(cases, { caseNumber: "98", caseYear: "2025" });
    expect(r.case).toBeUndefined();
    expect(r.error).toMatch(/matches 2 cases/);
  });

  it("reports a missing case", () => {
    expect(
      matchCaseRef(cases, { caseType: "OS", caseNumber: "999", caseYear: "2025" }).error
    ).toMatch(/No case/);
  });

  it("matches CNR first, ignoring dashes and case", () => {
    expect(matchCaseRef(cases, { cnr: "tner01000123 2023" }).case?.unitId).toBe("MLF-4");
  });

  it("matches dotted case types loosely", () => {
    expect(
      matchCaseRef(cases, { caseType: "Crl A", caseNumber: "45", caseYear: "2023" }).case?.unitId
    ).toBe("MLF-4");
  });

  it("still accepts the legacy system id", () => {
    expect(matchCaseRef(cases, { caseUnitId: "MLF-2" }).case?.unitId).toBe("MLF-2");
  });

  it("asks for a case reference when none is given", () => {
    expect(matchCaseRef(cases, {}).error).toMatch(/caseNumber/);
  });
});

describe("real-world case number spellings", () => {
  const real = [
    makeCase({ unitId: "A", caseNumber: "7 OF 2025", caseType: "AS", caseYear: 2025, courtName: "Subordinate Court, Avinashi" }),
    makeCase({ unitId: "B", caseNumber: "7of2025", caseType: "MC", caseYear: 2025, courtName: "DM CUM JM, UTHUKULI" }),
    makeCase({ unitId: "C", caseNumber: "490/2023", caseType: "OS", caseYear: 2023, courtName: "III-Additional District Court, Gobichettipalayam" }),
    makeCase({ unitId: "D", caseNumber: "490 OF 2023", caseType: "OS", caseYear: 2023, courtName: "Subordinate Court, Sathyamangalam" }),
    makeCase({ unitId: "E", caseNumber: "O.S.No: 100/2018", courtName: "District Munsif Court" }),
  ];

  it("does not treat OF as a case type", () => {
    expect(matchCaseRef(real, { caseType: "AS", caseNumber: "7/2025" }).case?.unitId).toBe("A");
  });

  it("splits numbers written without spaces", () => {
    expect(matchCaseRef(real, { caseNumber: "MC 7/2025" }).case?.unitId).toBe("B");
  });

  it("ignores No: in O.S.No:", () => {
    expect(matchCaseRef(real, { caseNumber: "OS/100/2018" }).case?.unitId).toBe("E");
  });

  it("names the courts when the same number is in two courts", () => {
    const r = matchCaseRef(real, { caseNumber: "OS/490/2023" });
    expect(r.error).toMatch(/Gobichettipalayam.*Sathyamangalam/);
    expect(r.error).toMatch(/court column/);
  });

  it("says when the same case was registered twice", () => {
    const twice = [
      makeCase({ unitId: "X1", caseNumber: "4/2023", caseType: "CC", caseYear: 2023, courtName: "JM Court, Sathy" }),
      makeCase({ unitId: "X2", caseNumber: "4 OF 2023", caseType: "CC", caseYear: 2023, courtName: "JM Court, Sathy" }),
    ];
    expect(matchCaseRef(twice, { caseNumber: "CC/4/2023" }).error).toMatch(/registered 2 times.*X1, X2/);
  });

  it("uses the court column to pick one", () => {
    expect(matchCaseRef(real, { caseNumber: "OS/490/2023", court: "sathyamangalam" }).case?.unitId).toBe("D");
  });
});

describe("hearingCaseLabel", () => {
  it("adds type and year only when missing", () => {
    expect(hearingCaseLabel({ ...cases[1]!, unitId: "x" })).toBe("OS 98/2025");
    expect(hearingCaseLabel({ ...cases[0]!, caseType: "OS" })).toBe("OS/123/2024");
  });
});

describe("hearing date range filter", () => {
  it("validates day keys", async () => {
    const { isDayKey, parseHearingRange } = await import("@/features/hearings/lib/ranges");
    expect(isDayKey("2026-01-15")).toBe(true);
    expect(isDayKey("2026-02-31")).toBe(false);
    expect(isDayKey("15-01-2026")).toBe(false);
    expect(parseHearingRange("custom")).toBe("custom");
  });
});
