import Image from "next/image";
import { Award, HandHeart, Megaphone, Mountain, Tent } from "lucide-react";
import type { WorkArea } from "@/config/company/site-content";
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
        tone === "light" ? "text-gold" : "text-gold",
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

/** Banner for inner pages: photo behind a navy wash. */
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
    <section className="relative isolate overflow-hidden bg-brand">
      <Image
        src={image}
        alt={imageAlt}
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover opacity-35"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-brand via-brand/90 to-brand/40"
      />
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold text-balance text-white md:text-5xl in-data-[lang=ta]:text-3xl in-data-[lang=ta]:md:text-4xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 md:text-lg">
          {lead}
        </p>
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
