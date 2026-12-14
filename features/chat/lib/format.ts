const TZ = "Asia/Kolkata";

function dayKey(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

export function formatChatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "Today" / "Yesterday" / "12 Dec 2026" — for day separators. */
export function formatChatDay(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86_400_000);
  if (dayKey(d) === dayKey(now)) return "Today";
  if (dayKey(d) === dayKey(yesterday)) return "Yesterday";
  return d.toLocaleDateString("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function isSameChatDay(a: string, b: string): boolean {
  return dayKey(new Date(a)) === dayKey(new Date(b));
}

/** Conversation list stamp: time today, else short date. */
export function formatListStamp(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (dayKey(d) === dayKey(new Date())) return formatChatTime(iso);
  const day = formatChatDay(iso);
  if (day === "Yesterday") return day;
  return d.toLocaleDateString("en-IN", { timeZone: TZ, day: "numeric", month: "short" });
}
