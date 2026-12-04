"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  CameraIcon,
  CheckCircleIcon,
  ClockIcon,
  CodeIcon,
  MapPinIcon,
  ShieldCheckIcon,
  TruckIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  buildServiceWhatsappMessage,
  buildWhatsappUrl,
} from "@/lib/formatters/whatsapp";

interface HomeSectionsProps {
  initialSettings: PublicSiteSettingsDto;
  initialServices: PublicServiceDto[];
  initialGallery: PublicGalleryCaseDto[];
}

const TRUST_CHIPS = [
  { label: "Diagnóstico claro", icon: CheckCircleIcon },
  { label: "Evidencia Antes/Después", icon: CameraIcon },
  { label: "Garantía en servicio", icon: ShieldCheckIcon },
  { label: "Presencial o a domicilio", icon: TruckIcon },
] as const;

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
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-5 md:px-6 lg:grid-cols-12 lg:gap-10 lg:py-16">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <WrenchIcon
                size={14}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>Taller Técnico Especializado · Chile</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-heading text-[2rem] leading-[1.1] font-bold tracking-[-0.025em] text-brand-slate sm:text-4xl lg:text-[2.75rem]">
                {settings.heroTitle}
              </h1>
              <p className="max-w-[65ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                {settings.heroSubtitle}
              </p>
            </div>

            <ul
              aria-label="Beneficios del servicio"
              className="flex flex-wrap gap-2"
            >
              {TRUST_CHIPS.map(({ label, icon: Icon }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground whitespace-nowrap"
                >
                  <Icon
                    size={14}
                    weight="fill"
                    className="shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </li>
              ))}
            </ul>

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
              <div className="rounded-2xl border border-border bg-background p-3 shadow-[var(--shadow-md)] sm:p-4">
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
                    <p className="text-xs font-medium text-muted-foreground">
                      Caso real destacado ·{" "}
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
              <div className="rounded-2xl border border-border bg-muted/60 p-8 text-center">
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

      {/* 2. SERVICIOS DESTACADOS (sin precios cuando showPublicPrice === false) */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-5 md:px-6 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Catálogo Técnico
            </p>
            <h2 className="font-heading text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.015em] text-brand-slate sm:text-[1.75rem]">
              Servicios destacados del taller
            </h2>
            <p className="max-w-[65ch] text-sm text-muted-foreground sm:text-base">
              Evaluamos tu equipo y te entregamos un presupuesto claro en CLP
              antes de realizar cualquier trabajo.
            </p>
          </div>
          <Link
            href="/servicios"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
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
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((service) => {
              const serviceWaUrl = buildWhatsappUrl(
                settings.whatsappNumber,
                buildServiceWhatsappMessage(
                  settings.whatsappDefaultMessage,
                  service.name
                )
              );

              return (
                <Card
                  key={service.id}
                  className="flex h-full flex-col justify-between border border-border bg-card shadow-[var(--shadow-sm)] ring-0 transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
                >
                  <CardHeader className="gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-primary">
                        <EquipmentCategoryIcon
                          category={service.category}
                          className="size-5"
                        />
                      </span>
                      <span className="inline-flex items-center rounded-full border border-border bg-muted/70 px-2.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
                        {EQUIPMENT_CATEGORY_LABELS[service.category]}
                      </span>
                    </div>
                    <CardTitle className="font-heading text-lg leading-snug font-semibold text-foreground sm:text-xl">
                      <Link
                        href={`/servicios/${service.slug}`}
                        className="transition-colors hover:text-primary"
                      >
                        {service.name}
                      </Link>
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-3">
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {service.shortDescription}
                    </p>

                    {service.showPublicPrice &&
                    service.publicPriceClp !== null ? (
                      <p className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground">
                        <span>Tarifa referencial:</span>
                        <ClpAmount
                          amount={service.publicPriceClp}
                          withCurrency
                          className="font-semibold text-brand-slate"
                        />
                      </p>
                    ) : null}
                  </CardContent>

                  <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30">
                    <Link
                      href={`/servicios/${service.slug}`}
                      className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Ver detalle
                      <ArrowRightIcon size={15} aria-hidden="true" />
                    </Link>

                    <Button
                      variant="whatsapp-outline"
                      size="sm"
                      className="min-h-10"
                      nativeButton={false}
                      render={
                        <a
                          href={serviceWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      }
                    >
                      <WhatsappBrandIcon className="size-3.5" />
                      WhatsApp
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. VITRINA GALERÍA ANTES/DESPUÉS */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-5 md:px-6 lg:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                Resultados Reales
              </p>
              <h2 className="font-heading text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.015em] text-brand-slate sm:text-[1.75rem]">
                Galería Antes y Después
              </h2>
              <p className="max-w-[65ch] text-sm text-muted-foreground sm:text-base">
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
                  className="flex flex-col overflow-hidden rounded-xl border border-border bg-background p-4 shadow-[var(--shadow-sm)]"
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
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-foreground whitespace-nowrap">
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

      {/* 4. CÓMO TRABAJAMOS + SOBRE SUPPORTTECHNICAL */}
      <section
        id="como-trabajamos"
        className="scroll-mt-20 mx-auto w-full max-w-6xl px-4 py-12 sm:px-5 md:px-6 lg:py-20"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Proceso Transparente
          </p>
          <h2 className="font-heading text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.015em] text-brand-slate sm:text-[1.75rem]">
            Cómo trabajamos tu equipo
          </h2>
        </div>

        <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {settings.processSteps.map((step) => (
            <li
              key={step.stepNumber}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-xs)]"
            >
              <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 font-mono text-sm font-semibold text-primary tabular-clp">
                {String(step.stepNumber).padStart(2, "0")}
              </span>
              <h3 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-sm)] sm:p-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <h3 className="font-heading text-xl font-semibold text-brand-slate sm:text-2xl">
                {settings.aboutTitle}
              </h3>
              <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                {settings.aboutBody}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4 text-sm lg:col-span-4">
              {settings.locationLabel ? (
                <div className="flex items-start gap-2.5">
                  <MapPinIcon
                    size={18}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-foreground break-anywhere">
                    {settings.locationLabel}
                  </span>
                </div>
              ) : null}
              {settings.businessHours ? (
                <div className="flex items-start gap-2.5">
                  <ClockIcon
                    size={18}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-muted-foreground break-anywhere">
                    {settings.businessHours}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* 5. PREGUNTAS FRECUENTES (FAQ) */}
      {settings.faqItems.length > 0 ? (
        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-5 md:px-6 lg:py-20">
            <div className="mx-auto max-w-3xl">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Dudas Frecuentes
                </p>
                <h2 className="font-heading text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.015em] text-brand-slate sm:text-[1.75rem]">
                  Preguntas frecuentes
                </h2>
              </div>

              <div className="mt-6 rounded-xl border border-border bg-background px-4 sm:px-6">
                <Accordion>
                  {settings.faqItems.map((faq, idx) => (
                    <AccordionItem
                      key={`${idx}-${faq.question}`}
                      value={`faq-${idx}`}
                      className="border-border"
                    >
                      <AccordionTrigger className="min-h-12 py-4 text-left text-sm font-semibold text-foreground hover:no-underline hover:text-primary sm:text-base">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="max-w-[68ch] pb-4 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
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
          <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-6 text-slate-50 shadow-[var(--shadow-md)] sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/90 px-3 py-1 text-xs font-medium text-slate-200 whitespace-nowrap">
                  <CodeIcon
                    size={14}
                    className="shrink-0 text-blue-400"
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
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-50 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] sm:w-auto"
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
