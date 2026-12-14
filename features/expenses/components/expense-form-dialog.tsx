"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Briefcase, Building2, FileText, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { DatePicker } from "@/shared/components/forms/date-picker";
import {
  EXPENSE_PAYMENT_MODE_OPTIONS,
  categoriesForKind,
  categoryOptionsForKind,
  isCategoryForKind,
  type ExpenseKind,
} from "@/features/expenses/lib/categories";
import { CasePicker } from "@/features/cases/components/case-picker";
import type { ExpenseSummary } from "@/features/expenses/server/serialize";
import { istDateKey } from "@/lib/utils/ist";
import { cn } from "@/lib/utils/cn";

const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
const MAX_MB = 10;

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Small pill button used for category and payment mode choices. */
function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active
          ? "border-navy bg-navy text-white"
          : "border-border/80 bg-card text-foreground hover:border-navy/40"
      )}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid min-w-0 gap-2", className)}>
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {hint ? <span className="ml-1 font-normal text-muted-foreground">{hint}</span> : null}
      </Label>
      {children}
    </div>
  );
}

export function ExpenseFormDialog({
  open,
  onOpenChange,
  expense,
  onSaved,
  defaultKind = "office",
  defaultCase = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: ExpenseSummary | null;
  onSaved: () => void;
  /** New expense starts as Office or Case (follows the page switch). */
  defaultKind?: ExpenseKind;
  /** Pre-filled case (from the case page) — kind is fixed to Case. */
  defaultCase?: { unitId: string; label: string } | null;
}) {
  const isEdit = Boolean(expense);
  const fileRef = useRef<HTMLInputElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<ExpenseKind>("office");
  const [caseRef, setCaseRef] = useState<{ unitId: string; label: string } | null>(null);
  const [expenseDate, setExpenseDate] = useState("");
  const [category, setCategory] = useState("stationery");
  const [otherCategory, setOtherCategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    void (async () => {
      await Promise.resolve();
      if (expense) {
        if (expense.voidedAt) {
          onOpenChange(false);
          return;
        }
        setKind(expense.kind);
        setCaseRef(expense.case);
        setExpenseDate(istDateKey(new Date(expense.expenseDate)));
        setCategory(expense.category);
        setOtherCategory(expense.otherCategory ?? "");
        setVendor(expense.vendor ?? "");
        // Auto-filled notes (same as the category name) are shown empty.
        setDescription(
          expense.description === expense.categoryLabel ? "" : expense.description
        );
        setAmount(String(expense.amount));
        setPaymentMode(expense.paymentMode);
      } else {
        const startKind: ExpenseKind = defaultCase ? "case" : defaultKind;
        setKind(startKind);
        setCaseRef(defaultCase);
        setExpenseDate(istDateKey());
        setCategory(categoriesForKind(startKind)[0]);
        setOtherCategory("");
        setVendor("");
        setDescription("");
        setAmount("");
        setPaymentMode("cash");
      }
      setFile(null);
      setDragging(false);
      setError("");
      if (fileRef.current) fileRef.current.value = "";
    })();
    // defaultCase/defaultKind are read only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expense, onOpenChange]);

  function changeKind(next: ExpenseKind) {
    setKind(next);
    if (!isCategoryForKind(next, category)) setCategory(categoriesForKind(next)[0]);
    if (next === "office") setCaseRef(null);
  }

  function changeCategory(next: string) {
    setCategory(next);
    setError("");
    if (next === "others") queueMicrotask(() => otherRef.current?.focus());
  }

  function pickFile(next: File | null) {
    setError("");
    if (!next) {
      setFile(null);
      return;
    }
    if (next.size > MAX_MB * 1024 * 1024) {
      setError(`File too large (max ${MAX_MB} MB)`);
      return;
    }
    const allowed = ACCEPT.split(",");
    if (next.type && !allowed.includes(next.type)) {
      setError("Only PDF, JPEG, PNG or WEBP files are allowed");
      return;
    }
    setFile(next);
  }

  async function handleSubmit() {
    setError("");
    const amt = Number(amount);
    if (!amount || !Number.isFinite(amt) || amt <= 0) {
      setError("Enter the amount");
      return;
    }
    if (!expenseDate) {
      setError("Pick the date");
      return;
    }
    if (kind === "case" && !caseRef) {
      setError("Select the case this expense is for");
      return;
    }
    if (category === "others" && otherCategory.trim().length < 2) {
      setError("You picked Others — type what this expense is for");
      otherRef.current?.focus();
      return;
    }

    setBusy(true);
    const form = new FormData();
    form.set("kind", kind);
    form.set("caseUnitId", kind === "case" ? caseRef?.unitId ?? "" : "");
    form.set("expenseDate", expenseDate);
    form.set("category", category);
    form.set("otherCategory", category === "others" ? otherCategory.trim() : "");
    form.set("amount", String(amt));
    form.set("paymentMode", paymentMode || "cash");
    form.set("vendor", vendor.trim());
    form.set("description", description.trim());
    if (file) form.set("file", file);

    const { ok, data } = await apiFetch(
      isEdit && expense ? `/api/expenses/${expense.unitId}` : "/api/expenses",
      { method: isEdit ? "PATCH" : "POST", body: form }
    );
    setBusy(false);
    if (!ok) {
      setError(
        getErrorMessage(
          data as Record<string, unknown>,
          isEdit ? "Failed to update" : "Failed to save"
        )
      );
      return;
    }
    toast.success(isEdit ? "Expense updated" : "Expense saved");
    onSaved();
    onOpenChange(false);
  }

  const hasBill = Boolean(isEdit && expense?.billDocumentUnitId);

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent size="md" overlayClassName="z-[60]">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit expense" : "Add expense"}</DialogTitle>
          <DialogDescription>
            {kind === "case"
              ? "Money spent on a case. Record only — it does not change what the client owes."
              : "Office running cost."}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="grid min-w-0 gap-5">
          {/* 1. Office or Case */}
          {!defaultCase ? (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "office", label: "Office", icon: Building2 },
                  { id: "case", label: "Case", icon: Briefcase },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => changeKind(t.id)}
                  aria-pressed={kind === t.id}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                    kind === t.id
                      ? "border-navy bg-navy/5 text-navy ring-1 ring-navy/30"
                      : "border-border/80 text-muted-foreground hover:border-navy/40 hover:text-navy"
                  )}
                >
                  <t.icon className="size-4" />
                  {t.label} expense
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-muted/40 px-3 py-2 text-sm">
              Case: <span className="font-medium text-navy">{defaultCase.label}</span>
            </p>
          )}

          {kind === "case" && !defaultCase ? (
            <CasePicker value={caseRef} onChange={setCaseRef} label="Case" />
          ) : null}

          {/* 2. Amount + date */}
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Field label="Amount" htmlFor="expense-amount">
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="expense-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="h-11 pl-7 text-base font-semibold tabular-nums"
                />
              </div>
            </Field>
            <Field label="Date">
              <DatePicker value={expenseDate} onChange={setExpenseDate} />
            </Field>
          </div>

          {/* 3. Category (+ name when Others) */}
          <Field label="Category">
            <div className="flex flex-wrap gap-2">
              {categoryOptionsForKind(kind).map((o) => (
                <Chip
                  key={o.value}
                  active={category === o.value}
                  onClick={() => changeCategory(o.value)}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </Field>
          {category === "others" ? (
            <Field label="What is this expense?" htmlFor="expense-other">
              <Input
                ref={otherRef}
                id="expense-other"
                value={otherCategory}
                onChange={(e) => setOtherCategory(e.target.value)}
                placeholder="e.g. Courier, Water can, Software subscription"
                maxLength={80}
                className="h-11"
              />
            </Field>
          ) : null}

          {/* 4. Payment */}
          <Field label="Paid by">
            <div className="flex flex-wrap gap-2">
              {EXPENSE_PAYMENT_MODE_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  active={paymentMode === o.value}
                  onClick={() => setPaymentMode(o.value)}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </Field>

          {/* 5. Optional details */}
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Field label="Paid to" hint="(optional)" htmlFor="expense-vendor">
              <Input
                id="expense-vendor"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="Shop / person"
                className="h-11"
              />
            </Field>
            <Field label="Bill / receipt" hint="(optional)">
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <div className="flex h-11 items-center gap-2 rounded-md border border-border/80 bg-muted/40 px-3">
                  <FileText className="size-4 shrink-0 text-navy" />
                  <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatBytes(file.size)}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove file"
                    className="rounded p-1 text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      setFile(null);
                      if (fileRef.current) fileRef.current.value = "";
                    }}
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    pickFile(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={cn(
                    "flex h-11 items-center justify-center gap-2 rounded-md border border-dashed px-3 text-sm transition-colors",
                    dragging
                      ? "border-navy/50 bg-navy/5 text-navy"
                      : "border-border/80 text-muted-foreground hover:border-navy/40 hover:text-navy"
                  )}
                >
                  <Paperclip className="size-4" />
                  {hasBill ? "Replace bill" : "Attach bill"}
                </button>
              )}
            </Field>
          </div>

          <Field label="Note" hint="(optional)" htmlFor="expense-description">
            <Textarea
              id="expense-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Anything to remember about this expense"
              rows={2}
            />
          </Field>

          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={busy} onClick={() => void handleSubmit()}>
            {busy ? "Saving…" : isEdit ? "Save changes" : "Save expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
