"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarClock, CheckSquare, ChevronLeft, ChevronRight, Landmark, MessageSquareWarning, Phone, Printer, Scale, Search, Send, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { PageHeader } from "@/shared/components/data/page-header";
import { EmptyState } from "@/shared/components/feedback/empty-state";
import { FilterChipGroup } from "@/shared/components/data/filter-chip-group";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DatePicker } from "@/shared/components/forms/date-picker";
import { AdvocatePicker } from "@/features/employees/components/advocate-picker";
import { AdjournHearingDialog } from "@/features/cases/components/adjourn-hearing-dialog";
import {
  BoardSection,
  DiaryAppointmentsTable,
  DiaryHearingsTable,
  DiaryTasksTable,
  type DiaryItem,
} from "@/features/diary/components/diary-tables";
import type { AppointmentSummary } from "@/features/appointments/server/serialize";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import type { PublicUser } from "@/lib/auth/session";
import { displayMobile } from "@/lib/auth/mobile";
import { canBookForAnyAdvocate } from "@/lib/appointments/booking-rules";
import {
  istAddCalendarDays,
  istDateKey,
  istDisplayDate,
  istDisplayWeekday,
} from "@/lib/utils/ist";
import { cn } from "@/lib/utils/cn";

type DiaryResponse = {
  date: string;
  items: DiaryItem[];
  appointments?: AppointmentSummary[];
  tasks?: OfficeTaskSummary[];
  meta: { truncated: boolean; limit: number };
};

type TomorrowNotifyItem = {
  hearingUnitId: string;
  hearingDate: string;
  hearingDateLabel?: string;
  purpose: string | null;
  smsSentAt: string | null;
  caseUnitId: string;
  caseNumber: string | null;
  courtName: string | null;
  clientUnitId: string | null;
  clientName: string | null;
  clientMobile: string | null;
  smsConsent: boolean | null;
};

type TomorrowNotifyResponse = {
  date: string;
  items: TomorrowNotifyItem[];
  summary: {
    total: number;
    smsPending: number;
    smsSent: number;
    withMobile: number;
  };
};

type BoardKind = "all" | "hearings" | "appointments" | "tasks";

