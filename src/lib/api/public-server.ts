import { cacheLife } from "next/cache";
import { API_MODE, apiClient } from "./client";
import { mockApi } from "./mock-store";
import {
  ApiError,
  type PublicGalleryCaseDto,
  type PublicServiceDto,
  type PublicSiteSettingsDto,
} from "./types";

/**
 * Lecturas públicas para Server Components, `generateStaticParams` y `sitemap.ts`.
 * Usan `"use cache"` (Next.js 16.5 Cache Components) para permitir prerenderizado/PPR
 * y degradan limpiamente al seed determinista si el backend no está levantado
 * durante `next build` (error de red), preservando intactos los errores HTTP reales (ej. 404).
 */
async function withOfflineFallback<T>(
  primary: () => Promise<T>,
  fallback: () => Promise<T>
): Promise<T> {
  if (API_MODE !== "http") {
    return primary();
  }
  try {
    return await primary();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    return fallback();
  }
}

export async function fetchPublicSiteSettingsServer(): Promise<PublicSiteSettingsDto> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  return withOfflineFallback(
    () => apiClient.public.getSiteSettings(),
    () => mockApi.public.getSiteSettings()
  );
}

export async function fetchPublicServicesServer(): Promise<PublicServiceDto[]> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  return withOfflineFallback(
    () => apiClient.public.getServices(),
    () => mockApi.public.getServices()
  );
}

export async function fetchPublicServiceBySlugServer(
  slug: string
): Promise<PublicServiceDto | null> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  try {
    return await withOfflineFallback(
      () => apiClient.public.getServiceBySlug(slug),
      () => mockApi.public.getServiceBySlug(slug)
    );
  } catch {
    return null;
  }
}

export async function fetchPublicGalleryServer(): Promise<PublicGalleryCaseDto[]> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  return withOfflineFallback(
    () => apiClient.public.getGallery(),
    () => mockApi.public.getGallery()
  );
}

export async function fetchPublicGalleryBySlugServer(
  slug: string
): Promise<PublicGalleryCaseDto | null> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  try {
    return await withOfflineFallback(
      () => apiClient.public.getGalleryBySlug(slug),
      () => mockApi.public.getGalleryBySlug(slug)
    );
  } catch {
    return null;
  }
}
