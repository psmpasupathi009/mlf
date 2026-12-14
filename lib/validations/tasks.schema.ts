import { z } from "zod";
import { istDayBounds } from "@/lib/utils/ist";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  LEGACY_TASK_STATUS_MAP,
} from "@/features/tasks/lib/status";

export const officeTaskKindEnum = z.enum([
  "allotment",
  "finishing",
  "ca_section",
  "bundle_check",
  "numbering",
  "general",
]);

export const officeTaskStatusEnum = z.enum(TASK_STATUSES);
export const officeTaskPriorityEnum = z.enum(TASK_PRIORITIES);

/** Accept legacy `open` / `done` from older clients and map them forward. */
const statusField = z
  .string()
  .trim()
  .transform((v) => LEGACY_TASK_STATUS_MAP[v] ?? v)
  .pipe(officeTaskStatusEnum);

/** Accept ISO / Date, or YYYY-MM-DD as IST calendar day. */
const optionalDayField = z
  .union([z.string(), z.date(), z.null(), z.literal("")])
  .optional()
  .transform((v) => {
    if (v === undefined) return undefined;
    if (v === null || v === "") return null;
    if (v instanceof Date) return v;
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return istDayBounds(s).start;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  })
  .refine(
    (d) => d === undefined || d === null || !Number.isNaN(d.getTime()),
    "Invalid date"
  );

const optionalLongText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

export const createOfficeTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    description: optionalLongText(2000),
    instructions: optionalLongText(2000),
    priority: officeTaskPriorityEnum.optional().default("medium"),
    kind: officeTaskKindEnum.optional().default("general"),
    status: statusField.optional().default("pending"),
    startDate: optionalDayField,
    dueDate: optionalDayField,
    workDate: optionalDayField,
    assigneeUnitId: z.string().trim().optional().or(z.literal("")),
    /** Create one task for every active office employee. */
    assignToAllStaff: z.boolean().optional().default(false),
    caseUnitId: z.string().trim().optional().or(z.literal("")),
    notes: optionalLongText(1000),
    finishNote: optionalLongText(1000),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Due date cannot be before start date",
      });
    }
    if (data.status === "completed" && !(data.finishNote ?? "").trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["finishNote"],
        message: "Completion note is required when creating completed work",
      });
    }
  });

/** Admin / editor update (tasks.edit). */
export const updateOfficeTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: optionalLongText(2000),
    instructions: optionalLongText(2000),
    priority: officeTaskPriorityEnum.optional(),
    kind: officeTaskKindEnum.optional(),
    status: statusField.optional(),
    startDate: optionalDayField,
    dueDate: optionalDayField,
    workDate: optionalDayField,
    assigneeUnitId: z.string().trim().optional().or(z.literal("")),
    caseUnitId: z.string().trim().optional().or(z.literal("")),
    notes: optionalLongText(1000),
    finishNote: optionalLongText(1000),
    /** Progress history row text (optional on any update). */
    progressNote: optionalLongText(1000),
    remarks: optionalLongText(1000),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Due date cannot be before start date",
      });
    }
    // A whitespace-only note would wipe the note while completing — reject it.
    // Omitting the note is fine (server falls back to progressNote / stored note).
    if (
      data.status === "completed" &&
      data.finishNote !== undefined &&
      !data.finishNote.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["finishNote"],
        message: "Completion note is required when marking completed",
      });
    }
  });

/** Keys an assignee may send on their own task without tasks.edit. */
export const ASSIGNEE_UPDATE_KEYS = [
  "status",
  "progressNote",
  "remarks",
  "finishNote",
] as const;

export const OFFICE_TASK_KIND_OPTIONS = [
  { value: "allotment", label: "Allotment" },
  { value: "finishing", label: "Finishing" },
  { value: "ca_section", label: "CA section" },
  { value: "bundle_check", label: "Bundle check" },
  { value: "numbering", label: "Numbering" },
  { value: "general", label: "General" },
] as const;

export const OFFICE_TASK_STATUS_OPTIONS = TASK_STATUSES.map((value) => ({
  value,
  label: TASK_STATUS_LABELS[value],
}));

export const OFFICE_TASK_PRIORITY_OPTIONS = TASK_PRIORITIES.map((value) => ({
  value,
  label: TASK_PRIORITY_LABELS[value],
}));

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

/** CSV import rows — create pending tasks only (morning allotment). */
export const importTasksRowSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  workDate: z
    .string()
    .trim()
    .min(1, "workDate is required (YYYY-MM-DD)"),
  assigneeUnitId: optionalText(40),
  caseUnitId: optionalText(40),
  kind: optionalText(40),
  priority: optionalText(10),
  dueDate: optionalText(20),
  description: optionalText(2000),
});

export const importTasksSchema = z.object({
  dryRun: z.boolean().default(true),
  rows: z.array(importTasksRowSchema).max(500, "Max 500 rows per import"),
});

