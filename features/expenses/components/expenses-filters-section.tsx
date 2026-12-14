"use client";

import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from "@/shared/components/forms/date-picker";
import { FormError } from "@/shared/components/feedback/form-error";
import type { ExpensePeriodPreset } from "@/features/expenses/lib/period";
import { categoryOptionsForKind } from "@/features/expenses/lib/categories";
import {
  PERIOD_CHIPS,
  STATUS_CHIPS,
  type ExpenseKindFilter,
} from "@/features/expenses/components/expenses-page-helpers";

export type ExpensesFiltersSectionProps = {
  kind: ExpenseKindFilter;
  search: string;
  category: string;
  period: ExpensePeriodPreset;
  status: string;
  customFrom: string;
  customTo: string;
  customRangeReady: boolean;
  customRangeInvalid: boolean;
  onSearchChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onPeriodChange: (period: ExpensePeriodPreset) => void;
  onStatusChange: (status: string) => void;
  onCustomFromChange: (value: string) => void;
  onCustomToChange: (value: string) => void;
};

/** One compact filter bar: search · period · category · status. */
export function ExpensesFiltersSection(p: ExpensesFiltersSectionProps) {
  return (
    <Card>
      <CardContent className="grid gap-3 p-3 sm:p-4">
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <div className="relative sm:col-span-3 lg:col-span-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={p.search}
              onChange={(e) => p.onSearchChange(e.target.value)}
              placeholder="Search expense, shop, note or case…"
              className="h-10 w-full pl-9"
            />
          </div>
          <Select
            value={p.period}
            onValueChange={(v) => p.onPeriodChange(v as ExpensePeriodPreset)}
          >
            <SelectTrigger className="h-10 w-full lg:w-40" aria-label="Period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_CHIPS.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={p.category} onValueChange={p.onCategoryChange}>
            <SelectTrigger className="h-10 w-full lg:w-48" aria-label="Category">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categoryOptionsForKind(p.kind).map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={p.status} onValueChange={p.onStatusChange}>
            <SelectTrigger className="h-10 w-full lg:w-32" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_CHIPS.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.id === "all" ? "All status" : o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {p.period === "custom" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid min-w-0 gap-1.5">
              <Label className="text-xs text-muted-foreground">From</Label>
              <DatePicker value={p.customFrom} onChange={p.onCustomFromChange} />
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label className="text-xs text-muted-foreground">To</Label>
              <DatePicker value={p.customTo} onChange={p.onCustomToChange} />
            </div>
            {!p.customRangeReady ? (
              <p className="text-sm text-muted-foreground sm:col-span-2">
                Pick both dates.
              </p>
            ) : null}
            {p.customRangeInvalid ? (
              <FormError className="sm:col-span-2">
                From date must be on or before To date.
              </FormError>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
