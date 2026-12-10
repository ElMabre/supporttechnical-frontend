"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightIcon, CameraIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { BeforeAfterSlider } from "@/components/public/before-after-slider";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type { EquipmentCategory, PublicGalleryCaseDto } from "@/lib/api/types";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
} from "@/lib/domain/labels";
import { cn } from "@/lib/utils";

interface GalleryCatalogProps {
  initialCases: PublicGalleryCaseDto[];
}

export function GalleryCatalog({ initialCases }: GalleryCatalogProps) {
  const [cases, setCases] =
    React.useState<PublicGalleryCaseDto[]>(initialCases);
  const [selectedCategory, setSelectedCategory] = React.useState<
    EquipmentCategory | "ALL"
  >("ALL");

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void apiClient.public
        .getGallery()
        .then((nextCases) => {
          if (active) setCases(nextCases);
        })
        .catch(() => {
          // Mantener galería SSR inicial si falla la red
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
    const present = new Set(cases.map((c) => c.equipmentCategory));
    return EQUIPMENT_CATEGORIES.filter((cat) => present.has(cat));
  }, [cases]);

  const filteredCases = React.useMemo(() => {
    if (selectedCategory === "ALL") return cases;
    return cases.filter((c) => c.equipmentCategory === selectedCategory);
  }, [cases, selectedCategory]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filtrar casos de galería por categoría de equipo"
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
            Todos ({cases.length})
          </button>

          {availableCategories.map((category) => {
            const isSelected = selectedCategory === category;
            const count = cases.filter(
              (c) => c.equipmentCategory === category
            ).length;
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

        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <ShieldCheckIcon
            size={15}
            className="shrink-0 text-success"
            aria-hidden="true"
          />
          <span>Casos publicados y 100% anonimizados</span>
        </p>
      </div>

      {filteredCases.length === 0 ? (
        <EmptyState
          icon={<CameraIcon size={22} aria-hidden="true" />}
          title={
            cases.length === 0
              ? "Aún no hay casos publicados en la galería"
              : "No hay casos publicados en esta categoría"
          }
          description={
            cases.length === 0
              ? "Pronto publicaremos nuevos trabajos Antes y Después aprobados y anonimizados del taller."
              : "Prueba seleccionando otra categoría o solicita una revisión para tu equipo."
          }
          action={
            selectedCategory !== "ALL" ? (
              <Button
                variant="outline"
                onClick={() => setSelectedCategory("ALL")}
              >
                Ver todos los casos
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredCases.map((item) => (
            <article
              key={item.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-sm)]"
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
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground whitespace-nowrap">
                    <EquipmentCategoryIcon
                      category={item.equipmentCategory}
                      className="size-3.5 text-primary"
                    />
                    {EQUIPMENT_CATEGORY_LABELS[item.equipmentCategory]}
                  </span>
                  {item.photos.length > 2 ? (
                    <span className="text-xs font-medium text-muted-foreground tabular-clp">
                      {item.photos.length} fotos públicas
                    </span>
                  ) : null}
                </div>

                <h2 className="font-heading text-lg leading-snug font-semibold text-foreground sm:text-xl break-anywhere">
                  <Link
                    href={`/galeria/${item.slug}`}
                    className="transition-colors hover:text-primary"
                  >
                    {item.publicTitle}
                  </Link>
                </h2>

                <p className="line-clamp-3 max-w-[68ch] text-sm leading-relaxed text-muted-foreground break-anywhere">
                  {item.technicalSummary}
                </p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <Link
                    href={`/galeria/${item.slug}`}
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Ver caso completo
                    <ArrowRightIcon size={15} aria-hidden="true" />
                  </Link>

                  <Link
                    href={`/solicitar-revision?categoria=${encodeURIComponent(item.equipmentCategory)}`}
                    className="inline-flex min-h-10 items-center text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                  >
                    Solicitar revisión similar
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
