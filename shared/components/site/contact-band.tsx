import { MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { home } from "@/config/company/site-content";
import { office } from "@/config/company/office";
import type { SiteLang } from "@/lib/site/lang-shared";

/** Maroon call-to-action with phone + WhatsApp. */
export function ContactBand({ lang }: { lang: SiteLang }) {
  return (
    <section className="px-4 pb-20 md:px-6 md:pb-28">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-maroon px-6 py-12 text-white md:px-14 md:py-16 dark:bg-[#4a1f1f]">
        <span aria-hidden className="absolute -top-24 -right-24 size-72 rounded-full border-[28px] border-white/5" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold text-balance md:text-4xl in-data-[lang=ta]:text-2xl in-data-[lang=ta]:md:text-3xl">
              {home.ctaTitle[lang]}
            </h2>
            <p className="mt-4 text-white/80">{home.ctaBody[lang]}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
            <Button asChild variant="on-brand-solid" size="lg" className="h-12 text-base text-maroon sm:h-12">
              <a href={`tel:+91${office.contactPhone}`}>
                <Phone aria-hidden />
                +91 {office.contactPhone}
              </a>
            </Button>
            <Button asChild variant="on-brand" size="lg" className="h-12 text-base sm:h-12">
              <a
                href={`https://wa.me/91${office.contactPhone}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle aria-hidden />
                WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
