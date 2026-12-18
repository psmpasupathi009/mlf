import type { Metadata } from "next";
import { Info, Phone } from "lucide-react";
import { PageHero } from "@/shared/components/site/page-parts";
import { ContactBand } from "@/shared/components/site/contact-band";
import { RightsList } from "@/features/know-your-rights/components/rights-list";
import { rights } from "@/config/company/site-content";
import { getSiteLang } from "@/lib/site/lang";

export const metadata: Metadata = {
  title: "Know Your Rights",
  description:
    "Simple explanations of free legal aid, rights on arrest, police complaints, women’s rights, tribal and forest rights, loan recovery harassment, consumer rights and RTI.",
  alternates: { canonical: "/know-your-rights" },
};

export default async function KnowYourRightsPage() {
  const lang = await getSiteLang();

  return (
    <>
      <PageHero
        eyebrow={lang === "ta" ? "சட்ட விழிப்புணர்வு" : "Legal awareness"}
        title={rights.title[lang]}
        lead={rights.lead[lang]}
        image="/images/gallery/college-talk-kaamadhenu.jpeg"
        imageAlt=""
      />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-6 md:py-20 lg:grid-cols-[1fr_20rem]">
        <div>
          <nav aria-label={rights.title[lang]} className="mb-6 flex flex-wrap gap-2">
            {rights.topics.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                className="rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-foreground/80 transition-colors hover:border-gold hover:text-navy"
              >
                {t.title[lang]}
              </a>
            ))}
          </nav>
          <p className="mb-8 flex gap-3 rounded-xl bg-gold/10 p-4 text-sm leading-relaxed text-foreground/85 ring-1 ring-gold/30">
            <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-gold" />
            {rights.disclaimer[lang]}
          </p>
          <RightsList topics={rights.topics} lang={lang} />
        </div>

        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl bg-brand p-6 text-brand-foreground">
            <h2 className="font-display text-lg font-semibold">
              {rights.helplinesTitle[lang]}
            </h2>
            <ul className="mt-5 divide-y divide-white/10">
              {rights.helplines.map((h) => (
                <li key={h.number}>
                  <a
                    href={`tel:${h.number}`}
                    className="flex items-center justify-between gap-3 py-3 hover:text-gold"
                  >
                    <span className="text-sm text-white/80">{h.label[lang]}</span>
                    <span className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-gold tabular-nums">
                      <Phone aria-hidden className="size-3.5" />
                      {h.number}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <ContactBand lang={lang} />
    </>
  );
}
