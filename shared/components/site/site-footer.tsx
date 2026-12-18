import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { BrandMark } from "@/shared/components/brand/brand-mark";
import { footerBlurb, home, siteName, siteNav, ui } from "@/config/company/site-content";
import { KolamPattern } from "@/shared/components/site/decor";
import { legalPages } from "@/config/company/legal";
import { office } from "@/config/company/office";
import type { SiteLang } from "@/lib/site/lang-shared";

export function SiteFooter({ lang }: { lang: SiteLang }) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative isolate mt-auto overflow-hidden bg-brand text-brand-foreground">
      <KolamPattern id="kolam-footer" className="-z-10 text-white/[0.04]" />
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold/60 to-maroon" />
      <div className="mx-auto max-w-7xl px-4 pt-16 md:px-6">
        <p className="max-w-4xl font-display text-3xl leading-tight font-medium text-balance text-white md:text-5xl in-data-[lang=ta]:text-2xl in-data-[lang=ta]:md:text-3xl">
          “{home.quote[lang]}”
        </p>
        <div aria-hidden className="mt-10 h-px bg-gradient-to-r from-gold/60 via-white/15 to-transparent" />
      </div>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-12 md:px-6">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <BrandMark size="md" decorative />
            <p className="font-display text-xl font-semibold">{siteName[lang]}</p>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
            {footerBlurb[lang]}
          </p>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
            {ui.quickLinks[lang]}
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {siteNav.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="text-white/80 hover:text-white">
                  {item.label[lang]}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
            {ui.reachUs[lang]}
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-white/80">
            <li>
              <a href={`tel:+91${office.contactPhone}`} className="inline-flex items-center gap-2 hover:text-white">
                <Phone className="size-4 text-gold" aria-hidden />
                +91 {office.contactPhone}
              </a>
            </li>
            <li>
              <a href={`mailto:${office.contactEmail}`} className="inline-flex items-center gap-2 break-all hover:text-white">
                <Mail className="size-4 shrink-0 text-gold" aria-hidden />
                {office.contactEmail}
              </a>
            </li>
            <li className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <span>{office.addressLines.join(", ")}</span>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
            {ui.policies[lang]}
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {legalPages.map((p) => (
              <li key={p.slug}>
                <Link href={`/legal/${p.slug}`} className="text-white/80 hover:text-white">
                  {p.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/login" className="text-gold hover:underline">
                {ui.staffLogin[lang]}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/60 md:px-6">
          © {year} {siteName[lang]}. {ui.rights[lang]}
        </p>
      </div>
    </footer>
  );
}
