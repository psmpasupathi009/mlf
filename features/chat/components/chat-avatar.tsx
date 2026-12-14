import { Users } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { initials } from "@/features/chat/lib/types";

const TONES = [
  "bg-sky-500/15 text-sky-800 dark:text-sky-200",
  "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
  "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  "bg-violet-500/15 text-violet-800 dark:text-violet-200",
  "bg-rose-500/15 text-rose-800 dark:text-rose-200",
  "bg-teal-500/15 text-teal-800 dark:text-teal-200",
];

function toneFor(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export function ChatAvatar({
  name,
  seed,
  group = false,
  className,
}: {
  name: string;
  seed: string;
  group?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        group ? "bg-brand/10 text-navy" : toneFor(seed),
        className
      )}
    >
      {group ? <Users className="size-5" /> : initials(name)}
    </span>
  );
}
