import type { MetadataRoute } from "next";
import { apiClient } from "@/lib/api/client";
import { buildSitemapEntries } from "@/lib/public/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, services, gallery] = await Promise.all([
    apiClient.public.getSiteSettings(),
    apiClient.public.getServices(),
    apiClient.public.getGallery(),
  ]);

  return buildSitemapEntries(
    process.env.NEXT_PUBLIC_SITE_URL,
    settings,
    services,
    gallery
  );
}
