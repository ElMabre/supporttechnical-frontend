import type { Metadata } from "next";
import { GalleryCatalog } from "@/components/public/gallery-catalog";
import { fetchPublicGalleryServer } from "@/lib/api/public-server";

export const metadata: Metadata = {
  title: "Galería Antes y Después",
  description:
    "Resultados reales de mantenciones térmicas, limpiezas internas y reparaciones de PCs, notebooks y consolas en SupportTechnical.",
};

export default async function GalleryPage() {
  const cases = await fetchPublicGalleryServer();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
      <header className="mb-8 space-y-2">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Evidencia Fotográfica
        </p>
        <h1 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-brand-slate sm:text-4xl">
          Galería Antes y Después
        </h1>
        <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
          Explora intervenciones reales documentadas en taller. Cada caso es
          revisado y anonimizado manualmente antes de publicarse.
        </p>
      </header>

      <GalleryCatalog initialCases={cases} />
    </div>
  );
}
