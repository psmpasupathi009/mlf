import Link from "next/link";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { home, ui } from "@/config/company/site-content";
import { office } from "@/config/company/office";
import { KolamPattern } from "@/shared/components/site/decor";
import type { SiteLang } from "@/lib/site/lang-shared";

/** Maroon call-to-action with phone + WhatsApp. */
export function ContactBand({ lang }: { lang: SiteLang }) {
  return (
    <section className="px-4 pb-20 md:px-6 md:pb-28">
      <div className="reveal relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-maroon px-6 py-14 text-white md:px-16 md:py-20 dark:bg-[#4a1f1f]">
        <KolamPattern id="kolam-cta" className="-z-10 text-white/[0.07]" />
        <div
          aria-hidden
          className="absolute -right-24 -bottom-40 -z-10 size-[28rem] rounded-full bg-gold/25 blur-3xl"
        />
        <div className="grid items-center gap-10 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="font-display text-3xl leading-tight font-semibold text-balance md:text-5xl in-data-[lang=ta]:text-2xl in-data-[lang=ta]:md:text-4xl">
              {home.ctaTitle[lang]}
            </h2>
            <p className="mt-5 max-w-xl text-lg text-white/80">{home.ctaBody[lang]}</p>
          </div>
          <div className="flex flex-col gap-3">
            <a
              href={`tel:+91${office.contactPhone}`}
              className="group flex items-center justify-between gap-4 rounded-2xl bg-white px-6 py-4 text-maroon shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <span className="flex items-center gap-3">
                <Phone className="size-5" aria-hidden />
                <span className="font-display text-xl font-semibold tabular-nums">
                  +91 {office.contactPhone}
                </span>
              </span>
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </a>
            <a
              href={`https://wa.me/91${office.contactPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-white/25 px-6 py-4 transition-colors hover:bg-white/10"
            >
              <span className="flex items-center gap-3">
                <MessageCircle className="size-5" aria-hidden />
                <span className="font-medium">WhatsApp</span>
              </span>
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </a>
            <Link
              href="/contact"
              className="mt-1 text-center text-sm text-white/70 underline-offset-4 hover:text-white hover:underline"
            >
              {ui.contactUs[lang]} →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
