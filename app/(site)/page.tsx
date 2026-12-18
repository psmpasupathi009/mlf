import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Eyebrow,
  SectionHeading,
  WorkIcon,
} from "@/shared/components/site/page-parts";
import {
  home,
  homeGallery,
  ui,
  workAreas,
} from "@/config/company/site-content";
import { ContactBand } from "@/shared/components/site/contact-band";
import { getSiteLang } from "@/lib/site/lang";

export const metadata: Metadata = {
  title: { absolute: "Manitham Law Foundation — justice for the common people" },
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const lang = await getSiteLang();

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-brand">
        <Image
          src="/images/gallery/tribal-camp-asanur-2022.jpeg"
          alt={home.heroCaption[lang]}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[70%_center]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-brand via-brand/85 to-brand/40 md:bg-gradient-to-r md:from-brand md:via-brand/85 md:to-brand/10"
        />
        <div className="mx-auto flex min-h-[min(78svh,44rem)] max-w-7xl flex-col justify-center px-4 pt-20 pb-32 md:min-h-[min(82svh,48rem)] md:px-6 md:pb-40">
          <Eyebrow>{home.eyebrow[lang]}</Eyebrow>
          <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[1.08] font-semibold text-balance text-white sm:text-5xl lg:text-6xl in-data-[lang=ta]:text-3xl in-data-[lang=ta]:leading-snug in-data-[lang=ta]:sm:text-4xl in-data-[lang=ta]:lg:text-5xl">
            {home.title[lang]}
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/85 md:text-lg">
            {home.lead[lang]}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild variant="gold" size="lg" className="h-12 px-7 text-base sm:h-12">
              <Link href="/contact">
                {ui.contactUs[lang]}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="on-brand" size="lg" className="h-12 px-7 text-base sm:h-12">
              <Link href="/our-work">{ui.seeOurWork[lang]}</Link>
            </Button>
          </div>
        </div>
        <p className="absolute right-4 bottom-24 hidden max-w-xs text-right text-xs text-white/60 italic md:right-6 md:bottom-28 md:block">
          {home.heroCaption[lang]}
        </p>
      </section>

      {/* Facts card overlapping the hero */}
      <section className="relative z-10 mx-auto -mt-20 max-w-6xl px-4 md:px-6">
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl bg-card shadow-xl ring-1 shadow-brand/10 ring-border lg:grid-cols-4">
          {home.facts.map((f, i) => (
            <div
              key={f.label.en}
              className={
                "flex flex-col gap-1 p-5 md:p-7 " +
                (i % 2 === 1 ? "border-l border-border " : "") +
                (i >= 2 ? "border-t border-border lg:border-t-0 " : "") +
                (i === 2 ? "lg:border-l" : "")
              }
            >
              <dt className="order-2 text-sm leading-snug text-muted-foreground">
                {f.label[lang]}
              </dt>
              <dd className="order-1 font-display text-3xl font-semibold text-navy md:text-4xl in-data-[lang=ta]:text-2xl">
                {f.value[lang]}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Who we are */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:px-6 md:py-28">
        <div>
          <SectionHeading eyebrow={home.storyTitle[lang]} title={home.quote[lang]} />
          <p className="mt-6 text-base leading-relaxed text-foreground/85 md:text-lg">
            {home.storyBody[lang]}
          </p>
          <Button asChild variant="link" className="mt-6 text-base">
            <Link href="/about">
              {ui.readOurStory[lang]}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <div className="relative mx-auto w-full max-w-lg pb-16 md:pb-20">
          <div className="relative aspect-[4/5] w-4/5 overflow-hidden rounded-2xl shadow-xl ring-1 ring-border">
            <Image
              src="/images/gallery/hill-village-child.jpeg"
              alt={lang === "ta" ? "பழங்குடிக் குடியிருப்பில் ஒரு தருணம்" : "A moment at a tribal settlement"}
              fill
              sizes="(min-width: 768px) 40vw, 80vw"
              className="object-cover"
            />
          </div>
          <div className="absolute right-0 bottom-0 aspect-[4/3] w-3/5 overflow-hidden rounded-2xl border-4 border-paper shadow-xl">
            <Image
              src="/images/gallery/village-roadside-meeting.jpeg"
              alt={lang === "ta" ? "கிராம மக்களின் குறைகளைக் கேட்டல்" : "Listening to villagers"}
              fill
              sizes="(min-width: 768px) 30vw, 60vw"
              className="object-cover"
            />
          </div>
          <span
            aria-hidden
            className="absolute -top-4 -left-4 -z-10 size-28 rounded-2xl border-2 border-gold/50"
          />
        </div>
      </section>

      {/* What we do */}
      <section className="border-y border-border bg-card py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <SectionHeading
            eyebrow={home.workTitle[lang]}
            title={home.workLead[lang]}
          />
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {workAreas.map((w, i) => (
              <li key={w.id} className={i === 0 ? "sm:col-span-2 lg:col-span-1 lg:row-span-2" : ""}>
                <Link
                  href={`/our-work#${w.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl bg-paper ring-1 ring-border transition-shadow hover:shadow-lg hover:shadow-brand/10"
                >
                  <div className={"relative overflow-hidden " + (i === 0 ? "aspect-[16/10] lg:aspect-auto lg:flex-1" : "aspect-[16/9]")}>
                    <Image
                      src={w.photo}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-col gap-2 p-6">
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand text-gold">
                      <WorkIcon icon={w.icon} className="size-5" />
                    </span>
                    <h3 className="mt-2 font-display text-xl font-semibold text-navy">
                      {w.title[lang]}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {w.short[lang]}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Graced by */}
      <section className="bg-brand py-16 text-brand-foreground md:py-20">
        <div className="mx-auto max-w-7xl px-4 text-center md:px-6">
          <Eyebrow className="justify-center">{home.gracedTitle[lang]}</Eyebrow>
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
            {home.graced.map((g, i) => (
              <li key={g.en} className="flex items-center gap-6">
                {i > 0 ? (
                  <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
                ) : null}
                <span className="font-display text-xl text-white md:text-2xl in-data-[lang=ta]:text-lg in-data-[lang=ta]:md:text-xl">
                  {g[lang]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Belief */}
      <section className="mx-auto max-w-4xl px-4 py-20 text-center md:px-6 md:py-28">
        <Quote aria-hidden className="mx-auto size-10 text-gold" />
        <blockquote className="mt-6 font-display text-2xl leading-snug font-medium text-balance text-navy md:text-4xl in-data-[lang=ta]:text-xl in-data-[lang=ta]:md:text-3xl">
          “{home.quote[lang]}”
        </blockquote>
        <p className="mt-6 text-sm tracking-[0.2em] text-muted-foreground uppercase">
          — {home.quoteBy[lang]}
        </p>
      </section>

      {/* From the field */}
      <section className="pb-20 md:pb-28">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow={home.galleryTitle[lang]} title={lang === "ta" ? "மக்களிடையே எங்கள் பணி" : "Our work among the people"} />
            <Button asChild variant="outline">
              <Link href="/gallery">
                {ui.viewGallery[lang]}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
          <ul className="mt-10 grid auto-rows-[11rem] grid-cols-2 gap-3 md:auto-rows-[14rem] md:grid-cols-4 md:gap-4">
            {homeGallery.map((p, i) => (
              <li
                key={p.src}
                className={
                  "group relative overflow-hidden rounded-xl bg-muted " +
                  (i === 0 ? "col-span-2 row-span-2" : "") +
                  (i === 3 ? " md:col-span-2" : "")
                }
              >
                <Image
                  src={p.src}
                  alt={p.caption[lang]}
                  fill
                  sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-10 text-xs leading-snug text-white opacity-0 transition-opacity group-hover:opacity-100 max-md:hidden">
                  {p.caption[lang]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactBand lang={lang} />
    </>
  );
}
