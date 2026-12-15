"use client";

import { Fragment } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import {
  CASE_STATUS_LABEL,
  CASE_STATUS_VARIANT,
  normalizeCaseStatus,
} from "@/config/company/case-pipeline";
import { hearingCaseLabel } from "@/features/hearings/lib/case-label";
import { TASK_STATUS_LABELS, normalizeTaskStatus } from "@/features/tasks/lib/status";
import { OFFICE_TASK_KIND_OPTIONS } from "@/lib/validations/tasks.schema";
import type { AppointmentSummary } from "@/features/appointments/server/serialize";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import { cn } from "@/lib/utils/cn";

export type DiaryItem = {
  hearingUnitId: string;
  hearingDate: string;
  purpose: string | null;
  notes: string | null;
  smsSentAt: string | null;
  caseUnitId: string;
  caseNumber: string | null;
  caseType?: string | null;
  caseYear?: number | null;
  filingNumber?: string | null;
  cnr?: string | null;
  caseStatus: string | null;
  stage: string | null;
  clientName: string | null;
  clientUnitId: string | null;
  courtName: string | null;
  primaryAdvocateMobile: string | null;
  advocateName: string | null;
};

/** Section wrapper: title bar + table card. */
export function BoardSection({
  icon: Icon,
  title,
  count,
  note,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  count: number;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm print:rounded-none print:border-0 print:shadow-none">
      <div className="flex items-center gap-2 border-b border-border/70 bg-muted/30 px-4 py-3 print:bg-transparent print:px-0">
        <Icon className="size-4 text-navy" />
        <h2 className="text-sm font-semibold text-navy">{title}</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {count}
        </span>
        {note ? (
          <span className="ml-auto text-xs text-muted-foreground">{note}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}

const headClass = "h-9 text-xs font-semibold uppercase tracking-wide";

export function DiaryHearingsTable({
  groups,
  canEdit,
  onAdjourn,
}: {
  groups: [court: string, items: DiaryItem[]][];
  canEdit: boolean;
  onAdjourn: (hearingUnitId: string) => void;
}) {
  // Row numbers run across courts: court 2 continues after court 1.
  const starts = groups.reduce<number[]>(
    (acc, _group, i) => [...acc, i === 0 ? 1 : acc[i - 1]! + groups[i - 1]![1].length],
    []
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className={cn(headClass, "w-10 pl-4")}>#</TableHead>
          <TableHead className={headClass}>Case</TableHead>
          <TableHead className={cn(headClass, "hidden md:table-cell")}>Client</TableHead>
          <TableHead className={cn(headClass, "hidden sm:table-cell")}>Purpose</TableHead>
          <TableHead className={cn(headClass, "hidden lg:table-cell")}>Advocate</TableHead>
          <TableHead className={cn(headClass, "hidden xl:table-cell print:hidden")}>
            Case status
          </TableHead>
          <TableHead className={cn(headClass, "print:hidden")}>SMS</TableHead>
          <TableHead className={cn(headClass, "w-12 pr-4 text-right print:hidden")}>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map(([court, items], groupIndex) => (
          <Fragment key={court}>
            <TableRow className="bg-muted/40 hover:bg-muted/40 print:break-inside-avoid">
              <TableCell colSpan={8} className="py-2 pl-4">
                <span className="text-xs font-semibold tracking-wide text-navy uppercase">
                  {court}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {items.length} matter{items.length === 1 ? "" : "s"}
                </span>
              </TableCell>
            </TableRow>
            {items.map((item, itemIndex) => {
              const serial = starts[groupIndex]! + itemIndex;
              const status = item.caseStatus
                ? normalizeCaseStatus(item.caseStatus)
                : null;
              const label = hearingCaseLabel({
                unitId: item.caseUnitId,
                caseNumber: item.caseNumber,
                caseType: item.caseType ?? null,
                caseYear: item.caseYear ?? null,
                filingNumber: item.filingNumber ?? null,
                cnr: item.cnr ?? null,
              });
              return (
                <TableRow key={item.hearingUnitId} className="align-top print:break-inside-avoid">
                  <TableCell className="pl-4 text-xs text-muted-foreground tabular-nums">
                    {serial}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/cases/${item.caseUnitId}`}
                      className="font-medium text-navy hover:underline"
                    >
                      {label}
                    </Link>
                    <p className="text-xs text-muted-foreground md:hidden">
                      {item.clientName ?? ""}
                    </p>
                    <p className="text-xs text-muted-foreground sm:hidden">
                      {item.purpose ?? ""}
                    </p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {item.clientName ?? "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="block">{item.purpose || "—"}</span>
                    {item.stage && item.stage !== item.purpose ? (
                      <span className="block text-xs text-muted-foreground">
                        Stage: {item.stage}
                      </span>
                    ) : null}
                    {item.notes ? (
                      <span className="line-clamp-1 text-xs text-muted-foreground print:line-clamp-none">
                        {item.notes}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {item.advocateName ?? item.primaryAdvocateMobile ?? "—"}
                  </TableCell>
                  <TableCell className="hidden xl:table-cell print:hidden">
                    {status ? (
                      <Badge variant={CASE_STATUS_VARIANT[status] ?? "outline"}>
                        {CASE_STATUS_LABEL[status]}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="print:hidden">
                    <Badge variant={item.smsSentAt ? "success" : "warning"}>
                      {item.smsSentAt ? "Sent" : "Pending"}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-4 text-right print:hidden">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 text-muted-foreground hover:text-navy"
                          aria-label={`Actions for ${label}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem asChild>
                          <Link href={`/cases/${item.caseUnitId}`}>Open case</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/hearings?caseUnitId=${encodeURIComponent(item.caseUnitId)}`}
                          >
                            All hearings of case
                          </Link>
                        </DropdownMenuItem>
                        {canEdit ? (
                          <DropdownMenuItem onSelect={() => onAdjourn(item.hearingUnitId)}>
                            Adjourn
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function appointmentTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export function DiaryAppointmentsTable({ rows }: { rows: AppointmentSummary[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className={cn(headClass, "w-24 pl-4")}>Time</TableHead>
          <TableHead className={headClass}>Appointment</TableHead>
          <TableHead className={cn(headClass, "hidden md:table-cell")}>Client</TableHead>
          <TableHead className={cn(headClass, "hidden lg:table-cell")}>Advocate</TableHead>
          <TableHead className={cn(headClass, "hidden sm:table-cell")}>Mode</TableHead>
          <TableHead className={cn(headClass, "pr-4 text-right print:hidden")}>
            <span className="sr-only">Open</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((a) => (
          <TableRow key={a.unitId} className="print:break-inside-avoid">
            <TableCell className="pl-4 font-medium text-navy tabular-nums">
              {appointmentTime(a.scheduledAt)}
              <span className="block text-xs font-normal text-muted-foreground">
                {a.durationMin} min
              </span>
            </TableCell>
            <TableCell>
              <span className="font-medium text-navy">{a.title}</span>
              <p className="text-xs text-muted-foreground md:hidden">
                {a.clientName ?? ""}
              </p>
            </TableCell>
            <TableCell className="hidden md:table-cell">{a.clientName ?? "—"}</TableCell>
            <TableCell className="hidden lg:table-cell">{a.advocateName ?? "—"}</TableCell>
            <TableCell className="hidden capitalize sm:table-cell">
              {a.mode?.replace(/_/g, " ") ?? "—"}
            </TableCell>
            <TableCell className="pr-4 text-right print:hidden">
              <Button asChild type="button" size="sm" variant="outline">
                <Link href={`/appointments?q=${encodeURIComponent(a.unitId)}`}>Open</Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function kindLabel(kind: string) {
  return OFFICE_TASK_KIND_OPTIONS.find((k) => k.value === kind)?.label ?? kind;
}

export function DiaryTasksTable({ rows }: { rows: OfficeTaskSummary[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className={cn(headClass, "pl-4")}>Task</TableHead>
          <TableHead className={cn(headClass, "hidden sm:table-cell")}>Type</TableHead>
          <TableHead className={cn(headClass, "hidden md:table-cell")}>Assigned to</TableHead>
          <TableHead className={cn(headClass, "hidden lg:table-cell")}>Case</TableHead>
          <TableHead className={headClass}>Status</TableHead>
          <TableHead className={cn(headClass, "pr-4 text-right print:hidden")}>
            <span className="sr-only">Open</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((t) => {
          const status = normalizeTaskStatus(t.status);
          return (
            <TableRow key={t.unitId} className="print:break-inside-avoid">
              <TableCell className="pl-4">
                <span className="font-medium text-navy">{t.title}</span>
                <p className="text-xs text-muted-foreground md:hidden">
                  {t.assigneeName ?? ""}
                </p>
              </TableCell>
              <TableCell className="hidden sm:table-cell">{kindLabel(t.kind)}</TableCell>
              <TableCell className="hidden md:table-cell">{t.assigneeName ?? "—"}</TableCell>
              <TableCell className="hidden lg:table-cell">
                {t.caseUnitId ? (
                  <Link href={`/cases/${t.caseUnitId}`} className="text-navy hover:underline">
                    {t.caseNumber || "Open case"}
                  </Link>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>
                <Badge variant={status === "in_progress" ? "default" : status === "on_hold" ? "warning" : "muted"}>
                  {TASK_STATUS_LABELS[status] ?? status}
                </Badge>
              </TableCell>
              <TableCell className="pr-4 text-right print:hidden">
                <Button asChild type="button" size="sm" variant="outline">
                  <Link href="/tasks">Open</Link>
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
