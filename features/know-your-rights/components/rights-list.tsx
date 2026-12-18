import { ChevronRight } from "lucide-react";
import type { RightsTopic } from "@/config/company/site-content";
import type { SiteLang } from "@/lib/site/lang-shared";

/** Native <details> accordion: works without JS and is keyboard accessible. */
export function RightsList({
  topics,
  lang,
}: {
  topics: RightsTopic[];
  lang: SiteLang;
}) {
  return (
    <div className="space-y-3">
      {topics.map((t, i) => (
        <details
          key={t.id}
          id={t.id}
          open={i === 0}
          className="group scroll-mt-32 rounded-2xl bg-card ring-1 ring-border open:shadow-md open:ring-gold/40"
        >
          <summary className="flex cursor-pointer list-none items-center gap-4 p-5 md:p-6 [&::-webkit-details-marker]:hidden">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand font-display text-sm font-semibold text-gold">
              {i + 1}
            </span>
            <span className="flex-1 font-display text-lg font-semibold text-navy md:text-xl">
              {t.title[lang]}
            </span>
            <ChevronRight
              aria-hidden
              className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
            />
          </summary>
          <ul className="space-y-3 px-5 pb-6 md:px-6 md:pl-[4.75rem]">
            {t.points.map((p) => (
              <li
                key={p.en.slice(0, 40)}
                className="relative pl-5 leading-relaxed text-foreground/85 before:absolute before:top-[0.65em] before:left-0 before:size-1.5 before:rotate-45 before:bg-gold"
              >
                {p[lang]}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
