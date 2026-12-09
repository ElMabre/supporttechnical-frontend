"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  CameraIcon,
  CheckIcon,
  ClockIcon,
  CodeIcon,
  MapPinIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { BeforeAfterSlider } from "@/components/public/before-after-slider";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type {
  PublicGalleryCaseDto,
  PublicServiceDto,
  PublicSiteSettingsDto,
} from "@/lib/api/types";
import { EQUIPMENT_CATEGORY_LABELS } from "@/lib/domain/labels";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";

interface HomeSectionsProps {
  initialSettings: PublicSiteSettingsDto;
  initialServices: PublicServiceDto[];
  initialGallery: PublicGalleryCaseDto[];
}

const HERO_CAPABILITIES = [
  "Limpieza",
  "Pasta Térmica",
  "Upgrades SSD/RAM",
  "Retiro a domicilio",
] as const;

const SERVICE_HIGHLIGHTS_BY_SLUG: Record<string, readonly [string, string, string]> = {
  "mantencion-completa-notebook": [
    "Limpieza interna de ventiladores y disipadores",
    "Cambio de pasta térmica de alto rendimiento",
    "Verificación de temperaturas bajo carga",
  ],
  "mantencion-pc-escritorio-gamer": [
    "Limpieza integral de gabinete, fuente y CPU/GPU",
    "Renovación de pasta térmica de procesador",
    "Ordenamiento de cables y prueba térmica",
  ],
  "mantencion-consolas-ps5-xbox": [
    "Limpieza de turbina y ductos de ventilación",
    "Revisión de pasta térmica o metal líquido",
    "Reducción de ruido excesivo y apagados",
  ],
  "upgrade-ssd-y-ram": [
    "Instalación de SSD NVMe y memoria RAM",
    "Validación de compatibilidad de placa",
    "Migración o instalación limpia del sistema",
  ],
  "diagnostico-y-reparacion-hardware": [
    "Detección de fallas de encendido o pantalla azul",
    "Revisión de fuente, conectores y componentes",
    "Informe técnico claro con opciones en CLP",
  ],
  "reparacion-perifericos-y-controles": [
    "Corrección de drift en joysticks",
    "Cambio de switches en mouse mecánico",
    "Limpieza y mantención de teclados",
  ],
};

function getServiceHighlights(service: PublicServiceDto): string[] {
  const curated = SERVICE_HIGHLIGHTS_BY_SLUG[service.slug];
  if (curated) {
    return [...curated];
  }

  const parsed = service.shortDescription
    .replace(/\.$/, "")
    .split(/,\s*|\s+y\s+|\.\s+/i)
    .map((part) => part.trim())
    .filter((part) => part.length >= 6)
    .slice(0, 3)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));

  return parsed.length > 0 ? parsed : [service.shortDescription];
}

