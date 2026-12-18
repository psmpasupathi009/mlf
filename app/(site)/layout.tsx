import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  Fraunces,
  Instrument_Sans,
  Mukta_Malar,
  Noto_Serif_Tamil,
} from "next/font/google";
import { SiteHeader } from "@/shared/components/site/site-header";
import { SiteFooter } from "@/shared/components/site/site-footer";
import { MobileActionBar } from "@/shared/components/site/mobile-action-bar";
import { siteUrl } from "@/config/company/site-content";
import { ACCESS_COOKIE } from "@/lib/auth/cookie-names";
import { getSiteLang } from "@/lib/site/lang";
import { cn } from "@/lib/utils/cn";

const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

const siteSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-site-sans",
  display: "swap",
});

const tamilSans = Mukta_Malar({
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil-sans",
  display: "swap",
});

const tamilSerif = Noto_Serif_Tamil({
  subsets: ["tamil"],
  weight: ["500", "600", "700"],
  variable: "--font-tamil-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Manitham Law Foundation — justice for the common people",
    template: "%s | Manitham Law Foundation",
  },
  description:
    "Manitham Law Foundation (est. 2016) brings free legal aid camps, legal awareness and support to ordinary and underprivileged people in Erode District, Tamil Nadu.",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Manitham Law Foundation",
    locale: "en_IN",
    images: [{ url: "/images/gallery/tribal-camp-asanur-2022.jpeg", width: 1600, height: 1200 }],
  },
};

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = await getSiteLang();
  const signedIn = Boolean((await cookies()).get(ACCESS_COOKIE)?.value);

  return (
    <div
      lang={lang}
      data-lang={lang}
      className={cn(
        fraunces.variable,
        siteSans.variable,
        tamilSans.variable,
        tamilSerif.variable,
        "site site-grain flex min-h-dvh flex-col bg-paper pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-foreground md:pb-0"
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-gold focus:px-4 focus:py-2 focus:text-gold-foreground"
      >
        {lang === "ta" ? "உள்ளடக்கத்திற்குச் செல்ல" : "Skip to content"}
      </a>
      <SiteHeader lang={lang} signedIn={signedIn} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter lang={lang} />
      <MobileActionBar lang={lang} />
    </div>
  );
}
