import type { Metadata } from "next";
import { PageHero } from "@/shared/components/site/page-parts";
import { GalleryGrid } from "@/shared/components/site/gallery-grid";
import { gallery, home, siteNav } from "@/config/company/site-content";
import { getSiteLang } from "@/lib/site/lang";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Photos from Manitham Law Foundation’s legal aid camps, village and tribal outreach, awareness programmes and events.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const lang = await getSiteLang();
  const label = siteNav.find((n) => n.key === "gallery")!.label;

  return (
    <>
      <PageHero
        eyebrow={home.galleryTitle[lang]}
        title={label[lang]}
        lead={
          lang === "ta"
            ? "எங்கள் முகாம்கள், கிராமச் சந்திப்புகள், விழிப்புணர்வு நிகழ்ச்சிகளின் தருணங்கள்."
            : "Moments from our camps, village visits, awareness programmes and events."
        }
        image="/images/gallery/night-village-meeting.jpeg"
        imageAlt=""
      />
      <div className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
        <GalleryGrid items={gallery} lang={lang} />
      </div>
    </>
  );
}
