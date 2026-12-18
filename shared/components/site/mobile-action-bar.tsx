import { MessageCircle, Phone } from "lucide-react";
import { contact } from "@/config/company/site-content";
import { office } from "@/config/company/office";
import type { SiteLang } from "@/lib/site/lang-shared";

/** Thumb-reach Call / WhatsApp bar on phones. */
export function MobileActionBar({ lang }: { lang: SiteLang }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-paper/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur md:hidden">
      <div className="grid grid-cols-2 gap-2">
        <a
          href={`tel:+91${office.contactPhone}`}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand font-medium text-brand-foreground active:scale-[0.98]"
        >
          <Phone className="size-4 text-gold" aria-hidden />
          {contact.phone[lang]}
        </a>
        <a
          href={`https://wa.me/91${office.contactPhone}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1f8f4e] font-medium text-white active:scale-[0.98]"
        >
          <MessageCircle className="size-4" aria-hidden />
          {contact.whatsapp[lang]}
        </a>
      </div>
    </div>
  );
}
