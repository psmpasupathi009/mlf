import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, WorkIcon } from "@/shared/components/site/page-parts";
import { ContactBand } from "@/shared/components/site/contact-band";
import { HeroSlider } from "@/shared/components/site/hero-slider";
import { KolamPattern, Marquee, SinceStamp } from "@/shared/components/site/decor";
import { home, homeGallery, ui, workAreas } from "@/config/company/site-content";
import { office } from "@/config/company/office";
import { getSiteLang } from "@/lib/site/lang";

export const metadata: Metadata = {
  title: { absolute: "Manitham Law Foundation — justice for the common people" },
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const lang = await getSiteLang();
  const [before, accent, after] = home.titleParts[lang];

  return (
    <>
      {/* ───────────── Hero ───────────── */}
      {/* Hero + places ticker fill the first screen (viewport minus header: 4rem phone, 7.25rem desktop) */}
      <section className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden md:min-h-[calc(100svh-7.25rem)]">
        <KolamPattern id="kolam-hero" className="-z-10 text-navy/[0.07]" />
        <div
          aria-hidden
          className="absolute -top-40 -right-40 -z-10 size-[36rem] rounded-full bg-gold/15 blur-3xl"
        />
        <div className="mx-auto my-auto grid w-full max-w-7xl items-center gap-12 px-4 py-10 md:px-6 md:py-10 lg:[@media(max-height:820px)]:py-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <div className="rise" style={{ "--d": 0 } as React.CSSProperties}>
              <Eyebrow>{home.eyebrow[lang]}</Eyebrow>
            </div>
            <h1
              className="rise mt-6 font-display text-[2.6rem] leading-[1.04] font-semibold tracking-tight text-balance text-(--site-ink) sm:text-6xl lg:text-[4.4rem] lg:[@media(max-height:820px)]:text-[3.5rem] in-data-[lang=ta]:text-[2rem] in-data-[lang=ta]:leading-[1.3] in-data-[lang=ta]:sm:text-5xl in-data-[lang=ta]:lg:text-[3.2rem]"
              style={{ "--d": 1 } as React.CSSProperties}
            >
              {before}
              <em className="relative font-medium whitespace-nowrap text-gold italic in-data-[lang=ta]:whitespace-normal in-data-[lang=ta]:not-italic">
                {accent}
                <svg
                  aria-hidden
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-0 h-2.5 w-full text-gold/70"
                >
                  <path
                    d="M2 9 C 50 2, 120 2, 198 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
              {after}
            </h1>
            <p
              className="rise mt-7 max-w-xl text-lg leading-relaxed text-foreground/75"
              style={{ "--d": 2 } as React.CSSProperties}
            >
              {home.lead[lang]}
            </p>
            <div
              className="rise mt-9 flex flex-wrap items-center gap-3"
              style={{ "--d": 3 } as React.CSSProperties}
            >
              <Button asChild size="lg" className="group h-13 rounded-full px-7 text-base sm:h-13">
                <Link href="/contact">
                  {ui.contactUs[lang]}
                  <ArrowRight aria-hidden className="transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-13 rounded-full border-navy/25 bg-transparent px-7 text-base sm:h-13">
                <Link href="/our-work">{ui.seeOurWork[lang]}</Link>
              </Button>
            </div>
            <a
              href={`tel:+91${office.contactPhone}`}
              className="rise mt-8 inline-flex items-center gap-3 text-sm text-muted-foreground hover:text-navy"
              style={{ "--d": 4 } as React.CSSProperties}
            >
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-gold/15 text-gold">
                <Phone className="size-4" aria-hidden />
              </span>
              <span>
                {home.callNow[lang]}{" "}
                <strong className="font-semibold text-navy tabular-nums">+91 {office.contactPhone}</strong>
              </span>
            </a>
          </div>

          {/* Arch collage */}
          <div className="relative mx-auto w-full max-w-[26rem] pb-20 sm:max-w-[32rem] sm:pb-24 lg:mr-0 lg:max-w-[38rem] lg:[@media(max-height:820px)]:max-w-[31rem] lg:[@media(max-height:820px)]:pb-16">
            <HeroSlider
              label={home.heroSliderLabel[lang]}
              className="fade-in-slow aspect-[4/3] rounded-t-[5rem] rounded-b-[1.25rem] shadow-2xl ring-1 shadow-brand/25 ring-black/5 sm:rounded-t-[7rem]"
              slides={[
                {
                  src: "/images/gallery/meeting-delegation-1.jpeg",
                  alt: home.leaderCaptionSmall[lang],
                  caption: home.leaderCaptionSmall[lang],
                  position: "center top",
                },
                {
                  src: "/images/hero/periyar-marx-ambedkar.jpg",
                  alt: home.thinkersCaption[lang],
                  caption: home.thinkersCaption[lang],
                  position: "center 30%",
                },
              ]}
            />
            <div
              className="rise absolute bottom-0 -left-3 w-[30%] overflow-hidden rounded-2xl border-[5px] border-paper shadow-xl sm:-left-10 lg:-left-14"
              style={{ "--d": 4 } as React.CSSProperties}
            >
              <div className="relative aspect-square">
                <Image
                  src="/images/gallery/hill-village-child.jpeg"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 14rem, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
            <SinceStamp
              text={home.stamp[lang]}
              className="rise absolute -top-12 -right-3 size-24 sm:-right-5 md:size-28 min-[1360px]:-right-8"
            />
          </div>
        </div>

        {/* Places ticker pinned to the bottom of the first screen */}
        <Marquee
          items={home.marquee.map((m) => m[lang])}
          className="relative z-10 border-y border-white/10 bg-brand py-3.5 font-display text-base text-white/90 italic md:py-4 md:text-xl in-data-[lang=ta]:not-italic"
        />
      </section>

      {/* ───────────── Who we are ───────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div className="reveal">
            <Eyebrow>{home.storyTitle[lang]}</Eyebrow>
            <p className="mt-6 font-display text-3xl leading-snug font-medium text-balance text-navy md:text-[2.4rem] in-data-[lang=ta]:text-2xl in-data-[lang=ta]:md:text-3xl">
              “{home.quote[lang]}”
            </p>
            <p className="mt-4 text-sm tracking-[0.2em] text-muted-foreground uppercase">
              — {home.quoteBy[lang]}
            </p>
          </div>
          <div className="reveal">
            <p
              className={
                "text-lg leading-relaxed text-foreground/80 md:text-xl" +
                (lang === "en"
                  ? " first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-gold"
                  : "")
              }
            >
              {home.storyBody[lang]}
            </p>
            <Link
              href="/about"
              className="group mt-6 inline-flex items-center gap-2 font-medium text-navy underline decoration-gold decoration-2 underline-offset-8 hover:decoration-navy"
            >
              {ui.readOurStory[lang]}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </div>

        <ol className="mt-16 grid gap-px overflow-hidden rounded-3xl bg-border ring-1 ring-border md:mt-20 md:grid-cols-3">
          {home.pillars.map((p, i) => (
            <li key={p.title.en} className="reveal bg-card p-7 md:p-9">
              <span className="font-display text-sm font-semibold tracking-widest text-gold">
                0{i + 1}
              </span>
              <h3 className="mt-3 font-display text-2xl font-semibold text-navy in-data-[lang=ta]:text-xl">
                {p.title[lang]}
              </h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{p.body[lang]}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ───────────── What we do: editorial list ───────────── */}
      <section className="relative isolate overflow-hidden bg-brand py-20 text-brand-foreground md:py-28">
        <KolamPattern id="kolam-work" className="-z-10 text-white/[0.05]" />
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>{home.workTitle[lang]}</Eyebrow>
              <h2 className="mt-4 font-display text-4xl font-semibold text-balance md:text-5xl in-data-[lang=ta]:text-3xl">
                {home.workLead[lang]}
              </h2>
            </div>
            <Link
              href="/our-work"
              className="inline-flex items-center gap-2 text-sm text-gold hover:underline"
            >
              {ui.seeOurWork[lang]}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <ul className="mt-14 border-t border-white/15">
            {workAreas.map((w, i) => (
              <li key={w.id} className="reveal border-b border-white/15">
                <Link
                  href={`/our-work#${w.id}`}
                  className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 py-6 md:grid-cols-[4rem_1.1fr_1.4fr_9rem_auto] md:gap-8 md:py-8"
                >
                  <span className="font-display text-sm text-white/40 tabular-nums md:text-base">
                    0{i + 1}
                  </span>
                  <span className="flex items-center gap-4">
                    <span className="hidden size-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-gold transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-gold-foreground md:inline-flex">
                      <WorkIcon icon={w.icon} className="size-5" />
                    </span>
                    <span className="font-display text-2xl font-semibold transition-colors group-hover:text-gold md:text-3xl in-data-[lang=ta]:text-xl in-data-[lang=ta]:md:text-2xl">
                      {w.title[lang]}
                    </span>
                  </span>
                  <span className="col-span-3 col-start-2 row-start-2 text-sm leading-relaxed text-white/65 md:col-span-1 md:col-start-auto md:row-start-auto md:text-base">
                    {w.short[lang]}
                  </span>
                  <span className="relative hidden aspect-[4/3] w-full overflow-hidden rounded-xl md:block">
                    <Image
                      src={w.photo}
                      alt=""
                      fill
                      sizes="9rem"
                      className="object-cover grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
                    />
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="size-6 text-white/40 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── Graced by ───────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-24">
        <div className="reveal relative overflow-hidden rounded-3xl bg-card px-6 py-12 text-center ring-1 ring-border md:px-12">
          <KolamPattern id="kolam-graced" className="text-gold/[0.12]" />
          <div className="relative">
            <Eyebrow className="justify-center">{home.gracedTitle[lang]}</Eyebrow>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {home.graced.map((g) => (
                <li key={g.en} className="flex flex-col items-center gap-3">
                  <span aria-hidden className="size-2 rotate-45 bg-gold" />
                  <span className="font-display text-xl leading-snug font-medium text-navy md:text-2xl in-data-[lang=ta]:text-lg">
                    {g[lang]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ───────────── People's voice ───────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-20 md:px-6 md:pb-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <div className="reveal relative">
            <figure className="relative aspect-[3/2] overflow-hidden rounded-[1.75rem] shadow-2xl ring-1 shadow-brand/20 ring-black/5">
              <Image
                src="/images/gallery/meeting-delegation-2.jpeg"
                alt={home.leaderCaptionMain[lang]}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent pt-14 pr-5 pb-4 pl-5 text-sm text-white/90 sm:pl-[42%] sm:text-right">
                {home.leaderCaptionMain[lang]}
              </figcaption>
            </figure>
          </div>
          <div className="reveal">
            <Eyebrow>{home.leaderEyebrow[lang]}</Eyebrow>
            <h2 className="mt-4 font-display text-4xl leading-tight font-semibold text-balance text-navy md:text-5xl in-data-[lang=ta]:text-2xl in-data-[lang=ta]:md:text-3xl">
              {home.leaderTitle[lang]}
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-foreground/80">
              {home.leaderBody[lang]}
            </p>
            <Link
              href="/gallery"
              className="group mt-6 inline-flex items-center gap-2 font-medium text-navy underline decoration-gold decoration-2 underline-offset-8 hover:decoration-navy"
            >
              {ui.viewGallery[lang]}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────────── From the field ───────────── */}
      <section className="pb-20 md:pb-28">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>{home.galleryTitle[lang]}</Eyebrow>
              <h2 className="mt-4 font-display text-4xl font-semibold text-navy md:text-5xl in-data-[lang=ta]:text-3xl">
                {lang === "ta" ? "மக்களிடையே எங்கள் பணி" : "Our work among the people"}
              </h2>
            </div>
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/gallery">
                {ui.viewGallery[lang]}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
          <ul className="mt-10 grid auto-rows-[10rem] grid-cols-2 gap-3 md:auto-rows-[13rem] md:grid-cols-4 md:gap-4">
            {homeGallery.map((p, i) => (
              <li
                key={p.src}
                className={
                  "reveal group relative overflow-hidden rounded-2xl bg-muted " +
                  (i === 0 ? "col-span-2 row-span-2 " : "") +
                  (i === 3 ? "md:col-span-2" : "")
                }
              >
                <Link href="/gallery" className="block size-full" aria-label={p.caption[lang]}>
                  <Image
                    src={p.src}
                    alt={p.caption[lang]}
                    fill
                    sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12 text-sm leading-snug text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
                    {p.caption[lang]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactBand lang={lang} />
    </>
  );
}
