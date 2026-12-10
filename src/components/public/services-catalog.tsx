"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightIcon, WrenchIcon } from "@phosphor-icons/react";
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
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type {
  EquipmentCategory,
  PublicServiceDto,
  PublicSiteSettingsDto,
} from "@/lib/api/types";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
} from "@/lib/domain/labels";
import {
  buildServiceWhatsappMessage,
  buildWhatsAppUrl,
} from "@/lib/formatters/whatsapp";
import { cn } from "@/lib/utils";

interface ServicesCatalogProps {
  initialServices: PublicServiceDto[];
  initialSettings: PublicSiteSettingsDto;
}

export function ServicesCatalog({
  initialServices,
  initialSettings,
}: ServicesCatalogProps) {
  const [services, setServices] =
    React.useState<PublicServiceDto[]>(initialServices);
  const [settings, setSettings] =
    React.useState<PublicSiteSettingsDto>(initialSettings);
  const [selectedCategory, setSelectedCategory] = React.useState<
    EquipmentCategory | "ALL"
  >("ALL");

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void Promise.all([
        apiClient.public.getServices(),
        apiClient.public.getSiteSettings(),
      ])
        .then(([nextServices, nextSettings]) => {
          if (!active) return;
          setServices(nextServices);
          setSettings(nextSettings);
        })
        .catch(() => {
          // Mantener catálogo SSR inicial si falla la red
        });
    };

    sync();
    const unsubscribe = subscribeMockStore(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const availableCategories = React.useMemo(() => {
    const present = new Set(services.map((s) => s.category));
    return EQUIPMENT_CATEGORIES.filter((cat) => present.has(cat));
  }, [services]);

  const filteredServices = React.useMemo(() => {
    if (selectedCategory === "ALL") return services;
    return services.filter((s) => s.category === selectedCategory);
  }, [services, selectedCategory]);

  return (
    <div className="space-y-8">
      {/* Barra de chips filtrables por categoría */}
      <div
        role="group"
        aria-label="Filtrar servicios por categoría de equipo"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === "ALL"}
          onClick={() => setSelectedCategory("ALL")}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors sm:min-h-9",
            selectedCategory === "ALL"
              ? "border-primary bg-primary text-primary-foreground shadow-xs"
              : "border-border-strong bg-card text-foreground hover:border-primary hover:text-primary"
          )}
        >
          Todas ({services.length})
        </button>

        {availableCategories.map((category) => {
          const isSelected = selectedCategory === category;
          const count = services.filter((s) => s.category === category).length;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors sm:min-h-9",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border-strong bg-card text-foreground hover:border-primary hover:text-primary"
              )}
            >
              <EquipmentCategoryIcon category={category} className="size-4" />
              <span>{EQUIPMENT_CATEGORY_LABELS[category]}</span>
              <span className="font-mono text-xs opacity-80 tabular-clp">
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {filteredServices.length === 0 ? (
        <EmptyState
          icon={<WrenchIcon size={22} aria-hidden="true" />}
          title={
            services.length === 0
              ? "Aún no hay servicios publicados"
              : "No hay servicios en esta categoría"
          }
          description={
            services.length === 0
              ? "Puedes escribirnos por WhatsApp o enviar una solicitud de revisión para evaluar tu equipo."
              : "Prueba seleccionando otra categoría o escríbenos directamente para evaluar tu equipo."
          }
          action={
            selectedCategory !== "ALL" ? (
              <Button
                variant="outline"
                onClick={() => setSelectedCategory("ALL")}
              >
                Ver todas las categorías
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service) => {
            const serviceWaUrl = buildWhatsAppUrl(
              settings.whatsappNumber,
              buildServiceWhatsappMessage(
                settings.whatsappDefaultMessage,
                service.name
              )
            );

            return (
              <Card
                key={service.id}
                className="flex h-full min-w-0 flex-col justify-between border border-border bg-card shadow-[var(--shadow-sm)] ring-0 transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
              >
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-primary">
                      <EquipmentCategoryIcon
                        category={service.category}
                        className="size-5"
                      />
                    </span>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-muted/70 px-2.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
                      {EQUIPMENT_CATEGORY_LABELS[service.category]}
                    </span>
                  </div>
                  <CardTitle className="font-heading text-lg leading-snug font-semibold text-foreground sm:text-xl break-anywhere">
                    <Link
                      href={`/servicios/${service.slug}`}
                      className="transition-colors hover:text-primary"
                    >
                      {service.name}
                    </Link>
                  </CardTitle>
                </CardHeader>

                <CardContent className="min-w-0 flex-1 space-y-3">
                  <p className="text-sm leading-relaxed text-muted-foreground break-anywhere">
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

      {/* Bloque de conversión al final del catálogo */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="space-y-1.5">
          <h2 className="font-heading text-xl font-semibold text-brand-slate">
            ¿Necesitas evaluar una falla o cotizar un trabajo específico?
          </h2>
          <p className="max-w-[60ch] text-sm text-muted-foreground">
            Cuéntanos qué equipo tienes y qué síntoma presenta. Coordinamos
            atención presencial en taller o retiro a domicilio.
          </p>
        </div>
        <Button
          variant="cta"
          size="lg"
          className="min-h-12 shrink-0"
          nativeButton={false}
          render={<Link href="/solicitar-revision" />}
        >
          Solicitar Revisión
          <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
