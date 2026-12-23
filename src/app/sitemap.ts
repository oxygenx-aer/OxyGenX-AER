import type { MetadataRoute } from "next";
import { SITE_LAST_MODIFIED, getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  return [
    {
      url: `${siteUrl}/`,
      lastModified: new Date(SITE_LAST_MODIFIED),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
