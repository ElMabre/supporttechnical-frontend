import type { Metadata } from "next";
import {
  ArrowLeftIcon,
  CheckIcon,
  TerminalWindowIcon,
} from "@phosphor-icons/react/dist/ssr";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { BrandLogo, formatBrandDomain } from "@/components/shared/brand-logo";
import { fetchPublicSiteSettingsServer } from "@/lib/api/public-server";
import { buildWhatsAppUrl } from "@/lib/formatters/whatsapp";

export const metadata: Metadata = {
  title: { absolute: "Portafolio en construcción | SupportTechnical" },
  description:
    "Estamos preparando el portafolio de proyectos de desarrollo web, arquitectura cloud e ingeniería de software de SupportTechnical.",
  robots: {
    index: false,
    follow: false,
  },
};

const MAIN_SITE_URL = "https://supporttechnical.cl";

const PORTFOLIO_PILLARS = [
  "Desarrollo Web",
  "Arquitectura Cloud",
  "Ingeniería de Software",
] as const;

const BUILD_STAGES = [
  {
    scope: "web/frontend",
    detail: "Next.js · TypeScript · UI Systems",
    state: "done",
  },
  {
    scope: "cloud/infra",
    detail: "Contenedores · PostgreSQL · CI/CD",
    state: "done",
  },
  {
    scope: "casos/proyectos",
    detail: "Documentando arquitectura y demos",
    state: "active",
  },
  {
    scope: "release/public",
    detail: "Publicación en portafolio.supporttechnical.cl",
    state: "pending",
  },
] as const;

