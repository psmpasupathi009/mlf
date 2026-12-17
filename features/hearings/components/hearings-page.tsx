"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, MoreHorizontal, X, Gavel } from "lucide-react";
import { PageHeader } from "@/shared/components/data/page-header";
import { DataToolbar } from "@/shared/components/data/data-toolbar";
import { PaginationBar } from "@/shared/components/data/pagination-bar";
import { ImportDialog } from "@/shared/components/data/import-dialog";
import { EmptyState } from "@/shared/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { apiFetch, apiDownload, getErrorMessage } from "@/lib/api/client";
import type { PublicUser } from "@/lib/auth/session";
import type { HearingSummary } from "@/features/cases/server/serialize";
import { AddHearingDialog } from "@/features/cases/components/add-hearing-dialog";
import { AdjournHearingDialog } from "@/features/cases/components/adjourn-hearing-dialog";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { DatePicker } from "@/shared/components/forms/date-picker";
import { Label } from "@/components/ui/label";
import { CASE_TYPES } from "@/config/company/case-types";
import {
  HEARING_RANGES,
  parseHearingRange,
  type HearingRange,
} from "@/features/hearings/lib/ranges";
import {
  hearingCaseLabel,
  type HearingCaseInfo,
} from "@/features/hearings/lib/case-label";
import { cn } from "@/lib/utils/cn";

type HearingRow = HearingSummary & { case: HearingCaseInfo | null };
type ListResponse = {
  data: HearingRow[];
  meta: { page: number; pageSize: number; total: number };
};

const PAGE_SIZE = 30;
const IST = "Asia/Kolkata";

/** YYYY-MM-DD in IST, for grouping and today/past checks. */
function istKey(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: IST });
}

