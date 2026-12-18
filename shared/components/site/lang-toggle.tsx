"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { writeSiteLangCookie, type SiteLang } from "@/lib/site/lang-shared";
import { cn } from "@/lib/utils/cn";

const OPTIONS: { value: SiteLang; label: string; aria: string }[] = [
  { value: "en", label: "EN", aria: "English" },
  { value: "ta", label: "தமிழ்", aria: "Tamil" },
];

/** EN / தமிழ் switch for the public site. Stores the choice in a cookie. */
export function LangToggle({
  lang,
  tone = "light",
  className,
}: {
  lang: SiteLang;
  tone?: "light" | "dark";
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: SiteLang) {
    if (next === lang) return;
    writeSiteLangCookie(next);
    startTransition(() => router.refresh());
  }

  return (
    <div
      role="group"
      aria-label="Language"
      aria-busy={pending}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full p-0.5 text-[11px] leading-none font-semibold",
        tone === "light"
          ? "bg-muted ring-1 ring-border"
          : "bg-white/10 ring-1 ring-white/20",
        pending && "opacity-60",
        className
      )}
    >
      {OPTIONS.map((o) => {
        const active = o.value === lang;
        return (
          <button
            key={o.value}
            type="button"
            lang={o.value}
            aria-label={o.aria}
            aria-pressed={active}
            onClick={() => choose(o.value)}
            className={cn(
              // Compact pill; the ::after extends the tap target to ~40px tall.
              "relative h-6 cursor-pointer rounded-full px-2 transition-colors after:absolute after:inset-x-0 after:-inset-y-2 sm:px-2.5",
              active
                ? tone === "light"
                  ? "bg-brand text-brand-foreground shadow-sm"
                  : "bg-gold text-gold-foreground"
                : tone === "light"
                  ? "text-muted-foreground hover:text-navy"
                  : "text-white/80 hover:text-white"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
