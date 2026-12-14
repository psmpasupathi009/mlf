"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FilterChipGroup } from "@/shared/components/data/filter-chip-group";
import { PaginationBar } from "@/shared/components/data/pagination-bar";
import { UnitIdBadge } from "@/shared/components/data/unit-id-badge";
import { DatePicker } from "@/shared/components/forms/date-picker";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { istDateKey } from "@/lib/utils/ist";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import type { CheckoutRequestSummary } from "@/features/hrms/server/checkout-request-serialize";
import { StaffPicker, staffLabel } from "@/features/tasks/components/staff-picker";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
  shortDay,
} from "@/features/tasks/components/task-badges";

type Report = "employee" | "daily" | "overdue" | "checkout" | "assignment";

type EmployeeRow = {
  assigneeUnitId: string;
  assigneeName: string | null;
  total: number;
  overdue: number;
  pending: number;
  in_progress: number;
  on_hold: number;
  completed: number;
  cancelled: number;
};

type ListBody<T> = { data: T[]; meta: { total: number } };

const PAGE_SIZE = 25;

function monthStartKey() {
  const today = istDateKey();
  return `${today.slice(0, 8)}01`;
}

/** Admin reports — all built on the list / summary APIs with query params. */
export function TaskReports() {
  const [report, setReport] = useState<Report>("employee");
  const [from, setFrom] = useState(monthStartKey());
  const [to, setTo] = useState(istDateKey());
  const [employee, setEmployee] = useState<{ unitId: string; label: string } | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [employeeRows, setEmployeeRows] = useState<EmployeeRow[]>([]);
  const [taskRows, setTaskRows] = useState<OfficeTaskSummary[]>([]);
  const [checkoutRows, setCheckoutRows] = useState<CheckoutRequestSummary[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setPage(1));
  }, [report, from, to, employee]);

  const load = useCallback(async () => {
    if (from && to && from > to) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (employee) params.set(report === "checkout" ? "userUnitId" : "assigneeUnitId", employee.unitId);
    try {
      if (report === "employee") {
        params.set("from", from);
        params.set("to", to);
        const res = await apiFetch<{ rows: EmployeeRow[] }>(`/api/tasks/summary?${params}`);
        if (!res.ok) throw new Error(getErrorMessage(res.data as Record<string, unknown>, "Failed"));
        setEmployeeRows((res.data as unknown as { rows: EmployeeRow[] }).rows ?? []);
        return;
      }
      params.set("page", String(page));
      params.set("pageSize", String(PAGE_SIZE));
      if (report === "checkout") {
        params.set("from", from);
        params.set("to", to);
        const res = await apiFetch<ListBody<CheckoutRequestSummary>>(
          `/api/hrms/checkout-requests?${params}`
        );
        if (!res.ok) throw new Error(getErrorMessage(res.data as Record<string, unknown>, "Failed"));
        const body = res.data as unknown as ListBody<CheckoutRequestSummary>;
        setCheckoutRows(body.data ?? []);
        setTotal(body.meta?.total ?? 0);
        return;
      }
      if (report === "daily") {
        params.set("tab", "completed");
        params.set("dateField", "completed");
        params.set("from", from);
        params.set("to", to);
        params.set("sort", "completed");
      } else if (report === "overdue") {
        params.set("due", "overdue");
        params.set("sort", "due");
      } else {
        params.set("from", from);
        params.set("to", to);
        params.set("sort", "created");
      }
      const res = await apiFetch<ListBody<OfficeTaskSummary>>(`/api/tasks?${params}`);
      if (!res.ok) throw new Error(getErrorMessage(res.data as Record<string, unknown>, "Failed"));
      const body = res.data as unknown as ListBody<OfficeTaskSummary>;
      setTaskRows(body.data ?? []);
      setTotal(body.meta?.total ?? 0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [report, from, to, employee, page]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const usesRange = report !== "overdue";

  return (
    <div className="space-y-4">
      <FilterChipGroup
        aria-label="Report"
        size="sm"
        value={report}
        onChange={setReport}
        options={[
          { id: "employee", label: "Employee-wise" },
          { id: "daily", label: "Daily completion" },
          { id: "overdue", label: "Overdue" },
          { id: "checkout", label: "Checkout history" },
          { id: "assignment", label: "Assignment history" },
        ]}
      />

      <div className="grid gap-3 rounded-xl border border-border/80 bg-card p-3 sm:grid-cols-3">
        {usesRange ? (
          <>
            <div className="grid gap-1.5">
              <Label>{report === "daily" ? "Completed from" : "From"}</Label>
              <DatePicker value={from} onChange={setFrom} />
            </div>
            <div className="grid gap-1.5">
              <Label>To</Label>
              <DatePicker value={to} onChange={setTo} />
            </div>
          </>
        ) : null}
        <div className="grid gap-1.5">
          <Label>Employee</Label>
          <StaffPicker
            value={employee?.unitId ?? null}
            selectedLabel={employee?.label ?? null}
            onChange={(s) => setEmployee(s ? { unitId: s.unitId, label: staffLabel(s) } : null)}
            placeholder="All employees"
            clearable
            clearLabel="All employees"
            className="h-10"
          />
        </div>
      </div>
      {from && to && from > to && usesRange ? (
        <p className="text-sm text-destructive">“From” must be on or before “To”.</p>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
        {loading ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">Loading…</p>
        ) : report === "employee" ? (
          employeeRows.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              No work assigned in this period.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Pending</TableHead>
                  <TableHead className="text-right">In progress</TableHead>
                  <TableHead className="text-right">On hold</TableHead>
                  <TableHead className="text-right">Completed</TableHead>
                  <TableHead className="text-right">Overdue</TableHead>
                  <TableHead className="text-right">Done %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeeRows.map((r) => (
                  <TableRow key={r.assigneeUnitId}>
                    <TableCell className="font-medium text-navy">
                      {r.assigneeName || r.assigneeUnitId}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.total}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.pending}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.in_progress}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.on_hold}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.completed}</TableCell>
                    <TableCell
                      className={
                        r.overdue > 0
                          ? "text-right font-medium tabular-nums text-destructive"
                          : "text-right tabular-nums"
                      }
                    >
                      {r.overdue}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.total ? `${Math.round((r.completed / r.total) * 100)}%` : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : report === "checkout" ? (
          checkoutRows.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              No checkout requests in this period.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Why incomplete</TableHead>
                  <TableHead>Expected</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Decided by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {checkoutRows.map((r) => (
                  <TableRow key={r.unitId}>
                    <TableCell className="whitespace-nowrap">{shortDay(r.date)}</TableCell>
                    <TableCell>{r.userName || r.userUnitId}</TableCell>
                    <TableCell className="max-w-72">
                      <p className="line-clamp-2 text-sm">{r.whyIncomplete}</p>
                      {r.rejectReason ? (
                        <p className="text-xs text-destructive">Rejected: {r.rejectReason}</p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">{r.expectedCompletion}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.status === "approved"
                            ? "success"
                            : r.status === "rejected"
                              ? "destructive"
                              : "warning"
                        }
                      >
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.approvedByName || r.approvedByUnitId || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : taskRows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {report === "overdue" ? "Nothing overdue." : "No work in this period."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Work ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Assigned to</TableHead>
                <TableHead>Assigned by</TableHead>
                <TableHead>{report === "daily" ? "Completed" : "Assigned"}</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taskRows.map((t) => (
                <TableRow key={t.unitId}>
                  <TableCell>
                    <UnitIdBadge value={t.unitId} />
                  </TableCell>
                  <TableCell className="max-w-64">
                    <p className="truncate font-medium text-navy">{t.title}</p>
                    {report === "daily" && (t.finishNote || t.lastProgressNote) ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {t.finishNote || t.lastProgressNote}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-sm">{t.assigneeName || t.assigneeUnitId || "—"}</TableCell>
                  <TableCell className="text-sm">{t.createdByName || t.createdByUnitId || "—"}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {shortDay(
                      report === "daily" && t.completedAt
                        ? istDateKey(new Date(t.completedAt))
                        : istDateKey(new Date(t.createdAt))
                    )}
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">{shortDay(t.dueDateKey)}</TableCell>
                  <TableCell>
                    <TaskPriorityBadge priority={t.priority} />
                  </TableCell>
                  <TableCell>
                    <TaskStatusBadge status={t.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {report !== "employee" && !loading ? (
        <PaginationBar page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
