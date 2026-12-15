import { z } from "zod";
import { isValidCnr, normalizeCnr } from "@/config/company/case-types";
import {
  CASE_PIPELINE_STATUSES,
  type FilingChecklistState,
} from "@/config/company/case-pipeline";
import { parseIstDateInput } from "@/lib/utils/ist";

export const caseStatusEnum = z.enum(CASE_PIPELINE_STATUSES);

export const ourSideEnum = z.enum([
  "petitioner",
  "respondent",
  "complainant",
  "accused",
  "appellant",
  "other",
]);

export const OUR_SIDE_OPTIONS = [
  { value: "petitioner", label: "Petitioner / Plaintiff" },
  { value: "respondent", label: "Respondent / Defendant" },
  { value: "complainant", label: "Complainant" },
  { value: "accused", label: "Accused" },
  { value: "appellant", label: "Appellant" },
  { value: "other", label: "Other" },
] as const;

const dateStringOrDate = z
  .union([z.string(), z.date()])
  .transform((v) => parseIstDateInput(v))
  .refine((d): d is Date => d != null, "Invalid date");

const optionalCnr = z
  .union([z.string(), z.undefined()])
  .transform((v) => (v ? normalizeCnr(String(v)) : ""))
  .refine((v) => isValidCnr(v), "CNR must be 16 letters/digits (dashes optional)");

const optionalYear = z
  .union([z.coerce.number().int().min(1950).max(2100), z.literal(""), z.undefined()])
  .transform((v) => (v === "" || v === undefined ? undefined : Number(v)));

export const createCaseSchema = z.object({
  clientUnitId: z.string().trim().min(1, "Client is required"),
  caseNumber: z.string().trim().max(120).optional().or(z.literal("")),
  filingNumber: z.string().trim().max(120).optional().or(z.literal("")),
  // `.optional()` required: Zod omits missing keys; union+undefined alone is not enough
  caseYear: optionalYear.optional(),
  cnr: optionalCnr.optional(),
  state: z.string().trim().min(1, "Select state").max(80),
  district: z.string().trim().min(1, "Select district").max(80),
  city: z.string().trim().min(1, "Select city / town").max(80),
  courtName: z.string().trim().min(1, "Select court").max(160),
  advocateMobiles: z.array(z.string().trim()).optional(),
  primaryAdvocateMobile: z
    .string()
    .trim()
    .min(1, "Primary advocate mobile is required"),
  opposingParty: z.string().trim().max(160).optional().or(z.literal("")),
  ourSide: ourSideEnum.optional().or(z.literal("")),
  underActs: z.string().trim().max(500).optional().or(z.literal("")),
  policeStation: z.string().trim().max(160).optional().or(z.literal("")),
  firNumber: z.string().trim().max(120).optional().or(z.literal("")),
  stage: z.string().trim().max(160).optional().or(z.literal("")),
  caseType: z.string().trim().min(1, "Case type is required").max(80),
  status: caseStatusEnum.optional(),
  filingDate: dateStringOrDate.optional(),
  nextHearingAt: dateStringOrDate.optional(),
  agreedFee: z.coerce
    .number({ error: "Case fee is required" })
    .nonnegative("Case fee cannot be negative"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  battaDue: z.boolean().optional(),
  awaitingService: z.boolean().optional(),
  filingChecklist: z.record(z.string(), z.union([z.boolean(), z.string()])).optional(),
});

export const updateCaseSchema = createCaseSchema.partial().omit({
  clientUnitId: true,
}).extend({
  agreedFee: z.coerce.number().nonnegative("Case fee cannot be negative").optional(),
});

export const convertAppointmentCaseSchema = z.object({
  agreedFee: z.coerce
    .number({ error: "Case fee is required" })
    .nonnegative("Case fee cannot be negative"),
});

export const updateCaseStatusSchema = z.object({
  status: caseStatusEnum,
});

export const updateFilingChecklistSchema = z.object({
  filingChecklist: z.record(z.string(), z.union([z.boolean(), z.string()])),
  battaDue: z.boolean().optional(),
  awaitingService: z.boolean().optional(),
  /** When true and numbered/CNR present, promote to active if still pre-number. */
  promoteIfNumbered: z.boolean().optional(),
});

export type { FilingChecklistState };

export const addHearingSchema = z.object({
  hearingDate: dateStringOrDate,
  purpose: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const adjournHearingSchema = z.object({
  nextHearingDate: dateStringOrDate,
  outcome: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const importCasesRowSchema = z.object({
  unitId: z.string().trim().optional().or(z.literal("")),
  clientUnitId: z.string().trim().min(1, "clientUnitId is required"),
  caseNumber: z.string().trim().optional().or(z.literal("")),
  cnr: z.string().trim().optional().or(z.literal("")),
  courtName: z.string().trim().optional().or(z.literal("")),
  caseType: z.string().trim().optional().or(z.literal("")),
  status: z.string().trim().optional().or(z.literal("")),
  filingDate: z.string().trim().optional().or(z.literal("")),
  nextHearingAt: z.string().trim().optional().or(z.literal("")),
  agreedFee: z.string().trim().optional().or(z.literal("")),
  primaryAdvocateMobile: z.string().trim().optional().or(z.literal("")),
  notes: z.string().trim().optional().or(z.literal("")),
});

export const importCasesSchema = z.object({
  dryRun: z.boolean().default(true),
  rows: z.array(importCasesRowSchema).max(500, "Max 500 rows per import"),
});

const optionalCell = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

/** Each row names its case by court number (type + number + year) or CNR. */
export const importHearingsRowSchema = z.object({
  caseType: optionalCell(40),
  caseNumber: optionalCell(80),
  caseYear: optionalCell(4),
  cnr: optionalCell(40),
  court: optionalCell(200),
  caseUnitId: optionalCell(40),
  hearingDate: z.string().trim().min(1, "hearingDate is required"),
  purpose: optionalCell(200),
  notes: optionalCell(1000),
});

export const importHearingsSchema = z.object({
  dryRun: z.boolean().default(true),
  rows: z.array(importHearingsRowSchema).max(500, "Max 500 rows per import"),
});

export const CASE_OPTION_KINDS = ["case_type", "case_stage"] as const;
export type CaseOptionKind = (typeof CASE_OPTION_KINDS)[number];

/** Office-added case type / status (stage) for the case register dropdowns. */
export const createCaseOptionSchema = z
  .object({
    kind: z.enum(CASE_OPTION_KINDS),
    value: z.string().trim().min(1, "Enter a name").max(80, "Max 80 characters"),
    label: z.string().trim().max(120).optional().or(z.literal("")),
    caseType: z.string().trim().max(80).optional().or(z.literal("")),
  })
  .refine((v) => v.kind !== "case_stage" || Boolean(v.caseType), {
    message: "Select case type first",
    path: ["caseType"],
  });
