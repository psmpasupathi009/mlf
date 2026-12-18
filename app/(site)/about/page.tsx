import type { Metadata } from "next";
import Image from "next/image";
import { Eyebrow, PageHero, SectionHeading } from "@/shared/components/site/page-parts";
import { KolamPattern } from "@/shared/components/site/decor";
import { ContactBand } from "@/shared/components/site/contact-band";
import { about, home } from "@/config/company/site-content";
import { getSiteLang } from "@/lib/site/lang";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Established in 2016, Manitham Law Foundation works so that justice reaches ordinary and underprivileged people — through legal aid camps, awareness programmes and village outreach.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const lang = await getSiteLang();

  return (
    <>
      <PageHero
        eyebrow={home.eyebrow[lang]}
        title={about.title[lang]}
        lead={about.lead[lang]}
        image="/images/gallery/team-photo.jpeg"
        imageAlt=""
      />

      <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-24">
        <ol className="space-y-20 md:space-y-28">
          {about.sections.map((s, i) => (
            <li
              key={s.heading.en}
              className="reveal grid items-center gap-8 md:grid-cols-2 md:gap-14"
            >
              <div className={cn(i % 2 === 1 && "md:order-2")}>
                <p className="font-display text-5xl font-semibold text-gold/40">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-navy in-data-[lang=ta]:text-2xl">
                  {s.heading[lang]}
                </h2>
                <p className="mt-5 text-base leading-relaxed text-foreground/85 md:text-lg">
                  {s.body[lang]}
                </p>
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] shadow-xl ring-1 shadow-brand/10 ring-border">
                <Image
                  src={s.photo}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </li>
          ))}
        </ol>

        <p className="mx-auto mt-24 max-w-3xl border-l-4 border-gold pl-6 font-display text-xl leading-relaxed text-navy md:text-2xl in-data-[lang=ta]:text-lg">
          {about.closing[lang]}
        </p>
      </div>

      <section className="relative isolate overflow-hidden bg-brand py-20 text-brand-foreground md:py-28">
        <KolamPattern id="kolam-journey" className="-z-10 text-white/[0.05]" />
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <Eyebrow>{home.eyebrow[lang]}</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-semibold md:text-5xl in-data-[lang=ta]:text-3xl">
            {about.journeyTitle[lang]}
          </h2>
          <ol className="relative mt-14 space-y-12 border-l border-gold/40 pl-8 md:space-y-14 md:pl-12">
            {about.journey.map((j) => {
              const year = typeof j.year === "string" ? j.year : j.year[lang];
              return (
                <li key={j.title.en} className="reveal relative">
                  <span
                    aria-hidden
                    className="absolute top-2 -left-[calc(2rem+5px)] size-2.5 rotate-45 bg-gold ring-4 ring-brand md:-left-[calc(3rem+5px)]"
                  />
                  <div className="grid gap-2 md:grid-cols-[9rem_1fr] md:gap-10">
                    <p className="font-display text-4xl leading-none font-semibold text-gold italic md:text-5xl in-data-[lang=ta]:text-3xl in-data-[lang=ta]:not-italic">
                      {year}
                    </p>
                    <div>
                      <h3 className="font-display text-2xl font-semibold in-data-[lang=ta]:text-xl">
                        {j.title[lang]}
                      </h3>
                      <p className="mt-2 max-w-2xl leading-relaxed text-white/70">
                        {j.body[lang]}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="border-t border-border bg-card py-20">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <SectionHeading
            title={about.valuesTitle[lang]}
            align="center"
          />
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {about.values.map((v) => (
              <li
                key={v.title.en}
                className="rounded-2xl border-t-4 border-gold bg-paper p-6 ring-1 ring-border"
              >
                <h3 className="font-display text-xl font-semibold text-navy">
                  {v.title[lang]}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {v.body[lang]}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="pt-20">
        <ContactBand lang={lang} />
      </div>
    </>
  );
}
