import { z } from "zod";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_KINDS,
  EXPENSE_PAYMENT_MODES,
  isCategoryForKind,
} from "@/features/expenses/lib/categories";
import { parseIstDateInput } from "@/lib/utils/ist";

export const expenseCategoryEnum = z.enum(EXPENSE_CATEGORIES);
export const expensePaymentModeEnum = z.enum(EXPENSE_PAYMENT_MODES);
export const expenseKindEnum = z.enum(EXPENSE_KINDS);

/** Empty / missing kind → office (old clients don't send it). */
const kindField = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? "office" : v),
  expenseKindEnum
);

const dateStringOrDate = z
  .union([z.string(), z.date()])
  .transform((v) => parseIstDateInput(v))
  .refine((d): d is Date => d != null, "Invalid date");

/** Empty / missing payment mode → cash (FormData often sends ""). */
const paymentModeField = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? "cash" : v),
  expensePaymentModeEnum
);

/** Fields shared by JSON update and multipart create (without file). */
export const expenseFieldsSchema = z
  .object({
    expenseDate: dateStringOrDate,
    category: expenseCategoryEnum,
    vendor: z.string().trim().max(160).optional().or(z.literal("")),
    /** Optional note. */
    description: z.string().trim().max(1000).optional().or(z.literal("")),
    /** Required when category = others: what the expense was. */
    otherCategory: z.string().trim().max(80).optional().or(z.literal("")),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    paymentMode: paymentModeField,
    kind: kindField,
    caseUnitId: z.string().trim().max(40).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "case" && !data.caseUnitId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select the case this expense is for",
        path: ["caseUnitId"],
      });
    }
    if (!isCategoryForKind(data.kind, data.category)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          data.kind === "case"
            ? "Pick a case expense category (court fee, batta, stamp paper…)"
            : "Pick an office expense category",
        path: ["category"],
      });
    }
    if (data.category === "others" && (data.otherCategory ?? "").trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "You picked Others — type what this expense is for",
        path: ["otherCategory"],
      });
    }
  });

export const createExpenseFieldsSchema = expenseFieldsSchema;

export const updateExpenseSchema = z
  .object({
    expenseDate: dateStringOrDate.optional(),
    category: expenseCategoryEnum.optional(),
    vendor: z.string().trim().max(160).optional().or(z.literal("")),
    description: z.string().trim().max(1000).optional().or(z.literal("")),
    otherCategory: z.string().trim().max(80).optional().or(z.literal("")),
    amount: z.coerce
      .number()
      .positive("Amount must be greater than 0")
      .optional(),
    paymentMode: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      expensePaymentModeEnum.optional()
    ),
    kind: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      expenseKindEnum.optional()
    ),
    caseUnitId: z.string().trim().max(40).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (
      data.category === "others" &&
      data.otherCategory !== undefined &&
      data.otherCategory.trim().length < 2
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "You picked Others — type what this expense is for",
        path: ["otherCategory"],
      });
    }
  });

export const voidExpenseSchema = z.object({
  reason: z.string().trim().min(1, "Reason is required").max(500),
});
