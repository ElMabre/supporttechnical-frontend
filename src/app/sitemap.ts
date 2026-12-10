import type { MetadataRoute } from "next";
import {
  fetchPublicGalleryServer,
  fetchPublicServicesServer,
  fetchPublicSiteSettingsServer,
} from "@/lib/api/public-server";
import { buildSitemapEntries } from "@/lib/public/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, services, gallery] = await Promise.all([
    fetchPublicSiteSettingsServer(),
    fetchPublicServicesServer(),
    fetchPublicGalleryServer(),
  ]);

  return buildSitemapEntries(
    process.env.NEXT_PUBLIC_SITE_URL,
    settings,
    services,
    gallery
  );
}
