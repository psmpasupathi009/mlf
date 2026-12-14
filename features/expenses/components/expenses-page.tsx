"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Download, Plus, X } from "lucide-react";
import { PageHeader } from "@/shared/components/data/page-header";
import { Button } from "@/components/ui/button";
import { apiFetch, apiDownload, getErrorMessage } from "@/lib/api/client";
import type { PublicUser } from "@/lib/auth/session";
import { ExpenseFormDialog } from "@/features/expenses/components/expense-form-dialog";
import { VoidExpenseDialog } from "@/features/expenses/components/void-expense-dialog";
import { ExpenseDetailDrawer } from "@/features/expenses/components/expense-detail-drawer";
import { ExpensesFiltersSection } from "@/features/expenses/components/expenses-filters-section";
import { ExpensesSummaryCards } from "@/features/expenses/components/expenses-summary-cards";
import { ExpensesListSection } from "@/features/expenses/components/expenses-list-section";
import {
  EMPTY_SUMMARY,
  type ExpenseKindFilter,
  type ExpenseRow,
  type ListResponse,
} from "@/features/expenses/components/expenses-page-helpers";
import { isCategoryForKind } from "@/features/expenses/lib/categories";
import { cn } from "@/lib/utils/cn";

const KIND_TABS: { id: ExpenseKindFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "office", label: "Office" },
  { id: "case", label: "Case" },
];

function parseKindParam(v: string | null): ExpenseKindFilter {
  return v === "office" || v === "case" ? v : "all";
}
import {
  dayKeyToFromIso,
  dayKeyToToIso,
  thisMonthBounds,
  thisWeekBounds,
  todayBounds,
  type ExpensePeriodPreset,
} from "@/features/expenses/lib/period";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

