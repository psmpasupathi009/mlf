"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";

export type HeroSlide = {
  src: string;
  alt: string;
  caption: string;
  /** CSS object-position for the crop. */
  position?: string;
};

const INTERVAL_MS = 5500;

/**
 * Crossfading photo slideshow for the home hero.
 * Always auto-advances (only waits while the browser tab is hidden).
 * Choosing a dot restarts the timer from that slide.
 */
export function HeroSlider({
  slides,
  label,
  className,
}: {
  slides: HeroSlide[];
  label: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  const go = useCallback(
    (next: number) => setIndex((next + slides.length) % slides.length),
    [slides.length]
  );

  // One timer per slide: re-arms whenever the slide changes (auto or by dot).
  useEffect(() => {
    if (slides.length < 2) return;
    let timer = 0;
    const tick = () => {
      // Background tab: check again shortly instead of skipping ahead.
      if (document.hidden) {
        timer = window.setTimeout(tick, 1000);
        return;
      }
      setIndex((i) => (i + 1) % slides.length);
    };
    timer = window.setTimeout(tick, INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, slides.length]);

  const current = slides[index];

  return (
    <figure
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
      className={cn("relative overflow-hidden bg-brand", className)}
    >
      {slides.map((s, i) => (
        <Image
          key={s.src}
          src={s.src}
          alt={s.alt}
          fill
          priority={i === 0}
          sizes="(min-width: 1024px) 38rem, 90vw"
          aria-hidden={i !== index}
          className={cn(
            "object-cover transition-[opacity,scale] duration-[1400ms] ease-out",
            i === index ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
          )}
          style={{ objectPosition: s.position ?? "center" }}
        />
      ))}

      <figcaption className="absolute inset-x-0 bottom-0 flex flex-col items-end gap-2.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-16 pr-5 pb-4 pl-[38%] text-right">
        <span
          key={current.src}
          aria-live="polite"
          className="animate-fade-in text-xs leading-snug text-white/90 sm:text-sm"
        >
          {current.caption}
        </span>
        {slides.length > 1 ? (
          <span className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => go(i)}
                aria-label={`${i + 1} / ${slides.length}: ${s.caption}`}
                aria-current={i === index}
                className="group relative inline-flex h-6 cursor-pointer items-center"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-all duration-500",
                    i === index
                      ? "w-7 bg-gold"
                      : "w-1.5 bg-white/50 group-hover:bg-white"
                  )}
                />
              </button>
            ))}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
