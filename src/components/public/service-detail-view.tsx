"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type { PublicServiceDto, PublicSiteSettingsDto } from "@/lib/api/types";
import { EQUIPMENT_CATEGORY_LABELS } from "@/lib/domain/labels";
import {
  buildServiceWhatsappMessage,
  buildWhatsappUrl,
} from "@/lib/formatters/whatsapp";

interface ServiceDetailViewProps {
  initialService: PublicServiceDto;
  initialRelated: PublicServiceDto[];
  initialSettings: PublicSiteSettingsDto;
}

const SERVICE_STANDARDS = [
  "Diagnóstico técnico claro y presupuesto en CLP antes de intervenir.",
  "Evidencia fotográfica Antes y Después de cada trabajo realizado.",
  "Insumos térmicos y repuestos certificados según el equipo.",
  "Garantía escrita en días sobre el servicio entregado.",
] as const;

export function ServiceDetailView({
  initialService,
  initialRelated,
  initialSettings,
}: ServiceDetailViewProps) {
  const [service, setService] =
    React.useState<PublicServiceDto>(initialService);
  const [related, setRelated] =
    React.useState<PublicServiceDto[]>(initialRelated);
  const [settings, setSettings] =
    React.useState<PublicSiteSettingsDto>(initialSettings);

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void Promise.all([
        apiClient.public.getServiceBySlug(initialService.slug).catch(() => null),
        apiClient.public.getServices(),
        apiClient.public.getSiteSettings(),
      ]).then(([nextService, allServices, nextSettings]) => {
        if (!active) return;
        if (nextService) setService(nextService);
        setRelated(
          allServices
            .filter((item) => item.slug !== initialService.slug)
            .slice(0, 3)
        );
        setSettings(nextSettings);
      });
    };

    sync();
    const unsubscribe = subscribeMockStore(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [initialService.slug]);

  const serviceWhatsappUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    buildServiceWhatsappMessage(settings.whatsappDefaultMessage, service.name)
  );

  const reviewHref = `/solicitar-revision?servicio=${encodeURIComponent(service.id)}&categoria=${encodeURIComponent(service.category)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
      <nav aria-label="Ruta de navegación" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link href="/" className="transition-colors hover:text-primary">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/servicios"
              className="transition-colors hover:text-primary"
            >
              Servicios
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-foreground">{service.name}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground whitespace-nowrap">
              <EquipmentCategoryIcon
                category={service.category}
                className="size-4 text-primary"
              />
              {EQUIPMENT_CATEGORY_LABELS[service.category]}
            </span>

            <h1 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-brand-slate sm:text-4xl">
              {service.name}
            </h1>

            <p className="max-w-[68ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
              {service.shortDescription}
            </p>
          </div>

          {service.imageUrl ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-muted aspect-[4/3]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={service.imageUrl}
                alt={service.name}
                width={1200}
                height={900}
                className="size-full object-cover"
              />
            </div>
          ) : null}

          {service.fullDescription ? (
            <section className="rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
              <h2 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
                Detalle del procedimiento técnico
              </h2>
              <p className="mt-3 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                {service.fullDescription}
              </p>
            </section>
          ) : null}

          <section className="rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
            <h2 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
              Qué incluye tu atención en SupportTechnical
            </h2>
            <ul className="mt-4 space-y-3">
              {SERVICE_STANDARDS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-foreground sm:text-[15px]"
                >
                  <CheckCircleIcon
                    size={18}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-22 space-y-5 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-sm)]">
            <div className="space-y-2">
              <h2 className="font-heading text-lg font-semibold text-brand-slate">
                Solicita evaluación para tu equipo
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Atención presencial en taller o coordinando retiro y entrega a
                domicilio en Santiago.
              </p>
            </div>

            {service.showPublicPrice && service.publicPriceClp !== null ? (
              <div className="rounded-xl border border-border bg-muted/60 p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Tarifa referencial
                </p>
                <p className="mt-1 text-2xl font-bold text-brand-slate">
                  <ClpAmount amount={service.publicPriceClp} withCurrency />
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  El valor final se confirma tras diagnosticar tu equipo.
                </p>
              </div>
            ) : null}

            <div className="flex flex-col gap-2.5">
              <Button
                variant="cta"
                size="lg"
                className="min-h-12 w-full"
                nativeButton={false}
                render={<Link href={reviewHref} />}
              >
                Solicitar Revisión
                <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
              </Button>

              <Button
                variant="whatsapp-outline"
                size="lg"
                className="min-h-12 w-full"
                nativeButton={false}
                render={
                  <a
                    href={serviceWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsappBrandIcon className="size-4" />
                Consultar por WhatsApp
              </Button>
            </div>

            <div className="space-y-2.5 border-t border-border pt-4 text-xs text-muted-foreground">
              {settings.locationLabel ? (
                <div className="flex items-start gap-2">
                  <MapPinIcon
                    size={15}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="break-anywhere">
                    {settings.locationLabel}
                  </span>
                </div>
              ) : null}
              {settings.businessHours ? (
                <div className="flex items-start gap-2">
                  <ClockIcon
                    size={15}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="break-anywhere">
                    {settings.businessHours}
                  </span>
                </div>
              ) : null}
              <div className="flex items-start gap-2">
                <ShieldCheckIcon
                  size={15}
                  className="mt-0.5 shrink-0 text-success"
                  aria-hidden="true"
                />
                <span>Presupuesto transparente sin cobros sorpresa.</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="mt-14 border-t border-border pt-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-heading text-xl font-semibold text-brand-slate">
              Otros servicios técnicos
            </h2>
            <Link
              href="/servicios"
              className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              <ArrowLeftIcon size={15} aria-hidden="true" />
              Volver al catálogo
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/servicios/${item.slug}`}
                className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-xs)] transition-shadow hover:shadow-[var(--shadow-md)]"
              >
                <span className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <EquipmentCategoryIcon
                    category={item.category}
                    className="size-4 text-primary"
                  />
                  {EQUIPMENT_CATEGORY_LABELS[item.category]}
                </span>
                <span className="font-heading text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                  {item.name}
                </span>
                <span className="line-clamp-2 text-sm text-muted-foreground">
                  {item.shortDescription}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
