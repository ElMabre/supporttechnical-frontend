import type { Metadata } from "next";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { BrandLogo, formatBrandDomain } from "@/components/shared/brand-logo";
import { WorkingTechIllustration } from "@/components/standalone/working-tech-illustration";
import { fetchPublicSiteSettingsServer } from "@/lib/api/public-server";
import { buildWhatsAppUrl } from "@/lib/formatters/whatsapp";

export const metadata: Metadata = {
  title: { absolute: "Portafolio en construcción | SupportTechnical" },
  description:
    "Estamos preparando el portafolio de proyectos de desarrollo web, cloud y software de SupportTechnical.",
  robots: {
    index: false,
    follow: false,
  },
};

const MAIN_SITE_URL = "https://supporttechnical.cl";

export default async function PortafolioWipPage() {
  const settings = await fetchPublicSiteSettingsServer();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );
  const brandDomain = formatBrandDomain(settings.businessName);

  return (
    <div className="flex flex-1 flex-col">
      {/* Cabecera minimalista standalone */}
      <header className="border-b border-slate-800/80">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href={MAIN_SITE_URL}
            aria-label={`Volver a ${brandDomain}`}
            className="inline-flex min-h-11 items-center rounded-md transition-opacity duration-150 hover:opacity-90"
          >
            <BrandLogo
              businessName={settings.businessName}
              logoUrl="/brand/logo-st-dark.png"
              surface="dark"
              size="sm"
            />
          </a>

          <span className="truncate font-mono text-xs text-slate-400">
            portafolio.supporttechnical.cl
          </span>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Ilustración primero en móvil para impacto inmediato, derecha en desktop */}
          <div className="order-1 lg:order-2 lg:col-span-6">
            <WorkingTechIllustration />
          </div>

          {/* Copy humano, directo y botones */}
          <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1 lg:col-span-6">
            <div className="space-y-4">
              <p className="font-mono text-xs font-medium tracking-[0.12em] text-[#3898FF] uppercase">
                Trabajando en los proyectos
              </p>

              <h1 className="font-heading text-3xl leading-[1.12] font-bold tracking-[-0.025em] text-white sm:text-4xl lg:text-[2.65rem]">
                Portafolio en construcción
              </h1>

              <p className="max-w-[48ch] text-base leading-relaxed text-slate-300 sm:text-lg">
                Pronto estarán publicados acá los proyectos de desarrollo web,
                cloud y software. Mientras termino de prepararlos, puedes volver
                al sitio principal o escribirme directo por WhatsApp.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href={MAIN_SITE_URL}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0066E0] px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#0052B8] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[#3898FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120] sm:w-auto"
              >
                <ArrowLeftIcon size={17} weight="bold" aria-hidden="true" />
                <span>Volver a supporttechnical.cl</span>
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-5 text-sm font-semibold text-slate-100 transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] hover:border-emerald-500/70 hover:bg-emerald-950/40 hover:text-white active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120] sm:w-auto"
              >
                <WhatsappBrandIcon className="size-4 text-emerald-400" />
                <span>Contactar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Pie mínimo independiente */}
      <footer className="border-t border-slate-800/70">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 {brandDomain}</p>
          <a
            href={MAIN_SITE_URL}
            className="w-fit font-mono text-slate-300 underline-offset-4 transition-colors hover:text-[#3898FF] hover:underline"
          >
            supporttechnical.cl
          </a>
        </div>
      </footer>
    </div>
  );
}