export default async function PortafolioWipPage() {
  const settings = await fetchPublicSiteSettingsServer();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );
  const brandDomain = formatBrandDomain(settings.businessName);

  return (
    <div className="relative flex flex-1 flex-col overflow-x-clip">
      {/* Fondo técnico sutil con grilla geométrica y acento azul eléctrico */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
      >
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:28px_28px] opacity-45 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_40%,transparent_100%)]" />
        <div className="absolute top-0 left-1/2 h-px w-full max-w-4xl -translate-x-1/2 bg-gradient-to-r from-transparent via-[#3898FF]/45 to-transparent" />
        <div className="absolute -top-24 left-1/2 h-72 w-[38rem] -translate-x-1/2 rounded-full bg-[#0F80F7]/10 blur-3xl" />
      </div>

      {/* Cabecera minimalista standalone */}
      <header className="relative z-10 border-b border-slate-800/80">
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

          <span className="truncate font-mono text-xs font-medium tracking-tight text-slate-400">
            portafolio.supporttechnical.cl
          </span>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Columna izquierda: Mensaje y acciones */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2.5 rounded-md border border-slate-800 bg-[#0F172A] px-3 py-1.5 font-mono text-xs font-medium text-slate-300">
              <span
                aria-hidden="true"
                className="wip-status-dot size-2 rounded-full bg-[#3898FF]"
              />
              <span>En construcción · Compilando proyectos</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-heading text-3xl leading-[1.1] font-bold tracking-[-0.025em] text-white sm:text-4xl lg:text-[2.75rem]">
                Portafolio en construcción
              </h1>
              <p className="max-w-[54ch] text-base leading-relaxed text-slate-300 sm:text-lg">
                Estamos trabajando en la publicación de los proyectos de
                desarrollo web, infraestructura cloud y software a medida. Muy
                pronto podrás explorar arquitectura, repositorios y casos
                técnicos directamente aquí.
              </p>
            </div>

            <p className="font-mono text-xs font-medium tracking-[0.04em] text-slate-400 sm:text-[13px]">
              {PORTFOLIO_PILLARS.map((pillar, index) => (
                <span key={pillar}>
                  {index > 0 ? (
                    <span
                      aria-hidden="true"
                      className="mx-2 text-[#3898FF]/70 select-none"
                    >
                      ·
                    </span>
                  ) : null}
                  {pillar}
                </span>
              ))}
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href={MAIN_SITE_URL}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0066E0] px-5 text-sm font-semibold text-white shadow-xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#0052B8] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[#3898FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120] sm:w-auto"
              >
                <ArrowLeftIcon size={17} weight="bold" aria-hidden="true" />
                <span>Volver a supporttechnical.cl</span>
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-950/35 px-5 text-sm font-semibold text-emerald-100 transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] hover:border-emerald-400/75 hover:bg-emerald-950/60 hover:text-white active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120] sm:w-auto"
              >
                <WhatsappBrandIcon className="size-4 text-emerald-400" />
                <span>Contactar por WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Columna derecha: Tarjeta técnica tipo terminal / build animado */}
          <div className="min-w-0 lg:col-span-5">
            <section
              aria-label="Estado de preparación del portafolio"
              className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] shadow-[0_20px_48px_rgba(2,6,23,0.55)]"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#3898FF]/60 to-transparent"
              />

              {/* Barra superior del terminal */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <TerminalWindowIcon
                    size={16}
                    className="shrink-0 text-[#3898FF]"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-medium text-slate-200">
                    portfolio-build
                  </span>
                </div>
                <span className="rounded border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-400">
                  main
                </span>
              </div>

              {/* Esquema vectorial animado de pipeline técnico */}
              <div className="border-b border-slate-800/80 bg-[#0B1120]/60 px-4 py-4">
                <svg
                  viewBox="0 0 360 64"
                  role="img"
                  aria-label="Flujo de publicación: Web, Cloud y Software"
                  className="h-auto w-full"
                >
                  {/* Líneas base */}
                  <line
                    x1="56"
                    y1="26"
                    x2="180"
                    y2="26"
                    stroke="#1E293B"
                    strokeWidth="2"
                  />
                  <line
                    x1="180"
                    y1="26"
                    x2="304"
                    y2="26"
                    stroke="#1E293B"
                    strokeWidth="2"
                  />

                  {/* Líneas de flujo animado */}
                  <line
                    x1="56"
                    y1="26"
                    x2="180"
                    y2="26"
                    stroke="#3898FF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="wip-signal-line"
                  />
                  <line
                    x1="180"
                    y1="26"
                    x2="304"
                    y2="26"
                    stroke="#3898FF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="wip-signal-line"
                  />

                  {/* Nodo 1: Web */}
                  <circle
                    cx="56"
                    cy="26"
                    r="11"
                    fill="#0F172A"
                    stroke="#34D399"
                    strokeWidth="2"
                  />
                  <circle cx="56" cy="26" r="3.5" fill="#34D399" />
                  <text
                    x="56"
                    y="54"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    WEB
                  </text>

                  {/* Nodo 2: Cloud */}
                  <circle
                    cx="180"
                    cy="26"
                    r="11"
                    fill="#0F172A"
                    stroke="#3898FF"
                    strokeWidth="2"
                  />
                  <circle
                    cx="180"
                    cy="26"
                    r="4"
                    fill="#3898FF"
                    className="wip-status-dot"
                  />
                  <text
                    x="180"
                    y="54"
                    textAnchor="middle"
                    fill="#E2E8F0"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    CLOUD
                  </text>

                  {/* Nodo 3: Software */}
                  <circle
                    cx="304"
                    cy="26"
                    r="11"
                    fill="#0F172A"
                    stroke="#475569"
                    strokeWidth="2"
                  />
                  <circle cx="304" cy="26" r="3.5" fill="#64748B" />
                  <text
                    x="304"
                    y="54"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    SOFTWARE
                  </text>
                </svg>
              </div>

              {/* Etapas del build */}
              <div className="space-y-3 p-4 font-mono text-xs sm:p-5">
                <ul className="space-y-2.5">
                  {BUILD_STAGES.map((stage) => (
                    <li
                      key={stage.scope}
                      className="flex items-start gap-2.5 leading-relaxed"
                    >
                      {stage.state === "done" ? (
                        <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-emerald-500/15 text-emerald-400">
                          <CheckIcon
                            size={11}
                            weight="bold"
                            aria-hidden="true"
                          />
                        </span>
                      ) : stage.state === "active" ? (
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-[#3898FF]/15 font-bold text-[#3898FF]"
                        >
                          &gt;
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-slate-800 text-slate-500"
                        >
                          ·
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p
                          className={
                            stage.state === "active"
                              ? "font-medium text-white"
                              : stage.state === "done"
                                ? "text-slate-200"
                                : "text-slate-500"
                          }
                        >
                          {stage.scope}
                          {stage.state === "active" ? (
                            <span
                              aria-hidden="true"
                              className="wip-caret ml-1 inline-block h-3.5 w-1.5 translate-y-0.5 bg-[#3898FF]"
                            />
                          ) : null}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {stage.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Indicador geométrico de progreso fluido */}
                <div className="space-y-2 border-t border-slate-800/90 pt-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Pipeline de publicación</span>
                    <span className="font-medium text-[#3898FF]">En progreso</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Preparación del portafolio en progreso"
                    aria-valuetext="En progreso"
                    className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
                  >
                    <div className="wip-progress-beam h-full w-2/5 rounded-full bg-gradient-to-r from-[#0066E0] via-[#3898FF] to-[#0F80F7]" />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Pie mínimo independiente */}
      <footer className="relative z-10 border-t border-slate-800/70">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 {brandDomain} · Ingeniería y Desarrollo de Software</p>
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
