import type { MetadataRoute } from "next";
import { SITE_PATHS, siteUrl } from "@/config/company/site-content";
import { legalPages } from "@/config/company/legal";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = SITE_PATHS.map((path) => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));
  const legal = legalPages.map((p) => ({
    url: `${siteUrl}/legal/${p.slug}`,
    changeFrequency: "yearly" as const,
    priority: 0.3,
  }));
  return [...pages, ...legal];
}
