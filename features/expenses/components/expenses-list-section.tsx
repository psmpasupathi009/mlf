"use client";

import Link from "next/link";
import { Briefcase, Building2, MoreHorizontal, Paperclip, Receipt } from "lucide-react";
import { PaginationBar } from "@/shared/components/data/pagination-bar";
import { EmptyState } from "@/shared/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { istDisplayDate } from "@/lib/utils/ist";
import { cn } from "@/lib/utils/cn";
import { rupee, type ExpenseRow } from "@/features/expenses/components/expenses-page-helpers";

export type ExpensesListSectionProps = {
  loading: boolean;
  rows: ExpenseRow[];
  page: number;
  pageSize: number;
  total: number;
  hasActiveFilters: boolean;
  canCreate: boolean;
  canEdit: boolean;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
  onCreate: () => void;
  onOpenDetail: (unitId: string) => void;
  onEdit: (row: ExpenseRow) => void;
  onVoid: (unitId: string) => void;
};

/** Second line under the category: shop and/or note (skips auto-filled notes). */
function subLine(e: ExpenseRow): string {
  if (e.voidedAt && e.voidReason) return `Void: ${e.voidReason}`;
  const note = e.description && e.description !== e.categoryLabel ? e.description : "";
  return [e.vendor, note].filter(Boolean).join(" · ");
}

function TypeBadge({ e }: { e: ExpenseRow }) {
  if (e.kind === "case") {
    const badge = (
      <Badge variant="outline" className="gap-1 font-normal">
        <Briefcase className="size-3" />
        {e.case ? e.case.label : "Case"}
      </Badge>
    );
    return e.case ? (
      <Link href={`/cases/${e.case.unitId}`} onClick={(ev) => ev.stopPropagation()} className="w-fit">
        {badge}
      </Link>
    ) : (
      badge
    );
  }
  return (
    <Badge variant="muted" className="gap-1 font-normal">
      <Building2 className="size-3" />
      Office
    </Badge>
  );
}

function RowActions({
  e,
  canEdit,
  onOpenDetail,
  onEdit,
  onVoid,
}: {
  e: ExpenseRow;
  canEdit: boolean;
  onOpenDetail: (unitId: string) => void;
  onEdit: (row: ExpenseRow) => void;
  onVoid: (unitId: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="size-8 p-0">
          <MoreHorizontal className="size-4" />
          <span className="sr-only">Actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onOpenDetail(e.unitId)}>View</DropdownMenuItem>
        {canEdit && !e.voidedAt ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit(e)}>Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={() => onVoid(e.unitId)}
            >
              Void
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ExpensesListSection({
  loading,
  rows,
  page,
  pageSize,
  total,
  hasActiveFilters,
  canCreate,
  canEdit,
  onPageChange,
  onClearFilters,
  onCreate,
  onOpenDetail,
  onEdit,
  onVoid,
}: ExpensesListSectionProps) {
  if (loading && rows.length === 0) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (!loading && rows.length === 0) {
    return (
      <EmptyState icon={Receipt}
        title={hasActiveFilters ? "No matching expenses" : "No expenses yet"}
        description={
          hasActiveFilters
            ? "Try another period or category, or clear filters."
            : "Add an office or case expense to start."
        }
        action={
          hasActiveFilters ? (
            <Button type="button" variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : canCreate ? (
            <Button type="button" onClick={onCreate}>
              Add expense
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      {/* Mobile */}
      <div className="space-y-2 md:hidden">
        {rows.map((e) => (
          <button
            key={e.unitId}
            type="button"
            onClick={() => onOpenDetail(e.unitId)}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border border-border/80 bg-card p-3.5 text-left active:bg-muted/40",
              e.voidedAt && "opacity-60"
            )}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-medium text-navy">{e.categoryLabel}</p>
              {subLine(e) ? (
                <p className="line-clamp-1 text-xs text-muted-foreground">{subLine(e)}</p>
              ) : null}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
                <TypeBadge e={e} />
                <span>{istDisplayDate(new Date(e.expenseDate))}</span>
                <span aria-hidden>·</span>
                <span>{e.paymentModeLabel}</span>
                {e.billDocumentUnitId ? <Paperclip className="size-3" aria-label="Bill attached" /> : null}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className={cn("font-semibold tabular-nums text-navy", e.voidedAt && "line-through")}>
                {rupee(e.amount)}
              </p>
              {e.voidedAt ? (
                <Badge variant="muted" className="mt-1">
                  void
                </Badge>
              ) : null}
            </div>
          </button>
        ))}
      </div>

      {/* Desktop */}
      <Card className="hidden overflow-hidden p-0 md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-32">Date</TableHead>
              <TableHead>Expense</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="hidden lg:table-cell">Paid by</TableHead>
              <TableHead className="w-12 text-center">Bill</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((e) => (
              <TableRow
                key={e.unitId}
                className={cn("cursor-pointer", e.voidedAt && "opacity-60")}
                onClick={() => onOpenDetail(e.unitId)}
              >
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {istDisplayDate(new Date(e.expenseDate))}
                </TableCell>
                <TableCell className="max-w-80">
                  <p className="truncate font-medium text-navy">
                    {e.categoryLabel}
                    {e.voidedAt ? (
                      <Badge variant="muted" className="ml-2 align-middle">
                        void
                      </Badge>
                    ) : null}
                  </p>
                  {subLine(e) ? (
                    <p className="truncate text-xs text-muted-foreground">{subLine(e)}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <TypeBadge e={e} />
                </TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">
                  {e.paymentModeLabel}
                </TableCell>
                <TableCell className="text-center">
                  {e.billDocumentUnitId ? (
                    <Paperclip className="inline size-4 text-navy" aria-label="Bill attached" />
                  ) : (
                    <span className="text-muted-foreground" aria-label="No bill">
                      —
                    </span>
                  )}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right font-semibold tabular-nums text-navy",
                    e.voidedAt && "line-through"
                  )}
                >
                  {rupee(e.amount)}
                </TableCell>
                <TableCell className="text-right" onClick={(ev) => ev.stopPropagation()}>
                  <RowActions
                    e={e}
                    canEdit={canEdit}
                    onOpenDetail={onOpenDetail}
                    onEdit={onEdit}
                    onVoid={onVoid}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <PaginationBar page={page} pageSize={pageSize} total={total} onPageChange={onPageChange} />
    </>
  );
}
