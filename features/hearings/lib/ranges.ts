/** Hearing register date ranges (shared by page chips, API and export). */
export const HEARING_RANGES = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "week", label: "Next 7 days" },
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "adjourned", label: "Adjourned" },
  { id: "all", label: "All" },
  { id: "custom", label: "Date range" },
] as const;

export type HearingRange = (typeof HEARING_RANGES)[number]["id"];

export const DEFAULT_HEARING_RANGE: HearingRange = "upcoming";

export function parseHearingRange(value: string | null | undefined): HearingRange {
  return HEARING_RANGES.some((r) => r.id === value)
    ? (value as HearingRange)
    : DEFAULT_HEARING_RANGE;
}

/** True for a YYYY-MM-DD string that is a real calendar date. */
export function isDayKey(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Past-looking ranges list newest first; the rest soonest first. */
export function hearingRangeSortsDesc(range: HearingRange): boolean {
  return range === "past" || range === "adjourned" || range === "all";
}
