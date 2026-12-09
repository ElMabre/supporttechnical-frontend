import type { Metadata } from "next";
import { HomeSections } from "@/components/public/home-sections";
import { apiClient } from "@/lib/api/client";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await apiClient.public.getSiteSettings();
  const brandTitle = settings.businessName.trim() || "SupportTechnical";
  return {
    title: { absolute: brandTitle },
    description: settings.heroSubtitle,
    openGraph: {
      title: brandTitle,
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