function courtLabel(name: string | null) {
  return name?.trim() || "Court TBD";
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone = "default",
  active,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  tone?: "default" | "warning";
  active?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          tone === "warning"
            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            : "bg-muted text-navy"
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 text-left">
        <span className="block text-xl leading-6 font-semibold text-navy tabular-nums">
          {value}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </>
  );
  const cls = cn(
    "flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm transition-colors",
    active ? "border-brand ring-1 ring-brand/30" : "border-border/80",
    onClick && "hover:border-brand/60"
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function isDateKey(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export function DiaryPage({ user }: { user: PublicUser }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const canEdit = user.permissions.includes("cases.edit");
  const canAppointments = user.permissions.includes("appointments.view");
  const canTasks = user.permissions.includes("tasks.view");
  const bookAny = canBookForAnyAdvocate(user.roles);
  const todayKey = istDateKey();

  const dateFromUrl = searchParams.get("date");
  const [date, setDateState] = useState(() =>
    isDateKey(dateFromUrl) ? dateFromUrl : todayKey
  );

  function setDate(next: string | ((prev: string) => string)) {
    setDateState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      const params = new URLSearchParams(searchParams.toString());
      if (value === todayKey) params.delete("date");
      else params.set("date", value);
      const qs = params.toString();
      router.replace(qs ? `/diary?${qs}` : "/diary", { scroll: false });
      return value;
    });
  }

  useEffect(() => {
    if (isDateKey(dateFromUrl) && dateFromUrl !== date) {
      setDateState(dateFromUrl);
    }
    // Sync when home attention / external links change ?date=
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to URL
  }, [dateFromUrl]);

  const [items, setItems] = useState<DiaryItem[]>([]);
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([]);
  const [tasks, setTasks] = useState<OfficeTaskSummary[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<BoardKind>("all");
  const [advocateFilter, setAdvocateFilter] = useState<string | null>(
    bookAny ? null : displayMobile(user.mobile)
  );
  const [advocateFilterLabel, setAdvocateFilterLabel] = useState<string | null>(
    bookAny ? null : user.name ?? displayMobile(user.mobile)
  );
  const [adjourning, setAdjourning] = useState<string | null>(null);
  const [tomorrowNotify, setTomorrowNotify] =
    useState<TomorrowNotifyResponse | null>(null);
  const [tomorrowLoading, setTomorrowLoading] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [smsSending, setSmsSending] = useState(false);

  async function reloadTomorrowNotify() {
    const res = await apiFetch<TomorrowNotifyResponse>(
      "/api/diary/tomorrow-notify"
    );
    if (res.ok) setTomorrowNotify(res.data);
  }

  const applyDiary = useCallback((data: DiaryResponse) => {
    setItems(data.items ?? []);
    setAppointments(data.appointments ?? []);
    setTasks(data.tasks ?? []);
    setTruncated(Boolean(data.meta?.truncated));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const params = new URLSearchParams({ date });
      if (advocateFilter) params.set("advocateMobile", advocateFilter);
      const res = await apiFetch<DiaryResponse>(
        `/api/diary?${params.toString()}`
      );
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        toast.error(
          getErrorMessage(
            res.data as Record<string, unknown>,
            "Failed to load day board"
          )
        );
        setItems([]);
        setAppointments([]);
        setTasks([]);
        setTruncated(false);
        return;
      }
      applyDiary(res.data);
    })();
    return () => {
      cancelled = true;
    };
  }, [date, advocateFilter, applyDiary]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setTomorrowLoading(true);
      const res = await apiFetch<TomorrowNotifyResponse>(
        "/api/diary/tomorrow-notify"
      );
      if (cancelled) return;
      setTomorrowLoading(false);
      if (!res.ok) {
        setTomorrowNotify(null);
        return;
      }
      setTomorrowNotify(res.data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const pendingClients = useMemo(() => {
    if (!tomorrowNotify) return [];
    return tomorrowNotify.items.filter((i) => !i.smsSentAt);
  }, [tomorrowNotify]);

  const reload = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ date });
    if (advocateFilter) params.set("advocateMobile", advocateFilter);
    const res = await apiFetch<DiaryResponse>(
      `/api/diary?${params.toString()}`
    );
    setLoading(false);
    if (!res.ok) {
      toast.error(
        getErrorMessage(
          res.data as Record<string, unknown>,
          "Failed to load day board"
        )
      );
      return;
    }
    applyDiary(res.data);
  }, [date, advocateFilter, applyDiary]);

  async function sendPendingSms() {
    if (!canEdit || smsSending) return;
    setSmsSending(true);
    const res = await apiFetch<{
      date: string;
      total: number;
      sent: number;
      failed: number;
      skipped: number;
    }>("/api/diary/send-hearing-sms", { method: "POST" });
    setSmsSending(false);
    if (!res.ok) {
      toast.error(
        getErrorMessage(
          res.data as Record<string, unknown>,
          "Failed to send hearing SMS"
        )
      );
      return;
    }
    const { sent, failed, skipped, total } = res.data;
    toast.success(
      `Hearing SMS: ${sent} sent, ${failed} failed, ${skipped} skipped (${total} due)`
    );
    await reloadTomorrowNotify();
    await reload();
  }

  const q = search.trim().toLowerCase();

  const filteredHearings = useMemo(() => {
    if (!q) return items;
    return items.filter((item) => {
      const hay = [
        item.caseNumber,
        item.caseUnitId,
        item.clientName,
        item.courtName,
        item.purpose,
        item.stage,
        item.advocateName,
        item.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, q]);

  const filteredAppointments = useMemo(() => {
    if (!canAppointments) return [];
    if (!q) return appointments;
    return appointments.filter((a) => {
      const hay = [
        a.title,
        a.clientName,
        a.advocateName,
        a.location,
        a.notes,
        a.caseUnitId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [appointments, canAppointments, q]);

  const filteredTasks = useMemo(() => {
    if (!canTasks) return [];
    if (!q) return tasks;
    return tasks.filter((t) => {
      const hay = [
        t.title,
        t.kind,
        t.assigneeName,
        t.caseNumber,
        t.caseUnitId,
        t.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [tasks, canTasks, q]);

  const groups = useMemo(() => {
    const map = new Map<string, DiaryItem[]>();
    for (const item of filteredHearings) {
      const key = courtLabel(item.courtName);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()].sort(([a], [b]) =>
      a.toLocaleLowerCase("en").localeCompare(b.toLocaleLowerCase("en"))
    );
  }, [filteredHearings]);

  const courtCount = useMemo(
    () => new Set(items.map((i) => courtLabel(i.courtName))).size,
    [items]
  );
  const smsPending = useMemo(
    () => items.filter((i) => !i.smsSentAt).length,
    [items]
  );

  const showHearings = kind === "all" || kind === "hearings";
  const showAppointments =
    (kind === "all" || kind === "appointments") && canAppointments;
  const showTasks = (kind === "all" || kind === "tasks") && canTasks;

  const totalVisible =
    (showHearings ? filteredHearings.length : 0) +
    (showAppointments ? filteredAppointments.length : 0) +
    (showTasks ? filteredTasks.length : 0);

  const printDisabled =
    loading ||
    (items.length === 0 && appointments.length === 0 && tasks.length === 0);

  const isToday = date === todayKey;
  const dateObj = new Date(`${date}T12:00:00+05:30`);
  const weekday = istDisplayWeekday(dateObj);
  const displayDate = istDisplayDate(dateObj);

  const kindChips: { id: BoardKind; label: string }[] = [
    { id: "all", label: "All" },
    { id: "hearings", label: `Hearings (${items.length})` },
    ...(canAppointments
      ? [
          {
            id: "appointments" as const,
            label: `Appointments (${appointments.length})`,
          },
        ]
      : []),
    ...(canTasks
      ? [{ id: "tasks" as const, label: `Tasks (${tasks.length})` }]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader
          title="Day board"
          description="Hearings, appointments, and open tasks for the selected IST day."
          actions={
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-2"
              onClick={() => window.print()}
              disabled={printDisabled}
            >
              <Printer className="size-4" />
              Print day
            </Button>
          }
        />
      </div>

      <div className="hidden print:block print:mb-4">
        <h1 className="text-xl font-semibold text-navy">Day board</h1>
        <p className="text-sm text-muted-foreground">
          {weekday}, {displayDate} · Hearings, appointments & tasks
        </p>
      </div>


      {!tomorrowLoading &&
      tomorrowNotify &&
      tomorrowNotify.summary.smsPending > 0 ? (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3 shadow-sm print:hidden sm:p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <MessageSquareWarning className="size-4 shrink-0 text-amber-800 dark:text-amber-200" />
                <h2 className="text-sm font-semibold text-navy dark:text-amber-50">
                  Pending hearing SMS
                </h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {tomorrowNotify.summary.smsPending} upcoming hearing
                {tomorrowNotify.summary.smsPending === 1 ? "" : "s"} waiting for
                client SMS · sends at office ENV time (or send now)
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap">
              {canEdit ? (
                <Button
                  type="button"
                  className="h-10 w-full gap-2 sm:w-auto"
                  disabled={smsSending}
                  onClick={() => void sendPendingSms()}
                >
                  <Send className="size-4" />
                  {smsSending ? "Sending…" : "Send pending SMS now"}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                className="h-10 w-full sm:w-auto"
                onClick={() => setPreviewOpen((v) => !v)}
              >
                {previewOpen ? "Hide SMS list" : "Preview pending SMS list"}
              </Button>
            </div>
          </div>

          {pendingClients.length > 0 ? (
            <ul className="mt-3 space-y-2 border-t border-amber-200/70 pt-3 dark:border-amber-900/40">
              {pendingClients.slice(0, previewOpen ? 40 : 5).map((item) => (
                <li
                  key={item.hearingUnitId}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-navy dark:text-amber-50">
                      {item.clientName || "Client"}
                      {item.caseNumber || item.caseUnitId
                        ? ` · ${item.caseNumber || item.caseUnitId}`
                        : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.hearingDateLabel ||
                        istDisplayDate(new Date(item.hearingDate))}
                      {" · "}
                      {item.courtName || "Court TBD"}
                      {item.purpose ? ` · ${item.purpose}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">SMS pending</Badge>
                    {item.clientMobile ? (
                      <a
                        href={`tel:+91${item.clientMobile}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-navy"
                      >
                        <Phone className="size-3.5" />
                        {item.clientMobile}
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No mobile
                      </span>
                    )}
                  </div>
                </li>
              ))}
              {!previewOpen && pendingClients.length > 5 ? (
                <li className="text-xs text-muted-foreground">
                  +{pendingClients.length - 5} more — preview full SMS list
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-2xl border border-border/80 bg-card p-3 shadow-sm print:hidden sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 shrink-0"
              aria-label="Previous day"
              onClick={() => setDate((d) => istAddCalendarDays(d, -1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <button
              type="button"
              onClick={() => setDate(todayKey)}
              className={cn(
                "shrink-0 rounded-xl px-3.5 py-2 text-left transition-colors",
                isToday
                  ? "bg-brand text-brand-foreground shadow-sm"
                  : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-navy"
              )}
            >
              <span className="block text-sm font-semibold">Today</span>
              <span
                className={cn(
                  "block text-[11px]",
                  isToday ? "text-white/70" : "text-muted-foreground"
                )}
              >
                IST
              </span>
            </button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 shrink-0"
              aria-label="Next day"
              onClick={() => setDate((d) => istAddCalendarDays(d, 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
            <div className="min-w-0 flex-1 sm:max-w-xs">
              <DatePicker value={date} onChange={setDate} />
            </div>
          </div>

          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="relative min-w-0 w-full md:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search case, client, court…"
                className="h-11 pl-9"
              />
            </div>
            {bookAny ? (
              <AdvocatePicker
                className="h-11 w-full md:w-52"
                value={advocateFilter}
                selectedLabel={advocateFilterLabel}
                onChange={(a) => {
                  if (!a) {
                    setAdvocateFilter(null);
                    setAdvocateFilterLabel(null);
                    return;
                  }
                  setAdvocateFilter(displayMobile(a.mobile));
                  setAdvocateFilterLabel(a.displayName || a.name || a.mobile);
                }}
                valueBy="mobile"
                placeholder="All advocates"
                clearable
                clearLabel="All advocates"
              />
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border/60 pt-3">
          <FilterChipGroup
            value={kind}
            onChange={setKind}
            options={kindChips}
          />
        </div>

        {q && !loading ? (
          <p className="mt-3 border-t border-border/60 pt-3 text-sm text-muted-foreground">
            Showing {totalVisible} match{totalVisible === 1 ? "" : "es"} for “{search.trim()}”
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1 print:hidden">
        <h2 className="text-lg font-semibold text-navy">
          {weekday}, {displayDate}
          {isToday ? (
            <span className="ml-2 rounded-full bg-brand px-2 py-0.5 align-middle text-xs font-medium text-brand-foreground">
              Today
            </span>
          ) : null}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3 print:hidden sm:grid-cols-3 lg:grid-cols-5">
        <StatTile
          icon={Scale}
          label="Hearings"
          value={loading ? "…" : items.length}
          active={kind === "hearings"}
          onClick={() => setKind(kind === "hearings" ? "all" : "hearings")}
        />
        <StatTile icon={Landmark} label="Courts" value={loading ? "…" : courtCount} />
        <StatTile
          icon={MessageSquareWarning}
          label="SMS pending"
          value={loading ? "…" : smsPending}
          tone={smsPending > 0 ? "warning" : "default"}
        />
        {canAppointments ? (
          <StatTile
            icon={CalendarClock}
            label="Appointments"
            value={loading ? "…" : appointments.length}
            active={kind === "appointments"}
            onClick={() => setKind(kind === "appointments" ? "all" : "appointments")}
          />
        ) : null}
        {canTasks ? (
          <StatTile
            icon={CheckSquare}
            label="Open tasks"
            value={loading ? "…" : tasks.length}
            active={kind === "tasks"}
            onClick={() => setKind(kind === "tasks" ? "all" : "tasks")}
          />
        ) : null}
      </div>

      {truncated ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 print:hidden">
          Showing the first 100 hearings for this day. Narrow by advocate, or
          open Hearings for the full register.
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3 print:hidden">
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
            <div className="h-11 border-b border-border/60 bg-muted/40" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-3 border-b border-border/40 px-4 py-3 last:border-0">
                <div className="h-4 w-6 animate-pulse rounded bg-muted" />
                <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
                <div className="hidden h-4 w-32 animate-pulse rounded bg-muted md:block" />
                <div className="h-4 w-16 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ) : totalVisible === 0 ? (
        <EmptyState icon={BookOpen}
          title={q ? "No matches" : "Nothing on this day"}
          description={
            q
              ? "Try a different search or clear filters."
              : "Pick another date, or add a hearing, appointment, or task."
          }
          action={
            !q ? (
              <Button asChild type="button" variant="outline">
                <Link href="/hearings">Open hearings</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-5">
          {showHearings && filteredHearings.length > 0 ? (
            <BoardSection
              icon={Scale}
              title="Hearings"
              count={filteredHearings.length}
              note={`${groups.length} court${groups.length === 1 ? "" : "s"}`}
            >
              <DiaryHearingsTable
                groups={groups}
                canEdit={canEdit}
                onAdjourn={setAdjourning}
              />
            </BoardSection>
          ) : null}

          {showAppointments && filteredAppointments.length > 0 ? (
            <BoardSection
              icon={CalendarClock}
              title="Appointments"
              count={filteredAppointments.length}
            >
              <DiaryAppointmentsTable rows={filteredAppointments} />
            </BoardSection>
          ) : null}

          {showTasks && filteredTasks.length > 0 ? (
            <BoardSection
              icon={CheckSquare}
              title="Tasks"
              count={filteredTasks.length}
              note="Unfinished"
            >
              <DiaryTasksTable rows={filteredTasks} />
            </BoardSection>
          ) : null}
        </div>
      )}

      {adjourning ? (
        <AdjournHearingDialog
          open={Boolean(adjourning)}
          onOpenChange={(open) => {
            if (!open) setAdjourning(null);
          }}
          hearingUnitId={adjourning}
          onSaved={() => {
            void reload();
          }}
        />
      ) : null}
    </div>
  );
}
