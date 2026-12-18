import type { Metadata } from "next";
import Image from "next/image";
import { PageHero, WorkIcon } from "@/shared/components/site/page-parts";
import { ContactBand } from "@/shared/components/site/contact-band";
import { home, ourWork, workAreas } from "@/config/company/site-content";
import { getSiteLang } from "@/lib/site/lang";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Our Work",
  description:
    "Free legal aid camps, legal awareness programmes, village and tribal outreach, standing with people, and honouring contributors to law.",
  alternates: { canonical: "/our-work" },
};

export default async function OurWorkPage() {
  const lang = await getSiteLang();

  return (
    <>
      <PageHero
        eyebrow={home.workTitle[lang]}
        title={ourWork.title[lang]}
        lead={ourWork.lead[lang]}
        image="/images/gallery/awareness-kg-mahal.jpeg"
        imageAlt=""
      />

      {/* In-page index */}
      <nav
        aria-label={ourWork.title[lang]}
        className="sticky top-16 z-30 border-b border-border bg-paper/90 backdrop-blur md:top-[6.25rem]"
      >
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 md:px-6">
          {workAreas.map((w) => (
            <li key={w.id} className="shrink-0">
              <a
                href={`#${w.id}`}
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-foreground/75 hover:bg-muted hover:text-navy"
              >
                <WorkIcon icon={w.icon} className="size-4 text-gold" />
                {w.title[lang]}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-6xl space-y-20 px-4 py-20 md:space-y-28 md:px-6 md:py-24">
        {workAreas.map((w, i) => (
          <section
            key={w.id}
            id={w.id}
            className="reveal grid scroll-mt-40 items-center gap-8 md:grid-cols-2 md:gap-14"
          >
            <div className={cn(i % 2 === 1 && "md:order-2")}>
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand text-gold">
                <WorkIcon icon={w.icon} className="size-6" />
              </span>
              <h2 className="mt-5 font-display text-3xl font-semibold text-navy in-data-[lang=ta]:text-2xl">
                {w.title[lang]}
              </h2>
              <p className="mt-2 font-medium text-gold">{w.short[lang]}</p>
              <p className="mt-5 text-base leading-relaxed text-foreground/85 md:text-lg">
                {w.body[lang]}
              </p>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] shadow-xl ring-1 shadow-brand/10 ring-border">
              <Image
                src={w.photo}
                alt=""
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </section>
        ))}
      </div>

      {/* Request a camp */}
      <section className="bg-brand py-20 text-brand-foreground">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <h2 className="font-display text-3xl font-semibold md:text-4xl in-data-[lang=ta]:text-2xl">
            {ourWork.requestTitle[lang]}
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {ourWork.requestSteps.map((step, i) => (
              <li key={step.en} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <span className="font-display text-4xl font-semibold text-gold">
                  {i + 1}
                </span>
                <p className="mt-3 leading-relaxed text-white/85">{step[lang]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="pt-20">
        <ContactBand lang={lang} />
      </div>
    </>
  );
}
