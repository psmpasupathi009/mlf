import type { Metadata } from "next";
import Image from "next/image";
import { PageHero, SectionHeading } from "@/shared/components/site/page-parts";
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
              className="grid items-center gap-8 md:grid-cols-2 md:gap-14"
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
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg ring-1 ring-border">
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
