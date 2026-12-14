export type ExpenseKind = "office" | "case";
export const EXPENSE_KINDS = ["office", "case"] as const;

export const EXPENSE_KIND_LABELS: Record<ExpenseKind, string> = {
  office: "Office",
  case: "Case",
};

/** Office running costs. */
export const OFFICE_EXPENSE_CATEGORIES = [
  "stationery",
  "utilities",
  "maintenance",
  "travel",
  "refreshments",
  "equipment",
  "professional_services",
  "misc",
  "others",
] as const;

/** Money spent on a particular case (record only). */
export const CASE_EXPENSE_CATEGORIES = [
  "court_fee",
  "batta_process",
  "stamp_paper",
  "notary",
  "typing_xerox",
  "court_travel",
  "filing_charges",
  "misc",
  "others",
] as const;

export const EXPENSE_CATEGORIES = [
  "stationery",
  "utilities",
  "maintenance",
  "travel",
  "refreshments",
  "equipment",
  "professional_services",
  "court_fee",
  "batta_process",
  "stamp_paper",
  "notary",
  "typing_xerox",
  "court_travel",
  "filing_charges",
  "misc",
  "others",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  stationery: "Stationery",
  utilities: "Utilities",
  maintenance: "Maintenance",
  travel: "Travel",
  refreshments: "Refreshments",
  equipment: "Equipment",
  professional_services: "Professional services",
  court_fee: "Court fee",
  batta_process: "Batta / process fee",
  stamp_paper: "Stamp paper",
  notary: "Notary / attestation",
  typing_xerox: "Typing / xerox",
  court_travel: "Travel to court",
  filing_charges: "Filing charges",
  misc: "Miscellaneous",
  others: "Others",
};

export const EXPENSE_CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((value) => ({
  value,
  label: EXPENSE_CATEGORY_LABELS[value],
}));

export function categoriesForKind(kind: ExpenseKind): readonly ExpenseCategory[] {
  return kind === "case" ? CASE_EXPENSE_CATEGORIES : OFFICE_EXPENSE_CATEGORIES;
}

export function categoryOptionsForKind(kind: ExpenseKind | "all") {
  const list = kind === "all" ? EXPENSE_CATEGORIES : categoriesForKind(kind);
  return list.map((value) => ({ value, label: EXPENSE_CATEGORY_LABELS[value] }));
}

export function isCategoryForKind(kind: ExpenseKind, category: string): boolean {
  return (categoriesForKind(kind) as readonly string[]).includes(category);
}

/** Old rows have no kind → office. */
export function normalizeExpenseKind(value: string | null | undefined): ExpenseKind {
  return value === "case" ? "case" : "office";
}

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return (EXPENSE_CATEGORIES as readonly string[]).includes(value);
}

export const EXPENSE_PAYMENT_MODES = [
  "cash",
  "upi",
  "card",
  "bank",
  "other",
] as const;

export type ExpensePaymentModeValue = (typeof EXPENSE_PAYMENT_MODES)[number];

export const EXPENSE_PAYMENT_MODE_LABELS: Record<
  ExpensePaymentModeValue,
  string
> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  bank: "Bank transfer",
  other: "Other",
};

export const EXPENSE_PAYMENT_MODE_OPTIONS = EXPENSE_PAYMENT_MODES.map(
  (value) => ({
    value,
    label: EXPENSE_PAYMENT_MODE_LABELS[value],
  })
);

export function isExpensePaymentMode(
  value: string
): value is ExpensePaymentModeValue {
  return (EXPENSE_PAYMENT_MODES as readonly string[]).includes(value);
}