export function ExpensesPage({ user }: { user: PublicUser }) {
  const can = (action: string) =>
    user.permissions.includes(`expenses.${action}`);
  const canExport = can("view") && user.permissions.includes("reports.view");

  const [rows, setRows] = useState<ExpenseRow[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const kind = parseKindParam(searchParams.get("kind"));
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [status, setStatus] = useState("active");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [period, setPeriod] = useState<ExpensePeriodPreset>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRow | null>(null);
  const [voiding, setVoiding] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const customRangeReady =
    period !== "custom" || (Boolean(customFrom) && Boolean(customTo));
  const customRangeInvalid =
    period === "custom" &&
    Boolean(customFrom) &&
    Boolean(customTo) &&
    customFrom > customTo;

  const dateRange = useMemo(() => {
    if (period === "today") return todayBounds();
    if (period === "week") return thisWeekBounds();
    if (period === "month") return thisMonthBounds();
    if (period === "custom") {
      if (!customFrom || !customTo || customFrom > customTo) {
        return { from: undefined, to: undefined };
      }
      return {
        from: dayKeyToFromIso(customFrom),
        to: dayKeyToToIso(customTo),
      };
    }
    return { from: undefined, to: undefined };
  }, [period, customFrom, customTo]);

  const filterParams = useCallback(() => {
    const params = new URLSearchParams();
    if (kind !== "all") params.set("kind", kind);
    if (status !== "active") params.set("status", status);
    if (category !== "all") params.set("category", category);
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (dateRange.from) params.set("from", dateRange.from);
    if (dateRange.to) params.set("to", dateRange.to);
    return params;
  }, [kind, status, category, debouncedSearch, dateRange.from, dateRange.to]);

  /** Office / Case switch — kept in the URL (?kind=) so links and refresh keep it. */
  function changeKind(next: ExpenseKindFilter) {
    setPage(1);
    if (next !== "all" && category !== "all" && !isCategoryForKind(next, category)) {
      setCategory("all");
    }
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("kind");
    else params.set("kind", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const load = useCallback(async () => {
    if (
      period === "custom" &&
      (!customFrom || !customTo || customFrom > customTo)
    ) {
      setLoading(false);
      setRows([]);
      setTotal(0);
      setSummary(EMPTY_SUMMARY);
      return;
    }
    setLoading(true);
    const params = filterParams();
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    const { ok, data } = await apiFetch<ListResponse>(
      `/api/expenses?${params.toString()}`
    );
    setLoading(false);
    if (!ok) {
      toast.error(
        getErrorMessage(
          data as Record<string, unknown>,
          "Failed to load expenses"
        )
      );
      return;
    }
    const res = data as unknown as ListResponse;
    setRows(res.data ?? []);
    setTotal(res.meta?.total ?? 0);
    setSummary({ ...EMPTY_SUMMARY, ...(res.summary ?? {}) });
  }, [page, filterParams, period, customFrom, customTo]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  function clearAllFilters() {
    setStatus("active");
    setCategory("all");
    setSearch("");
    setPeriod("month");
    setCustomFrom("");
    setCustomTo("");
    setPage(1);
  }

  const hasActiveFilters =
    status !== "active" ||
    category !== "all" ||
    Boolean(search.trim()) ||
    period !== "month";

  async function exportPack() {
    setExporting(true);
    const params = filterParams();
    params.set("type", "expenses");
    const result = await apiDownload(
      `/api/exports?${params.toString()}`,
      kind === "case" ? "case-expenses.xlsx" : kind === "office" ? "office-expenses.xlsx" : "expenses.xlsx"
    );
    setExporting(false);
    if (!result.ok) toast.error(result.error ?? "Export failed");
    else toast.success("Export downloaded");
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  return (
    <section className="space-y-4">
      <PageHeader
        title="Expenses"
        description="Office running costs and money spent on cases."
        actions={
          <>
            {canExport ? (
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={exporting}
                onClick={() => void exportPack()}
              >
                <Download className="size-4" />
                <span className="hidden sm:inline">{exporting ? "Exporting…" : "Export"}</span>
              </Button>
            ) : null}
            {can("create") ? (
              <Button type="button" className="gap-2" onClick={openCreate}>
                <Plus className="size-4" />
                {kind === "case" ? "Add case expense" : kind === "office" ? "Add office expense" : "Add expense"}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Expense type"
          className="inline-flex w-full rounded-lg border border-border/80 bg-muted/40 p-1 sm:w-auto"
        >
          {KIND_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={kind === t.id}
              onClick={() => changeKind(t.id)}
              className={cn(
                "flex-1 rounded-md px-5 py-1.5 text-sm font-medium transition-colors sm:flex-none",
                kind === t.id
                  ? "bg-card text-navy shadow-sm"
                  : "text-muted-foreground hover:text-navy"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1 self-start text-muted-foreground sm:self-auto"
            onClick={clearAllFilters}
          >
            <X className="size-4" />
            Clear filters
          </Button>
        ) : null}
      </div>

      <ExpensesSummaryCards summary={summary} kind={kind} onKindChange={changeKind} />

      <ExpensesFiltersSection
        kind={kind}
        search={search}
        category={category}
        period={period}
        status={status}
        customFrom={customFrom}
        customTo={customTo}
        customRangeReady={customRangeReady}
        customRangeInvalid={customRangeInvalid}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        onCategoryChange={(v) => {
          setPage(1);
          setCategory(v);
        }}
        onPeriodChange={(v) => {
          setPage(1);
          setPeriod(v);
        }}
        onStatusChange={(v) => {
          setPage(1);
          setStatus(v);
        }}
        onCustomFromChange={(v) => {
          setPage(1);
          setCustomFrom(v);
        }}
        onCustomToChange={(v) => {
          setPage(1);
          setCustomTo(v);
        }}
      />

      <ExpensesListSection
        loading={loading}
        rows={rows}
        page={page}
        pageSize={pageSize}
        total={total}
        hasActiveFilters={hasActiveFilters}
        canCreate={can("create")}
        canEdit={can("edit")}
        onPageChange={setPage}
        onClearFilters={clearAllFilters}
        onCreate={openCreate}
        onOpenDetail={setDetailId}
        onEdit={(e) => {
          setEditing(e);
          setFormOpen(true);
        }}
        onVoid={setVoiding}
      />

      <ExpenseFormDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditing(null);
        }}
        expense={editing}
        onSaved={load}
        defaultKind={kind === "case" ? "case" : "office"}
      />

      <ExpenseDetailDrawer
        open={Boolean(detailId)}
        onOpenChange={(v) => !v && setDetailId(null)}
        unitId={detailId}
        canEdit={can("edit")}
        onEdit={(e) => {
          setDetailId(null);
          setEditing(e as ExpenseRow);
          setFormOpen(true);
        }}
        onVoid={(id) => {
          setDetailId(null);
          setVoiding(id);
        }}
        onChanged={load}
      />

      {voiding ? (
        <VoidExpenseDialog
          open={Boolean(voiding)}
          onOpenChange={(v) => !v && setVoiding(null)}
          unitId={voiding}
          onVoided={() => {
            void load();
            if (detailId === voiding) setDetailId(null);
          }}
        />
      ) : null}
    </section>
  );
}