function dayHeading(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    timeZone: IST,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusBadge(h: HearingRow, todayKey: string) {
  if (h.isAdjourned) return <Badge variant="warning">Adjourned</Badge>;
  const key = istKey(h.hearingDate);
  if (h.outcome) return <Badge variant="muted">{h.outcome}</Badge>;
  if (key === todayKey) return <Badge variant="default">Today</Badge>;
  if (key < todayKey) return <Badge variant="muted">Past</Badge>;
  return <Badge variant="outline">Upcoming</Badge>;
}

export function HearingsPage({ user }: { user: PublicUser }) {
  const canEdit = user.permissions.includes("cases.edit");
  const canExport = user.permissions.includes("reports.view");
  const searchParams = useSearchParams();
  const router = useRouter();
  const caseUnitId = searchParams.get("caseUnitId")?.trim() ?? "";

  const [range, setRange] = useState<HearingRange>(() =>
    searchParams.get("range")
      ? parseHearingRange(searchParams.get("range"))
      : searchParams.get("from") || searchParams.get("to")
        ? "custom"
        : caseUnitId
          ? "all"
          : "upcoming"
  );
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [caseType, setCaseType] = useState("all");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<HearingRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [adjourning, setAdjourning] = useState<string | null>(null);
  const [caseLabel, setCaseLabel] = useState<string | null>(null);

  const listParams = useCallback(() => {
    const params = new URLSearchParams({ range });
    if (range === "custom") {
      if (from) params.set("from", from);
      if (to) params.set("to", to);
    }
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (caseType !== "all") params.set("caseType", caseType);
    if (caseUnitId) params.set("caseUnitId", caseUnitId);
    return params;
  }, [range, from, to, debouncedSearch, caseType, caseUnitId]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = listParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    const { ok, data } = await apiFetch<ListResponse>(
      `/api/hearings?${params.toString()}`
    );
    setLoading(false);
    if (!ok) {
      toast.error(
        getErrorMessage(
          data as Record<string, unknown>,
          "Failed to load hearings"
        )
      );
      return;
    }
    const body = data as unknown as ListResponse;
    setRows(body.data ?? []);
    setTotal(body.meta?.total ?? 0);
  }, [listParams, page]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  // Label for the "filtered to one case" chip.
  useEffect(() => {
    if (!caseUnitId) {
      setCaseLabel(null);
      return;
    }
    const fromRows = rows.find((r) => r.case?.unitId === caseUnitId)?.case;
    if (fromRows) {
      setCaseLabel(hearingCaseLabel(fromRows));
      return;
    }
    let cancelled = false;
    void (async () => {
      const { ok, data } = await apiFetch<{ case: HearingCaseInfo }>(
        `/api/cases/${encodeURIComponent(caseUnitId)}`
      );
      if (cancelled || !ok) return;
      const c = (data as unknown as { case?: HearingCaseInfo }).case;
      if (c) setCaseLabel(hearingCaseLabel(c));
    })();
    return () => {
      cancelled = true;
    };
  }, [caseUnitId, rows]);

  function clearCaseFilter() {
    setPage(1);
    router.replace("/hearings", { scroll: false });
  }

  async function exportExcel() {
    const result = await apiDownload(
      `/api/exports?type=hearings&${listParams().toString()}`,
      "hearings.xlsx"
    );
    if (!result.ok) toast.error(result.error ?? "Export failed");
  }

  const todayKey = istKey(new Date());
  const fmt = (key: string) =>
    new Date(`${key}T12:00:00+05:30`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const rangeLabel =
    range === "custom"
      ? from && to
        ? `${fmt(from)} – ${fmt(to)}`
        : from
          ? `from ${fmt(from)}`
          : to
            ? `up to ${fmt(to)}`
            : "any date"
      : (HEARING_RANGES.find((r) => r.id === range)?.label ?? "All");

  // Group rows by IST date, preserving server order.
  const groups: { key: string; heading: string; items: HearingRow[] }[] = [];
  for (const h of rows) {
    const key = istKey(h.hearingDate);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(h);
    else groups.push({ key, heading: dayHeading(h.hearingDate), items: [h] });
  }

  return (
    <section>
      <PageHeader
        title="Hearings"
        description="Every hearing date across cases. Add, adjourn, import and export from here."
        actions={
          canEdit ? (
            <Button type="button" onClick={() => setAddOpen(true)}>
              <CalendarPlus className="size-4" />
              Add hearing
            </Button>
          ) : null
        }
      />

      {caseUnitId ? (
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card py-1 pr-1 pl-3 text-sm text-navy">
            Case:{" "}
            <Link
              href={`/cases/${encodeURIComponent(caseUnitId)}`}
              className="font-medium hover:underline"
            >
              {caseLabel ?? caseUnitId}
            </Link>
            <button
              type="button"
              onClick={clearCaseFilter}
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-navy"
              aria-label="Show all cases"
            >
              <X className="size-3.5" />
            </button>
          </span>
        </div>
      ) : null}

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]">
        {HEARING_RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              setPage(1);
              setRange(r.id);
            }}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
              range === r.id
                ? "bg-brand text-brand-foreground"
                : "bg-muted text-muted-foreground hover:text-navy"
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {range === "custom" ? (
        <div className="mb-3 flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-3 sm:flex-row sm:items-end">
          <div className="grid gap-1.5 sm:w-52">
            <Label>From</Label>
            <DatePicker
              value={from}
              onChange={(v) => {
                setPage(1);
                setFrom(v);
              }}
            />
          </div>
          <div className="grid gap-1.5 sm:w-52">
            <Label>To</Label>
            <DatePicker
              value={to}
              onChange={(v) => {
                setPage(1);
                setTo(v);
              }}
            />
          </div>
          {from || to ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setPage(1);
                setFrom("");
                setTo("");
              }}
            >
              Clear dates
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground sm:pb-2">
              Pick a start and/or end date.
            </p>
          )}
        </div>
      ) : null}

      <DataToolbar
        search={
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search case no / CNR / client / court…"
            className="w-full"
          />
        }
        filters={
          <Select
            value={caseType}
            onValueChange={(v) => {
              setPage(1);
              setCaseType(v);
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Case type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {CASE_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        actions={
          canExport || canEdit ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="gap-2">
                  <MoreHorizontal className="size-4" />
                  Import / export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {canExport ? (
                  <DropdownMenuItem onSelect={() => void exportExcel()}>
                    Export Excel
                  </DropdownMenuItem>
                ) : null}
                {canEdit ? (
                  <DropdownMenuItem onSelect={() => setImportOpen(true)}>
                    Import hearings
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null
        }
      />

      {!loading && rows.length === 0 ? (
        <EmptyState icon={Gavel}
          title={
            range === "today"
              ? "No hearings today"
              : range === "tomorrow"
                ? "No hearings tomorrow"
                : `No hearings · ${rangeLabel}`
          }
          description={
            debouncedSearch || caseType !== "all"
              ? "Nothing matches the search or case type. Try clearing them."
              : canEdit
                ? "Add a hearing, or import a CSV with case type, number and year."
                : "Hearing dates added by the office will show here."
          }
          action={
            canEdit ? (
              <Button type="button" onClick={() => setAddOpen(true)}>
                Add hearing
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Case</TableHead>
                <TableHead className="hidden md:table-cell">Client</TableHead>
                <TableHead className="hidden lg:table-cell">Court</TableHead>
                <TableHead className="hidden sm:table-cell">Purpose</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">SMS</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={7}>
                        <div className="h-8 animate-pulse rounded bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))
                : groups.map((g) => (
                    <Fragment key={g.key}>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableCell
                          colSpan={7}
                          className="py-2 text-xs font-semibold tracking-wide text-navy uppercase"
                        >
                          {g.heading}
                          {g.key === todayKey ? (
                            <span className="ml-2 text-brand">· Today</span>
                          ) : null}
                          <span className="ml-2 font-normal text-muted-foreground normal-case">
                            {g.items.length} hearing
                            {g.items.length === 1 ? "" : "s"}
                          </span>
                        </TableCell>
                      </TableRow>
                      {g.items.map((h) => (
                        <TableRow
                          key={h.unitId}
                          className={cn(h.isAdjourned && "opacity-70")}
                        >
                          <TableCell className="font-medium text-navy">
                            {h.case ? (
                              <Link
                                href={`/cases/${h.case.unitId}`}
                                className="hover:underline"
                              >
                                {hearingCaseLabel(h.case)}
                              </Link>
                            ) : (
                              h.caseUnitId
                            )}
                            <p className="text-xs font-normal text-muted-foreground md:hidden">
                              {h.case?.clientName ?? ""}
                            </p>
                            <p className="text-xs font-normal text-muted-foreground sm:hidden">
                              {h.purpose ?? ""}
                            </p>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {h.case?.clientName ?? "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {h.case?.courtName ?? "—"}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <span className="block">{h.purpose ?? "—"}</span>
                            {h.notes ? (
                              <span className="line-clamp-1 text-xs text-muted-foreground">
                                {h.notes}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell>{statusBadge(h, todayKey)}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            <Badge variant={h.smsSentAt ? "success" : "muted"}>
                              {h.smsSentAt ? "Sent" : "Pending"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {canEdit && !h.isAdjourned ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setAdjourning(h.unitId)}
                              >
                                Adjourn
                              </Button>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </Fragment>
                  ))}
            </TableBody>
          </Table>

          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}

      <AddHearingDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        caseUnitId={caseUnitId || undefined}
        caseType={rows.find((r) => r.case?.unitId === caseUnitId)?.case?.caseType}
        onSaved={load}
      />

      {adjourning ? (
        <AdjournHearingDialog
          open={Boolean(adjourning)}
          onOpenChange={(v) => !v && setAdjourning(null)}
          hearingUnitId={adjourning}
          onSaved={load}
        />
      ) : null}

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Import hearings"
        endpoint="/api/hearings/import"
        sampleHref="/samples/hearings.sample.xlsx"
        columnsHint="Columns: caseNumber (in full, e.g. OS/123/2024), hearingDate (15-01-2026 or 2026-01-15), purpose, notes. If the same number exists in two courts, add a court column (e.g. Sathyamangalam), or use cnr. Client SMS goes out automatically the day before each hearing."
        onImported={load}
      />
    </section>
  );
}