export function HomeSections({
  initialSettings,
  initialServices,
  initialGallery,
}: HomeSectionsProps) {
  const [settings, setSettings] =
    React.useState<PublicSiteSettingsDto>(initialSettings);
  const [services, setServices] =
    React.useState<PublicServiceDto[]>(initialServices);
  const [gallery, setGallery] =
    React.useState<PublicGalleryCaseDto[]>(initialGallery);

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void Promise.all([
        apiClient.public.getSiteSettings(),
        apiClient.public.getServices(),
        apiClient.public.getGallery(),
      ]).then(([nextSettings, nextServices, nextGallery]) => {
        if (!active) return;
        setSettings(nextSettings);
        setServices(nextServices);
        setGallery(nextGallery);
      });
    };

    sync();
    const unsubscribe = subscribeMockStore(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const featuredServices = React.useMemo(() => {
    const featured = services.filter((s) => s.isFeatured);
    return (featured.length > 0 ? featured : services).slice(0, 6);
  }, [services]);

  const featuredGallery = React.useMemo(() => {
    const featured = gallery.filter((g) => g.isFeatured);
    return (featured.length > 0 ? featured : gallery).slice(0, 4);
  }, [gallery]);

  const heroCase = featuredGallery[0] ?? gallery[0] ?? null;

  const generalWhatsappUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );

  return (
    <div className="flex flex-col">
      {/* 1. HERO DE CONFIANZA TÉCNICA (60/40 en lg) */}
      <section className="border-b border-slate-200 bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-5 md:px-6 lg:grid-cols-12 lg:gap-10 lg:py-16">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <p className="font-mono text-xs font-medium tracking-[0.14em] text-primary uppercase">
              Taller Técnico Especializado · Santiago, RM
            </p>

            <div className="space-y-4">
              <h1 className="font-heading text-[2rem] leading-[1.1] font-bold tracking-[-0.025em] text-brand-slate sm:text-4xl lg:text-[2.75rem]">
                {settings.heroTitle}
              </h1>
              <p className="max-w-[65ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                {settings.heroSubtitle}
              </p>
            </div>

            <p className="text-sm font-medium tracking-[-0.01em] text-foreground/85">
              {HERO_CAPABILITIES.map((capability, idx) => (
                <React.Fragment key={capability}>
                  {idx > 0 ? (
                    <span
                      aria-hidden="true"
                      className="mx-2 text-primary/60 select-none"
                    >
                      ·
                    </span>
                  ) : null}
                  <span>{capability}</span>
                </React.Fragment>
              ))}
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                variant="cta"
                size="lg"
                className="min-h-12 w-full sm:w-auto"
                nativeButton={false}
                render={<Link href="/solicitar-revision" />}
              >
                {settings.heroCtaText || "Solicitar Revisión"}
                <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
              </Button>

              <Button
                variant="whatsapp-outline"
                size="lg"
                className="min-h-12 w-full sm:w-auto"
                nativeButton={false}
                render={
                  <a
                    href={generalWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsappBrandIcon className="size-4" />
                Consultar por WhatsApp
              </Button>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            {heroCase ? (
              <div className="rounded-lg border border-slate-200 bg-background p-3 sm:p-4">
                <BeforeAfterSlider
                  beforeUrl={heroCase.coverBeforePhoto.secureUrl}
                  afterUrl={heroCase.coverAfterPhoto.secureUrl}
                  beforeAlt={`Antes: ${heroCase.publicTitle}`}
                  afterAlt={`Después: ${heroCase.publicTitle}`}
                  aspect="4/3"
                  initialPosition={50}
                />
                <div className="mt-3 flex items-center justify-between gap-3 px-1">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Caso real ·{" "}
                      {EQUIPMENT_CATEGORY_LABELS[heroCase.equipmentCategory]}
                    </p>
                    <p className="truncate font-heading text-sm font-semibold text-foreground">
                      {heroCase.publicTitle}
                    </p>
                  </div>
                  <Link
                    href={`/galeria/${heroCase.slug}`}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
                  >
                    Ver caso
                    <ArrowRightIcon size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-muted/60 p-8 text-center">
                <WrenchIcon
                  size={36}
                  className="mx-auto text-primary"
                  aria-hidden="true"
                />
                <p className="mt-3 font-heading text-base font-semibold text-foreground">
                  Evidencia fotográfica en cada intervención
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Documentamos el estado Antes y Después de tu equipo.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. SERVICIOS DESTACADOS (3 columnas limpias, sin precios por defecto) */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-5 md:px-6 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-heading text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.02em] text-brand-slate sm:text-[1.875rem]">
            Servicios destacados
          </h2>
          <Link
            href="/servicios"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Ver todos los servicios
            <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>

        {featuredServices.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={<WrenchIcon size={22} aria-hidden="true" />}
            title="Aún no hay servicios publicados"
            description="Puedes consultarnos directamente por WhatsApp o enviar una solicitud de revisión para evaluar tu equipo."
          />
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {featuredServices.map((service) => {
              const highlights = getServiceHighlights(service);
              return (
                <article
                  key={service.id}
                  className="flex h-full flex-col rounded-lg border border-slate-200 bg-card p-6 transition-colors duration-150 ease-[var(--ease-out)] hover:border-slate-300"
                >
                  <EquipmentCategoryIcon
                    category={service.category}
                    className="size-6 shrink-0 text-primary"
                  />

                  <h3 className="mt-4 font-heading text-lg leading-snug font-semibold tracking-[-0.015em] text-brand-slate">
                    <Link
                      href={`/servicios/${service.slug}`}
                      className="transition-colors duration-150 hover:text-primary"
                    >
                      {service.name}
                    </Link>
                  </h3>

                  <ul className="mt-4 flex-1 space-y-2.5 text-sm leading-snug text-muted-foreground">
                    {highlights.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckIcon
                          size={15}
                          weight="bold"
                          className="mt-0.5 shrink-0 text-primary/80"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  {service.showPublicPrice &&
                  service.publicPriceClp !== null ? (
                    <p className="mt-4 font-mono text-xs font-medium text-foreground">
                      <span className="text-muted-foreground">
                        Tarifa referencial:{" "}
                      </span>
                      <ClpAmount
                        amount={service.publicPriceClp}
                        withCurrency
                        className="font-semibold text-brand-slate"
                      />
                    </p>
                  ) : null}

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <Link
                      href={`/servicios/${service.slug}`}
                      className="group inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      <span>Ver detalle</span>
                      <ArrowRightIcon
                        size={15}
                        weight="bold"
                        aria-hidden="true"
                        className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. VITRINA GALERÍA ANTES/DESPUÉS */}
      <section className="border-y border-slate-200 bg-card">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 md:px-6 lg:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <h2 className="font-heading text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.02em] text-brand-slate sm:text-[1.875rem]">
                Galería Antes y Después
              </h2>
              <p className="max-w-[62ch] text-sm text-muted-foreground sm:text-base">
                Desliza el comparador o usa los botones para ver el cambio real
                en mantenciones y reparaciones del taller. Casos 100%
                anonimizados.
              </p>
            </div>
            <Link
              href="/galeria"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Ver toda la galería
              <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          {featuredGallery.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<CameraIcon size={22} aria-hidden="true" />}
              title="Galería en preparación"
              description="Pronto publicaremos nuevos casos Antes y Después aprobados y anonimizados del taller."
            />
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {featuredGallery.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-background p-4"
                >
                  <BeforeAfterSlider
                    beforeUrl={item.coverBeforePhoto.secureUrl}
                    afterUrl={item.coverAfterPhoto.secureUrl}
                    beforeAlt={`Antes: ${item.publicTitle}`}
                    afterAlt={`Después: ${item.publicTitle}`}
                    aspect="4/3"
                  />

                  <div className="mt-4 flex flex-1 flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-slate-200 bg-card px-2 py-0.5 font-mono text-[11px] font-medium tracking-[0.04em] text-foreground uppercase whitespace-nowrap">
                        <EquipmentCategoryIcon
                          category={item.equipmentCategory}
                          className="size-3.5 text-primary"
                        />
                        {EQUIPMENT_CATEGORY_LABELS[item.equipmentCategory]}
                      </span>
                    </div>

                    <h3 className="font-heading text-lg leading-snug font-semibold text-foreground sm:text-xl">
                      <Link
                        href={`/galeria/${item.slug}`}
                        className="transition-colors hover:text-primary"
                      >
                        {item.publicTitle}
                      </Link>
                    </h3>

                    <p className="line-clamp-3 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
                      {item.technicalSummary}
                    </p>

                    <div className="mt-auto pt-2">
                      <Link
                        href={`/galeria/${item.slug}`}
                        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        Ver caso completo
                        <ArrowRightIcon size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. CÓMO TRABAJAMOS (Layout asimétrico 5/7) + BANDA OSCURA CON HARDWARE */}
      <section id="como-trabajamos" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-5 md:px-6 lg:py-20">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="space-y-3 lg:col-span-5">
              <h2 className="font-heading text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.02em] text-brand-slate sm:text-[1.875rem]">
                Cómo trabajamos tu equipo
              </h2>
              <p className="max-w-[40ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                Cuatro etapas claras desde el ingreso hasta la entrega:
                diagnóstico previo en CLP, registro fotográfico interno y
                pruebas bajo carga.
              </p>
            </div>

            <ol className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-7">
              {settings.processSteps.map((step) => (
                <li
                  key={step.stepNumber}
                  className="grid grid-cols-[2.75rem_1fr] items-baseline gap-4 py-5 sm:grid-cols-[3.5rem_1fr] sm:gap-6 sm:py-6"
                >
                  <span className="font-mono text-sm font-semibold tracking-tight text-primary tabular-clp sm:text-base">
                    {String(step.stepNumber).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-semibold tracking-[-0.01em] text-brand-slate sm:text-lg">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Banda oscura del taller con textura real de hardware desde banner-sp.jpeg */}
        <div className="relative overflow-hidden border-y border-slate-800 bg-[#0F172A] text-slate-50">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/banner-sp.jpeg"
              alt=""
              className="h-full w-full object-cover object-left opacity-45"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,23,42,0.68)_0%,rgba(15,23,42,0.88)_26%,#0F172A_36%,#0F172A_100%)] lg:bg-[linear-gradient(90deg,rgba(15,23,42,0.52)_0%,rgba(15,23,42,0.84)_24%,#0F172A_36%,#0F172A_100%)]" />
          </div>

          <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-5 md:px-6 lg:py-16">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
              <div className="space-y-4 lg:col-span-7">
                <span
                  className="block h-[3px] w-12 bg-[#0F80F7]"
                  aria-hidden="true"
                />
                <h3 className="font-heading text-2xl leading-[1.2] font-bold tracking-[-0.02em] text-white sm:text-[1.75rem]">
                  {settings.aboutTitle}
                </h3>
                <p className="max-w-[60ch] text-sm leading-relaxed text-slate-200 sm:text-base">
                  {settings.aboutBody}
                </p>
              </div>

              <div className="flex flex-col gap-5 border-t border-slate-700/80 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
                {settings.locationLabel ? (
                  <div className="flex items-start gap-3">
                    <MapPinIcon
                      size={18}
                      className="mt-0.5 shrink-0 text-[#3898FF]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-slate-400 uppercase">
                        Cobertura y modalidad
                      </p>
                      <p className="text-sm font-medium text-white break-anywhere">
                        {settings.locationLabel}
                      </p>
                    </div>
                  </div>
                ) : null}

                {settings.businessHours ? (
                  <div className="flex items-start gap-3">
                    <ClockIcon
                      size={18}
                      className="mt-0.5 shrink-0 text-[#3898FF]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-slate-400 uppercase">
                        Horario de atención
                      </p>
                      <p className="text-sm text-slate-200 break-anywhere">
                        {settings.businessHours}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PREGUNTAS FRECUENTES (FAQ en 2 columnas sin caja pesada) */}
      {settings.faqItems.length > 0 ? (
        <section className="border-b border-slate-200 bg-card">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 md:px-6 lg:py-20">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
              <div className="space-y-3 lg:col-span-5">
                <h2 className="font-heading text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.02em] text-brand-slate sm:text-[1.875rem]">
                  Preguntas frecuentes
                </h2>
                <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Tiempos de taller, modalidad presencial o a domicilio,
                  privacidad de tus archivos y garantía en cada servicio.
                </p>
                <div className="pt-1">
                  <Link
                    href="/solicitar-revision"
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    ¿Tienes otra consulta? Solicitar revisión
                    <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="border-t border-slate-200 lg:col-span-7">
                <Accordion>
                  {settings.faqItems.map((faq, idx) => (
                    <AccordionItem
                      key={`${idx}-${faq.question}`}
                      value={`faq-${idx}`}
                      className="border-slate-200"
                    >
                      <AccordionTrigger className="min-h-12 py-4 text-left text-sm font-semibold text-foreground hover:no-underline hover:text-primary sm:text-base">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="max-w-[65ch] pb-5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 6. BLOQUE PORTAFOLIO DE DESARROLLO (Superficie oscura puntual #0F172A) */}
      {settings.portfolioSectionEnabled && settings.portfolioUrl ? (
        <section
          id="portafolio"
          className="scroll-mt-20 mx-auto w-full max-w-6xl px-4 py-12 sm:px-5 md:px-6 lg:py-16"
        >
          <div className="rounded-lg border border-slate-800 bg-[#0F172A] p-6 text-slate-50 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium tracking-[0.12em] text-[#3898FF] uppercase">
                  <CodeIcon
                    size={14}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  Ingeniería &amp; Desarrollo Web
                </span>

                <h2 className="font-heading text-2xl leading-snug font-bold tracking-[-0.015em] text-slate-50 sm:text-[1.75rem]">
                  {settings.portfolioTitle ||
                    "Ingeniería de Software y Desarrollo Web"}
                </h2>

                {settings.portfolioDescription ? (
                  <p className="max-w-[65ch] text-sm leading-relaxed text-slate-300 sm:text-base">
                    {settings.portfolioDescription}
                  </p>
                ) : null}
              </div>

              <div className="shrink-0">
                <a
                  href={settings.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-50 px-5 text-sm font-semibold text-slate-950 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-white active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[#3898FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] sm:w-auto"
                >
                  <span>Ver Portafolio de Desarrollo</span>
                  <ArrowSquareOutIcon
                    size={18}
                    weight="bold"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
