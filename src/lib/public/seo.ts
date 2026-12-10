import type { MetadataRoute } from "next";
import type {
  PublicGalleryCaseDto,
  PublicServiceDto,
  PublicSiteSettingsDto,
} from "../api/types.ts";

export const DEFAULT_PORTFOLIO_URL = "https://portafolio.supporttechnical.cl/";

export function normalizeSiteUrl(rawUrl?: string): string {
  const fallback = "https://supporttechnical.cl";
  const value = (rawUrl || fallback).trim();
  return value.replace(/\/+$/, "") || fallback;
}

export function buildRobotsConfig(rawSiteUrl?: string): MetadataRoute.Robots {
  const baseUrl = normalizeSiteUrl(rawSiteUrl);
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/portafolio-wip", "/portafolio-wip/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

export function buildSitemapEntries(
  rawSiteUrl: string | undefined,
  settings: PublicSiteSettingsDto,
  services: PublicServiceDto[],
  gallery: PublicGalleryCaseDto[]
): MetadataRoute.Sitemap {
  const baseUrl = normalizeSiteUrl(rawSiteUrl);
  const siteUpdated = new Date(settings.updatedAt);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: siteUpdated,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/servicios`,
      lastModified: siteUpdated,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/galeria`,
      lastModified: siteUpdated,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/solicitar-revision`,
      lastModified: siteUpdated,
      changeFrequency: "monthly",
      priority: 0.9,
    },
  ];

  const serviceRoutes: MetadataRoute.Sitemap = services.map((service) => ({
    url: `${baseUrl}/servicios/${service.slug}`,
    lastModified: siteUpdated,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const galleryRoutes: MetadataRoute.Sitemap = gallery.map((item) => ({
    url: `${baseUrl}/galeria/${item.slug}`,
    lastModified: item.publishedAt ? new Date(item.publishedAt) : siteUpdated,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...serviceRoutes, ...galleryRoutes];
}
