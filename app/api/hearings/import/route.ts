import { createImportHandler } from "@/lib/imports/run-import";
import { prisma } from "@/lib/db/prisma";
import { nextUnitId } from "@/lib/ids";
import { importHearingsSchema } from "@/lib/validations/cases.schema";
import {
  istAddCalendarDays,
  istDateKey,
  istDayBounds,
  istDisplayDate,
  parseIstDateInput,
} from "@/lib/utils/ist";
import { createCaseRefResolver } from "@/lib/imports/lookups";
import { normalizeImportDate } from "@/lib/imports/dates";
import { caseNumberLabel } from "@/features/cases/lib/case-number";
import { IMPORT_HEARING_COLUMNS } from "@/lib/imports/columns";
import {
  findCaseNotifyRecipients,
  notifyUsers,
  scheduleNotify,
} from "@/lib/notifications/notify";

const CLOSED = new Set([
  "disposed",
  "withdrawn",
  "transferred",
  "archived",
]);

function smsHint(input: {
  hearingKey: string;
  todayKey: string;
  smsConsent: boolean | null | undefined;
  hasMobile: boolean;
  caseStatus: string;
}): string {
  if (CLOSED.has(input.caseStatus)) {
    return "no client SMS (case closed)";
  }
  if (input.smsConsent === false) {
    return "no client SMS (opted out)";
  }
  if (!input.hasMobile) {
    return "no client SMS (missing mobile)";
  }
  if (input.hearingKey < input.todayKey) {
    return "past date — not on pending SMS list";
  }
  return "queued for pending SMS list (ENV office time)";
}

export const POST = createImportHandler({
  perm: ["cases", "edit"],
  schema: importHearingsSchema,
  columns: IMPORT_HEARING_COLUMNS,
  audit: { action: "hearings.import", entity: "Hearing" },
  async processRows(rows, { user, dryRun }) {
    const results = [];
    const todayKey = istDateKey();
    const tomorrowKey = istAddCalendarDays(todayKey, 1);
    const { start: todayStart } = istDayBounds(todayKey);
    const touchedCaseIds = new Set<string>();
    const resolveCase = createCaseRefResolver();
    const nearNotify: Array<{
      hearingUnitId: string;
      caseUnitId: string;
      hearingDate: Date;
      advocateMobiles: string[];
      primaryAdvocateMobile: string | null;
      caseLabel: string;
    }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const rowNum = i + 2;

      try {
        const found = await resolveCase(row);
        if (!found.case) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: found.error,
          });
          continue;
        }
        const caseItem = found.case;
        const caseLabel =
          caseNumberLabel(caseItem) ||
          caseItem.filingNumber ||
          caseItem.cnr ||
          caseItem.unitId;

        const dayKey = normalizeImportDate(row.hearingDate);
        const hearingDate = dayKey ? parseIstDateInput(dayKey) : null;
        if (!hearingDate) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "error" as const,
            message: `Invalid hearingDate "${row.hearingDate}" (use 2026-01-15 or 15-01-2026)`,
          });
          continue;
        }

        const hearingKey = istDateKey(hearingDate);
        const client = await prisma.client.findUnique({
          where: { id: caseItem.clientId },
          select: { mobile: true, smsConsent: true, name: true },
        });
        const hint = smsHint({
          hearingKey,
          todayKey,
          smsConsent: client?.smsConsent,
          hasMobile: Boolean(client?.mobile?.trim()),
          caseStatus: caseItem.status,
        });

        if (caseItem.primaryAdvocateMobile) {
          const {
            assertAdvocateCourtDayAvailable,
            clashMessage,
          } = await import("@/lib/hearings/advocate-day");
          const clash = await assertAdvocateCourtDayAvailable({
            advocateMobile: caseItem.primaryAdvocateMobile,
            hearingDate,
            court: caseItem,
          });
          if (!clash.ok) {
            results.push({
              row: rowNum,
              unitId: null,
              status: "error" as const,
              message: clashMessage(clash),
            });
            continue;
          }
        }

        if (dryRun) {
          results.push({
            row: rowNum,
            unitId: null,
            status: "ok" as const,
            message: `Will add ${hearingKey} to ${caseLabel} · ${hint}`,
          });
          continue;
        }

        const unitId = await nextUnitId("hearing");
        const [hearing] = await prisma.$transaction([
          prisma.hearing.create({
            data: {
              unitId,
              caseId: caseItem.id,
              caseUnitId: caseItem.unitId,
              hearingDate,
              purpose: row.purpose || undefined,
              notes: row.notes || undefined,
              createdById: user.id,
            },
          }),
          prisma.case.update({
            where: { id: caseItem.id },
            data: {
              // Temporary; reconciled to earliest upcoming after the batch.
              nextHearingAt: hearingDate,
              ...((caseItem.status === "pending" ||
                caseItem.status === "listed") &&
              (caseItem.caseNumber || caseItem.cnr)
                ? { status: "active" as const }
                : {}),
            },
          }),
        ]);

        touchedCaseIds.add(caseItem.id);

        if (hearingKey >= todayKey && hearingKey <= tomorrowKey) {
          nearNotify.push({
            hearingUnitId: hearing.unitId,
            caseUnitId: caseItem.unitId,
            hearingDate,
            advocateMobiles: caseItem.advocateMobiles ?? [],
            primaryAdvocateMobile: caseItem.primaryAdvocateMobile,
            caseLabel,
          });
        }

        results.push({
          row: rowNum,
          unitId: hearing.unitId,
          status: "ok" as const,
          message: `Added ${hearingKey} to ${caseLabel} · ${hint}`,
        });
      } catch (err) {
        results.push({
          row: rowNum,
          unitId: null,
          status: "error" as const,
          message: err instanceof Error ? err.message : "Import failed",
        });
      }
    }

    if (!dryRun && touchedCaseIds.size > 0) {
      // Set nextHearingAt to earliest upcoming (non-adjourned) hearing per case.
      await Promise.all(
        [...touchedCaseIds].map(async (caseId) => {
          const next = await prisma.hearing.findFirst({
            where: {
              caseId,
              isAdjourned: false,
              hearingDate: { gte: todayStart },
            },
            orderBy: { hearingDate: "asc" },
            select: { hearingDate: true },
          });
          await prisma.case.update({
            where: { id: caseId },
            data: { nextHearingAt: next?.hearingDate ?? null },
          });
        })
      );
    }

    if (!dryRun && nearNotify.length > 0) {
      scheduleNotify(async () => {
        for (const item of nearNotify) {
          const recipients = await findCaseNotifyRecipients([
            ...item.advocateMobiles,
            item.primaryAdvocateMobile,
          ]);
          await notifyUsers(
            recipients
              .filter((u) => u.id !== user.id)
              .map((u) => ({
                userId: u.id,
                userUnitId: u.unitId,
                type: "hearing_tomorrow" as const,
                title: `Hearing soon: ${item.caseLabel}`,
                body: istDisplayDate(item.hearingDate),
                href: `/cases/${item.caseUnitId}`,
                meta: {
                  hearingUnitId: item.hearingUnitId,
                  caseUnitId: item.caseUnitId,
                },
              }))
          );
        }
      });
    }

    return {
      results,
      auditMeta: {
        queuedForPendingSms: results.filter(
          (r) => r.status === "ok" && r.unitId
        ).length,
      },
    };
  },
});
