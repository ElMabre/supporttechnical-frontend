import type { Metadata } from "next";
import { ServicesCatalog } from "@/components/public/services-catalog";
import {
  fetchPublicServicesServer,
  fetchPublicSiteSettingsServer,
} from "@/lib/api/public-server";

export const metadata: Metadata = {
  title: "Servicios Técnicos",
  description:
    "Catálogo de mantención preventiva, diagnóstico, upgrades y reparación de PCs, notebooks y consolas en SupportTechnical.",
};

export default async function ServicesPage() {
  const [services, settings] = await Promise.all([
    fetchPublicServicesServer(),
    fetchPublicSiteSettingsServer(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
      <header className="mb-8 space-y-2">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Catálogo de Servicios
        </p>
        <h1 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-brand-slate sm:text-4xl">
          Servicios técnicos para PCs, notebooks y consolas
        </h1>
        <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
          Filtra por tipo de equipo, revisa en qué consiste cada intervención y
          consulta directo por WhatsApp o solicita una revisión con diagnóstico
          transparente.
        </p>
      </header>

      <ServicesCatalog initialServices={services} initialSettings={settings} />
    </div>
  );
}
