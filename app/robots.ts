import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/company/site-content";

/** Public website pages are indexable; the office portal stays out of search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/$",
        "/about",
        "/our-work",
        "/know-your-rights",
        "/gallery",
        "/contact",
        "/legal/",
        "/images/gallery/",
        "/images/mlf-logo-en.jpeg",
        "/_next/",
      ],
      disallow: "/",
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
