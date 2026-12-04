import type { Metadata } from "next";
import { HomeSections } from "@/components/public/home-sections";
import { apiClient } from "@/lib/api/client";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await apiClient.public.getSiteSettings();
  return {
    title: `${settings.businessName} — Mantención y Reparación de PCs, Notebooks y Consolas`,
    description: settings.heroSubtitle,
    openGraph: {
      title: `${settings.businessName} — Servicio Técnico Especializado`,
      description: settings.heroSubtitle,
      type: "website",
      locale: "es_CL",
    },
  };
}

export default async function HomePage() {
  const [siteSettings, services, gallery] = await Promise.all([
    apiClient.public.getSiteSettings(),
    apiClient.public.getServices(),
    apiClient.public.getGallery(),
  ]);

  return (
    <HomeSections
      initialSettings={siteSettings}
      initialServices={services}
      initialGallery={gallery}
    />
  );
}
