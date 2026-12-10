import type { Metadata } from "next";
import { HomeSections } from "@/components/public/home-sections";
import {
  fetchPublicGalleryServer,
  fetchPublicServicesServer,
  fetchPublicSiteSettingsServer,
} from "@/lib/api/public-server";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchPublicSiteSettingsServer();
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
    fetchPublicSiteSettingsServer(),
    fetchPublicServicesServer(),
    fetchPublicGalleryServer(),
  ]);

  return (
    <HomeSections
      initialSettings={siteSettings}
      initialServices={services}
      initialGallery={gallery}
    />
  );
}
