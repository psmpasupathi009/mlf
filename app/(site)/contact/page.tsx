import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/shared/components/site/page-parts";
import { contact, home } from "@/config/company/site-content";
import { office } from "@/config/company/office";
import { getSiteLang } from "@/lib/site/lang";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Manitham Law Foundation for legal help or to request a legal aid camp. Gobichettipalayam / Nambiyur region, Erode District, Tamil Nadu.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const lang = await getSiteLang();

  const channels = [
    {
      icon: Phone,
      label: contact.phone[lang],
      value: `+91 ${office.contactPhone}`,
      href: `tel:+91${office.contactPhone}`,
    },
    {
      icon: MessageCircle,
      label: contact.whatsapp[lang],
      value: `+91 ${office.contactPhone}`,
      href: `https://wa.me/91${office.contactPhone}`,
      external: true,
    },
    {
      icon: Mail,
      label: contact.email[lang],
      value: office.contactEmail,
      href: `mailto:${office.contactEmail}`,
    },
  ];

  return (
    <>
      <PageHero
        eyebrow={home.eyebrow[lang]}
        title={contact.title[lang]}
        lead={contact.lead[lang]}
        image="/images/gallery/special-camp-panel.jpeg"
        imageAlt=""
      />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          {channels.map((c) => (
            <a
              key={c.label}
              href={c.href}
              {...(c.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="group flex items-center gap-5 rounded-2xl bg-card p-5 ring-1 ring-border transition-shadow hover:shadow-md hover:ring-gold/40 md:p-6"
            >
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-gold">
                <c.icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs tracking-[0.18em] text-muted-foreground uppercase">
                  {c.label}
                </span>
                <span className="mt-1 block font-display text-xl font-semibold break-all text-navy md:text-2xl">
                  {c.value}
                </span>
              </span>
            </a>
          ))}

          <div className="flex items-start gap-5 rounded-2xl bg-card p-5 ring-1 ring-border md:p-6">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-gold">
              <MapPin aria-hidden className="size-5" />
            </span>
            <span>
              <span className="block text-xs tracking-[0.18em] text-muted-foreground uppercase">
                {contact.office[lang]}
              </span>
              {office.addressLines.map((l) => (
                <span key={l} className="mt-1 block text-lg text-navy">
                  {l}
                </span>
              ))}
            </span>
          </div>

          <p className="text-sm text-muted-foreground">{contact.callNote[lang]}</p>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-brand p-6 text-brand-foreground md:p-8">
            <h2 className="font-display text-xl font-semibold">
              {contact.areas[lang]}
            </h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {[...office.practiceTowns, `${office.defaultDistrict} District`].map(
                (t) => (
                  <li
                    key={t}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-sm ring-1 ring-white/15"
                  >
                    {t}
                  </li>
                )
              )}
            </ul>
            <p className="mt-5 text-sm text-white/70">
              {contact.states[lang]}: {office.statesServed.join(", ")}
            </p>
          </section>

          <section className="rounded-2xl bg-card p-6 ring-1 ring-border md:p-8">
            <h2 className="font-display text-xl font-semibold text-navy">
              {contact.bring[lang]}
            </h2>
            <ul className="mt-4 space-y-3">
              {contact.bringList.map((b) => (
                <li
                  key={b.en}
                  className="relative pl-5 text-sm leading-relaxed text-foreground/85 before:absolute before:top-[0.6em] before:left-0 before:size-1.5 before:rotate-45 before:bg-gold"
                >
                  {b[lang]}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
