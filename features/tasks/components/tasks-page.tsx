"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Download, Eye, MoreHorizontal, Pencil, Plus, X, ListChecks } from "lucide-react";
import { PageHeader } from "@/shared/components/data/page-header";
import { DataToolbar } from "@/shared/components/data/data-toolbar";
import { EmptyState } from "@/shared/components/feedback/empty-state";
import { UnitIdBadge } from "@/shared/components/data/unit-id-badge";
import { FilterChipGroup } from "@/shared/components/data/filter-chip-group";
import { ImportDialog } from "@/shared/components/data/import-dialog";
import { PaginationBar } from "@/shared/components/data/pagination-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch, apiDownload, getErrorMessage } from "@/lib/api/client";
import type { PublicUser } from "@/lib/auth/session";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { TaskDetailDialog } from "@/features/tasks/components/task-detail-dialog";
import { TaskReports } from "@/features/tasks/components/task-reports";
import { MyWorkCard } from "@/features/tasks/components/my-work-card";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
  shortDay,
} from "@/features/tasks/components/task-badges";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { istDateKey } from "@/lib/utils/ist";
import {
  OFFICE_TASK_KIND_OPTIONS,
  OFFICE_TASK_PRIORITY_OPTIONS,
} from "@/lib/validations/tasks.schema";
import { isOpenTaskStatus, normalizeTaskStatus } from "@/features/tasks/lib/status";

type ListResponse = {
  data: OfficeTaskSummary[];
  meta: { page: number; pageSize: number; total: number };
};

type Tab = "all" | "pending" | "completed" | "reports";
type PendingStatus = "any" | "pending" | "in_progress" | "on_hold";

const PAGE_SIZE = 25;

function readTab(v: string | null): Tab {
  return v === "pending" || v === "completed" || v === "reports" ? v : "all";
}

