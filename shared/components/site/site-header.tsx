"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogIn, Mail, Menu, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BrandMark } from "@/shared/components/brand/brand-mark";
import { ThemeToggle } from "@/shared/components/theme/theme-toggle";
import { LangToggle } from "@/shared/components/site/lang-toggle";
import { siteName, siteNav, ui } from "@/config/company/site-content";
import { office } from "@/config/company/office";
import type { SiteLang } from "@/lib/site/lang-shared";
import { cn } from "@/lib/utils/cn";

type Props = { lang: SiteLang; signedIn: boolean };

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ lang, signedIn }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const loginLabel = signedIn ? ui.portal[lang] : ui.login[lang];
  const loginHref = signedIn ? "/dashboard" : "/login";

  return (
    <header className="sticky top-0 z-40">
      {/* Utility strip */}
      <div className="hidden bg-brand text-brand-foreground md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-6 text-xs">
          <div className="flex items-center gap-5 text-white/80">
            <a
              href={`tel:+91${office.contactPhone}`}
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <Phone className="size-3.5 text-gold" aria-hidden />
              +91 {office.contactPhone}
            </a>
            <a
              href={`mailto:${office.contactEmail}`}
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <Mail className="size-3.5 text-gold" aria-hidden />
              {office.contactEmail}
            </a>
          </div>
          <LangToggle lang={lang} tone="dark" />
        </div>
      </div>

      {/* Main bar */}
      <div
        className={cn(
          "border-b bg-paper/90 backdrop-blur-md transition-[box-shadow,border-color] duration-300 supports-[backdrop-filter]:bg-paper/75",
          scrolled
            ? "border-border shadow-[0_10px_30px_-18px_rgb(19_32_59/0.45)]"
            : "border-transparent"
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-7xl items-center gap-4 px-4 transition-[height] duration-300 md:px-6",
            scrolled ? "h-16" : "h-16 md:h-20"
          )}
        >
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3"
            aria-label={siteName[lang]}
          >
            <BrandMark size="md" decorative priority className="size-10 md:size-12" />
            <span className="min-w-0 leading-tight">
              <span className="line-clamp-2 block font-display text-[0.95rem] leading-tight font-semibold text-navy sm:truncate sm:text-base md:text-lg">
                {siteName[lang]}
              </span>
              <span className="hidden text-[11px] tracking-[0.18em] text-gold uppercase sm:block">
                {lang === "ta" ? "2016 முதல்" : "Since 2016"}
              </span>
            </span>
          </Link>

          <nav
            aria-label="Main"
            className="ml-auto hidden items-center gap-1 lg:flex"
          >
            {siteNav.map((item) => {
              const href = item.href;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.key}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active ? "text-navy" : "text-foreground/75 hover:text-navy"
                  )}
                >
                  {item.label[lang]}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold transition-opacity",
                      active ? "opacity-100" : "opacity-0"
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5 lg:ml-2">
            {/* Desktop shows the switch in the top strip; phones/tablets get it here. */}
            <LangToggle lang={lang} className="md:hidden" />
            <ThemeToggle />
            <Button asChild variant="gold" className="hidden sm:inline-flex">
              <Link href={loginHref}>
                <LogIn aria-hidden />
                {loginLabel}
              </Link>
            </Button>

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-navy lg:hidden"
                  aria-label={ui.menu[lang]}
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(20rem,88vw)] bg-paper">
                <SheetTitle className="px-5 pt-5 font-display text-lg text-navy">
                  {siteName[lang]}
                </SheetTitle>
                <nav aria-label="Mobile" className="mt-4 flex flex-col px-3">
                  {siteNav.map((item) => {
                    const href = item.href;
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.key}
                        href={href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "rounded-lg border-l-2 px-3 py-3 text-base",
                          active
                            ? "border-gold bg-muted font-semibold text-navy"
                            : "border-transparent text-foreground/80 hover:bg-muted"
                        )}
                      >
                        {item.label[lang]}
                      </Link>
                    );
                  })}
                </nav>
                <div className="mt-auto space-y-4 border-t border-border p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  <Button asChild variant="gold" size="lg" className="w-full">
                    <Link href={loginHref} onClick={() => setOpen(false)}>
                      <LogIn aria-hidden />
                      {loginLabel}
                    </Link>
                  </Button>
                  <a
                    href={`tel:+91${office.contactPhone}`}
                    className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
                  >
                    <Phone className="size-4 text-gold" aria-hidden />
                    +91 {office.contactPhone}
                  </a>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
