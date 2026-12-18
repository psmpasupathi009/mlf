import { cn } from "@/lib/utils/cn";

/**
 * Kolam-inspired lattice: a dot grid with looping diamonds, drawn as an SVG
 * pattern. Decorative only.
 */
export function KolamPattern({
  className,
  id = "kolam",
}: {
  className?: string;
  id?: string;
}) {
  return (
    <svg
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
    >
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <circle cx="28" cy="28" r="1.6" fill="currentColor" />
          <circle cx="0" cy="0" r="1.6" fill="currentColor" />
          <circle cx="56" cy="0" r="1.6" fill="currentColor" />
          <circle cx="0" cy="56" r="1.6" fill="currentColor" />
          <circle cx="56" cy="56" r="1.6" fill="currentColor" />
          <path
            d="M28 10 Q46 28 28 46 Q10 28 28 10Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <path
            d="M0 18 Q10 28 0 38 M56 18 Q46 28 56 38 M18 0 Q28 10 38 0 M18 56 Q28 46 38 56"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Rotating circular seal with the scales of justice in the centre. */
export function SinceStamp({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative grid size-32 place-items-center rounded-full bg-gold text-gold-foreground shadow-xl shadow-black/20 md:size-36",
        className
      )}
    >
      <svg viewBox="0 0 200 200" className="spin-slow absolute inset-0 size-full">
        <defs>
          <path
            id="stamp-circle"
            d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"
          />
        </defs>
        <text className="fill-current text-[14px] font-semibold">
          <textPath href="#stamp-circle" textLength="462" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      <svg viewBox="0 0 48 48" className="size-11 md:size-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 6v34M14 40h20M10 12h28" />
        <path d="M10 12 4 26a6 6 0 0 0 12 0L10 12ZM38 12l-6 14a6 6 0 0 0 12 0L38 12Z" />
        <circle cx="24" cy="6" r="1.5" fill="currentColor" />
      </svg>
    </div>
  );
}

/** Endless horizontal ticker. Content is duplicated for a seamless loop. */
export function Marquee({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  const row = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-8 pr-8"
    >
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className="flex items-center gap-8 whitespace-nowrap">
          <span>{item}</span>
          <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn("marquee overflow-hidden", className)}>
      <div className="marquee-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
