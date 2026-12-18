import Image from "next/image";
import { Award, HandHeart, Megaphone, Mountain, Tent } from "lucide-react";
import type { WorkArea } from "@/config/company/site-content";
import { KolamPattern } from "@/shared/components/site/decor";
import { cn } from "@/lib/utils/cn";

/** Gold rule + small caps label used above section titles. */
export function Eyebrow({
  children,
  className,
  tone = "light",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-xs font-semibold tracking-[0.2em] uppercase",
        tone === "light" ? "text-gold" : "text-gold/90",
        className
      )}
    >
      <span aria-hidden className="h-px w-8 bg-current" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center [&_p:first-child]:justify-center",
        className
      )}
    >
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h2 className="mt-3 font-display text-3xl font-semibold text-balance text-navy md:text-4xl in-data-[lang=ta]:text-2xl in-data-[lang=ta]:md:text-3xl">
        {title}
      </h2>
      {lead ? (
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          {lead}
        </p>
      ) : null}
    </div>
  );
}

/** Banner for inner pages: paper + kolam, title left, arch photo right. */
export function PageHero({
  eyebrow,
  title,
  lead,
  image,
  imageAlt,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  image: string;
  imageAlt: string;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <KolamPattern id="kolam-page" className="-z-10 text-navy/[0.06]" />
      <div
        aria-hidden
        className="absolute -top-32 -left-32 -z-10 size-96 rounded-full bg-gold/15 blur-3xl"
      />
      <div className="mx-auto grid max-w-7xl items-end gap-10 px-4 pt-12 pb-14 md:grid-cols-[1.4fr_1fr] md:px-6 md:pt-16 md:pb-20">
        <div>
          <div className="rise">
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
          <h1
            className="rise mt-5 max-w-3xl font-display text-5xl leading-[1.05] font-semibold tracking-tight text-balance text-(--site-ink) md:text-7xl in-data-[lang=ta]:text-4xl in-data-[lang=ta]:leading-snug in-data-[lang=ta]:md:text-5xl"
            style={{ "--d": 1 } as React.CSSProperties}
          >
            {title}
          </h1>
          <p
            className="rise mt-6 max-w-2xl text-lg leading-relaxed text-foreground/75"
            style={{ "--d": 2 } as React.CSSProperties}
          >
            {lead}
          </p>
        </div>
        <div
          className="fade-in-slow arch relative mx-auto hidden aspect-[4/5] w-full max-w-xs overflow-hidden shadow-xl ring-1 shadow-brand/20 ring-black/5 md:block md:mr-0"
          style={{ "--d": 1 } as React.CSSProperties}
        >
          <Image
            src={image}
            alt={imageAlt}
            fill
            priority
            sizes="20rem"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

const WORK_ICONS = {
  tent: Tent,
  megaphone: Megaphone,
  mountain: Mountain,
  hand: HandHeart,
  award: Award,
} as const;

export function WorkIcon({
  icon,
  className,
}: {
  icon: WorkArea["icon"];
  className?: string;
}) {
  const Icon = WORK_ICONS[icon];
  return <Icon aria-hidden className={className} />;
}
