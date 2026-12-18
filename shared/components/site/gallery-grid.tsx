"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  galleryCategories,
  ui,
  type GalleryCategory,
  type GalleryItem,
} from "@/config/company/site-content";
import type { SiteLang } from "@/lib/site/lang-shared";
import { cn } from "@/lib/utils/cn";

type Filter = GalleryCategory | "all";

export function GalleryGrid({
  items,
  lang,
}: {
  items: GalleryItem[];
  lang: SiteLang;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const shown = useMemo(
    () => (filter === "all" ? items : items.filter((i) => i.category === filter)),
    [filter, items]
  );

  const counts = useMemo(() => {
    const c = new Map<GalleryCategory, number>();
    for (const i of items) c.set(i.category, (c.get(i.category) ?? 0) + 1);
    return c;
  }, [items]);

  const step = useCallback(
    (delta: number) =>
      setOpenIndex((i) =>
        i === null ? i : (i + delta + shown.length) % shown.length
      ),
    [shown.length]
  );

  useEffect(() => {
    if (openIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex, step]);

  const current = openIndex === null ? null : shown[openIndex];

  const chips: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: ui.all[lang], count: items.length },
    ...galleryCategories
      .filter((c) => counts.has(c.id))
      .map((c) => ({ id: c.id, label: c.label[lang], count: counts.get(c.id)! })),
  ];

  return (
    <div>
      <div
        role="toolbar"
        aria-label="Filter photos"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0"
      >
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={filter === c.id}
            onClick={() => setFilter(c.id)}
            className={cn(
              "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
              filter === c.id
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border bg-card text-foreground/80 hover:border-navy/40"
            )}
          >
            {c.label}
            <span
              className={cn(
                "rounded-full px-1.5 text-[11px] tabular-nums",
                filter === c.id ? "bg-white/15" : "bg-muted text-muted-foreground"
              )}
            >
              {c.count}
            </span>
          </button>
        ))}
      </div>

      <ul className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
        {shown.map((item, index) => (
          <li key={item.src} className="break-inside-avoid">
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted text-left ring-1 ring-border focus-visible:ring-[3px] focus-visible:ring-gold focus-visible:outline-none"
            >
              <Image
                src={item.src}
                alt={item.caption[lang]}
                width={item.width}
                height={item.height}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 pt-12 text-sm leading-snug text-white">
                {item.caption[lang]}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={current !== null}
        onOpenChange={(o) => !o && setOpenIndex(null)}
      >
        <DialogContent
          size="lg"
          className="h-auto bg-black/95 text-white md:h-auto [&>button:last-child]:text-white [&>button:last-child]:hover:bg-white/10"
          aria-describedby={undefined}
        >
          {current ? (
            <figure className="flex min-h-0 flex-col">
              <div className="relative flex min-h-0 items-center justify-center p-2 pt-12 sm:p-4 sm:pt-14">
                <Image
                  key={current.src}
                  src={current.src}
                  alt={current.caption[lang]}
                  width={current.width}
                  height={current.height}
                  sizes="100vw"
                  className="h-auto max-h-[72dvh] w-auto max-w-full rounded-md object-contain"
                />
                {shown.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label={ui.previous[lang]}
                      className="absolute top-1/2 left-2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 hover:bg-black/80"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label={ui.next[lang]}
                      className="absolute top-1/2 right-2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 hover:bg-black/80"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                  </>
                ) : null}
              </div>
              <figcaption className="flex items-start justify-between gap-4 border-t border-white/10 px-5 py-4">
                <DialogTitle className="text-sm font-normal leading-relaxed text-white/90">
                  {current.caption[lang]}
                </DialogTitle>
                <span className="shrink-0 text-xs text-white/50 tabular-nums">
                  {(openIndex ?? 0) + 1} / {shown.length}
                </span>
              </figcaption>
            </figure>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