export function TasksPage({ user }: { user: PublicUser }) {
  const can = (action: string) => user.permissions.includes(`tasks.${action}`);
  const canEdit = can("edit");
  const canCreate = can("create");
  const canReports = canEdit || can("approve_checkout");
  const canExport = user.permissions.includes("reports.view");
  const searchParams = useSearchParams();

  const urlStatus = searchParams.get("status");
  const [tab, setTab] = useState<Tab>(() => {
    const t = readTab(searchParams.get("tab"));
    if (t === "reports" && !canReports) return "all";
    if (searchParams.get("tab")) return t;
    // Legacy deep links: status=open / done
    if (urlStatus === "open") return "pending";
    if (urlStatus === "done" || urlStatus === "completed") return "completed";
    return searchParams.get("due") ? "pending" : "all";
  });
  const [pendingStatus, setPendingStatus] = useState<PendingStatus>(
    urlStatus === "pending" || urlStatus === "in_progress" || urlStatus === "on_hold"
      ? urlStatus
      : "any"
  );
  const router = useRouter();
  const pathname = usePathname();
  /**
   * The page always lists all assigned work. Only the check-out "Update work"
   * link (/tasks?mine=1&tab=pending) narrows it to your own work.
   */
  const [onlyMine, setOnlyMine] = useState(searchParams.get("mine") === "1");
  /** Bumped after each list load so "Your work" stays in step. */
  const [myWorkKey, setMyWorkKey] = useState(0);

  function showAllWork() {
    setOnlyMine(false);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("mine");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }
  const [priority, setPriority] = useState<string>("any");
  const [kind, setKind] = useState<string>("any");
  const [due, setDue] = useState<"overdue" | "today" | null>(() => {
    const d = searchParams.get("due");
    return d === "overdue" || d === "today" ? d : null;
  });
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<OfficeTaskSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<OfficeTaskSummary | null>(null);
  const [viewing, setViewing] = useState<OfficeTaskSummary | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const buildParams = useCallback(() => {
    const params = new URLSearchParams();
    if (tab === "pending" || tab === "completed") params.set("tab", tab);
    if (tab === "pending" && pendingStatus !== "any") params.set("status", pendingStatus);
    if (onlyMine) params.set("mine", "1");
    if (priority !== "any") params.set("priority", priority);
    if (kind !== "any") params.set("kind", kind);
    if (due) params.set("due", due);
    if (debouncedSearch) params.set("q", debouncedSearch);
    params.set("sort", tab === "completed" ? "completed" : tab === "pending" ? "due" : "created");
    return params;
  }, [tab, pendingStatus, onlyMine, priority, kind, due, debouncedSearch]);

  // Reset to page 1 whenever filters change.
  useEffect(() => {
    queueMicrotask(() => setPage(1));
  }, [tab, pendingStatus, onlyMine, priority, kind, due, debouncedSearch]);

  const load = useCallback(async () => {
    if (tab === "reports") return;
    setLoading(true);
    const params = buildParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    const { ok, data } = await apiFetch<ListResponse>(`/api/tasks?${params.toString()}`);
    setLoading(false);
    if (!ok) {
      toast.error(getErrorMessage(data as Record<string, unknown>, "Failed to load work"));
      return;
    }
    const body = data as unknown as ListResponse;
    setRows(body.data ?? []);
    setTotal(body.meta?.total ?? 0);
    setMyWorkKey((k) => k + 1);
  }, [buildParams, page, tab]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function cancelTask(task: OfficeTaskSummary) {
    if (!window.confirm(`Cancel “${task.title}”? The employee will be notified.`)) return;
    setBusyId(task.unitId);
    const res = await apiFetch(`/api/tasks/${task.unitId}`, {
      method: "PATCH",
      json: { status: "cancelled", remarks: "Cancelled by admin" },
    });
    setBusyId(null);
    if (!res.ok) {
      toast.error(getErrorMessage(res.data as Record<string, unknown>, "Failed to cancel"));
      return;
    }
    toast.success("Work cancelled");
    void load();
  }

  const todayKey = istDateKey();
  const isOverdue = (t: OfficeTaskSummary) =>
    isOpenTaskStatus(t.status) &&
    Boolean(
      (t.dueDateKey && t.dueDateKey < todayKey) ||
        (!t.dueDateKey && t.workDateKey && t.workDateKey < todayKey)
    );
  const isMine = (t: OfficeTaskSummary) => t.assigneeUnitId === user.unitId;
  const canUpdateTask = (t: OfficeTaskSummary) => canEdit || isMine(t);

  function rowActions(task: OfficeTaskSummary) {
    const status = normalizeTaskStatus(task.status);
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          type="button"
          size="sm"
          variant={isMine(task) && isOpenTaskStatus(status) ? "default" : "outline"}
          onClick={() => setViewing(task)}
        >
          <Eye className="size-4" />
          {isMine(task) && isOpenTaskStatus(status) ? "Update" : "View"}
        </Button>
        {canEdit ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                disabled={busyId === task.unitId}
                aria-label="More actions"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setEditing(task);
                  setFormOpen(true);
                }}
              >
                <Pencil className="size-4" />
                Edit / reassign
              </DropdownMenuItem>
              {status !== "cancelled" && status !== "completed" ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive"
                    onClick={() => void cancelTask(task)}
                  >
                    <X className="size-4" />
                    Cancel work
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "all", label: "All work" },
    { id: "pending", label: "Pending" },
    { id: "completed", label: "Completed" },
    ...(canReports ? [{ id: "reports" as const, label: "Reports" }] : []),
  ];

  return (
    <section className="space-y-5">
      <PageHeader
        title="Work allotment"
        description="Assign work, track progress and completion. Unfinished work needs admin approval before check-out."
        actions={
          <>
            {canExport && tab !== "reports" ? (
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const params = buildParams();
                  params.set("type", "tasks");
                  const result = await apiDownload(
                    `/api/exports?${params.toString()}`,
                    "work-allotment.xlsx"
                  );
                  if (!result.ok) toast.error(result.error ?? "Export failed");
                }}
              >
                <Download className="size-4" />
                Export Excel
              </Button>
            ) : null}
            {canCreate ? (
              <Button type="button" variant="outline" onClick={() => setImportOpen(true)}>
                Import CSV
              </Button>
            ) : null}
            {canCreate ? (
              <Button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" />
                Assign work
              </Button>
            ) : null}
          </>
        }
      />

      <FilterChipGroup aria-label="Work view" value={tab} onChange={setTab} options={tabs} />

      {tab === "reports" ? (
        <TaskReports />
      ) : (
        <>
          {!onlyMine ? (
            <MyWorkCard
              refreshKey={myWorkKey}
              onOpen={setViewing}
              onShowAll={() => {
                setOnlyMine(true);
                setTab("pending");
              }}
            />
          ) : null}
          {onlyMine ? (
            <p className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Showing only your work
              <span aria-hidden>·</span>
              <button
                type="button"
                onClick={showAllWork}
                className="font-medium text-navy underline-offset-2 hover:underline"
              >
                Show all work
              </button>
            </p>
          ) : null}
          <DataToolbar
            search={
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, case, employee name or ID…"
                className="w-full"
              />
            }
            filters={
              <div className="flex flex-wrap items-center gap-2">
                {tab === "pending" ? (
                  <Select
                    value={pendingStatus}
                    onValueChange={(v) => setPendingStatus(v as PendingStatus)}
                  >
                    <SelectTrigger className="h-9 w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any open status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In progress</SelectItem>
                      <SelectItem value="on_hold">On hold</SelectItem>
                    </SelectContent>
                  </Select>
                ) : null}
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="h-9 w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any priority</SelectItem>
                    {OFFICE_TASK_PRIORITY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={kind} onValueChange={setKind}>
                  <SelectTrigger className="h-9 w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any type</SelectItem>
                    {OFFICE_TASK_KIND_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            }
          />

          {due ? (
            <p className="text-sm text-muted-foreground">
              Showing unfinished work {due === "overdue" ? "past due" : "due today"}.
              <button
                type="button"
                className="ml-2 text-navy underline underline-offset-2"
                onClick={() => setDue(null)}
              >
                Clear
              </button>
            </p>
          ) : null}

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-xl border border-border/60 bg-muted/40"
                />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState icon={ListChecks}
              title={
                tab === "completed"
                  ? "No completed work"
                  : tab === "pending"
                    ? "No pending work"
                    : "No work yet"
              }
              description={
                canCreate ? "Assign work to an employee to get started." : "Nothing here right now."
              }
              action={
                canCreate ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  >
                    Assign work
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Work ID</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Assigned by</TableHead>
                      <TableHead>Assigned to</TableHead>
                      <TableHead>Assigned</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((t) => (
                      <TableRow key={t.unitId}>
                        <TableCell>
                          <UnitIdBadge value={t.unitId} />
                        </TableCell>
                        <TableCell className="max-w-64">
                          <p className="truncate font-medium text-navy">{t.title}</p>
                          {t.lastProgressNote ? (
                            <p className="truncate text-xs text-muted-foreground">
                              {t.lastProgressNote}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-sm">
                          {t.createdByName || t.createdByUnitId || "—"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {t.assigneeName || t.assigneeUnitId || "—"}
                        </TableCell>
                        <TableCell className="text-sm whitespace-nowrap">
                          {shortDay(istDateKey(new Date(t.createdAt)))}
                        </TableCell>
                        <TableCell
                          className={
                            isOverdue(t)
                              ? "text-sm font-medium whitespace-nowrap text-destructive"
                              : "text-sm whitespace-nowrap"
                          }
                        >
                          {shortDay(t.dueDateKey)}
                        </TableCell>
                        <TableCell>
                          <TaskPriorityBadge priority={t.priority} />
                        </TableCell>
                        <TableCell>
                          <TaskStatusBadge status={t.status} />
                        </TableCell>
                        <TableCell>{rowActions(t)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <ul className="space-y-3 md:hidden">
                {rows.map((t) => (
                  <li
                    key={t.unitId}
                    className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-navy">{t.title}</h3>
                      <TaskStatusBadge status={t.status} />
                      <TaskPriorityBadge priority={t.priority} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <UnitIdBadge value={t.unitId} />
                      <span>To: {t.assigneeName || t.assigneeUnitId || "—"}</span>
                      <span>By: {t.createdByName || t.createdByUnitId || "—"}</span>
                      <span className={isOverdue(t) ? "font-medium text-destructive" : ""}>
                        Due: {shortDay(t.dueDateKey)}
                      </span>
                    </div>
                    {t.lastProgressNote ? (
                      <p className="mt-2 text-sm text-muted-foreground">{t.lastProgressNote}</p>
                    ) : null}
                    <div className="mt-3 border-t border-border/60 pt-3">{rowActions(t)}</div>
                  </li>
                ))}
              </ul>

              <PaginationBar
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editing}
        onSaved={() => void load()}
      />

      <TaskDetailDialog
        open={Boolean(viewing)}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        task={viewing}
        canUpdate={viewing ? canUpdateTask(viewing) : false}
        canCancel={canEdit}
        onSaved={() => void load()}
      />

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Import work allotment"
        endpoint="/api/tasks/import"
        sampleHref="/samples/tasks.sample.csv"
        columnsHint={`Required: title, workDate (YYYY-MM-DD). Optional: assigneeUnitId, caseUnitId, kind, priority (low/medium/high), dueDate, description. Today is ${todayKey}.`}
        onImported={() => void load()}
      />
    </section>
  );
}
