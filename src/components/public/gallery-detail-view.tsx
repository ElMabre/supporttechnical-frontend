"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  CameraIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { BeforeAfterSlider } from "@/components/public/before-after-slider";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type {
  PublicGalleryCaseDto,
  PublicSiteSettingsDto,
} from "@/lib/api/types";
import { EQUIPMENT_CATEGORY_LABELS } from "@/lib/domain/labels";
import { formatDateCl } from "@/lib/formatters/clp";
import {
  buildServiceWhatsappMessage,
  buildWhatsAppUrl,
} from "@/lib/formatters/whatsapp";
import { resolveDetailSyncState } from "@/lib/public/detail-sync";

interface GalleryDetailViewProps {
  slug: string;
  initialCase: PublicGalleryCaseDto | null;
  initialSettings: PublicSiteSettingsDto;
}

export function GalleryDetailView({
  slug,
  initialCase,
  initialSettings,
}: GalleryDetailViewProps) {
  const [syncedCase, setSyncedCase] =
    React.useState<PublicGalleryCaseDto | null>(initialCase);
  const [hasSynced, setHasSynced] = React.useState(false);
  const [settings, setSettings] =
    React.useState<PublicSiteSettingsDto>(initialSettings);

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void Promise.all([
        apiClient.public.getGalleryBySlug(slug).catch(() => null),
        apiClient.public.getSiteSettings(),
      ])
        .then(([nextCase, nextSettings]) => {
          if (!active) return;
          setSyncedCase(nextCase);
          setHasSynced(true);
          setSettings(nextSettings);
        })
        .catch(() => {
          // Mantener caso SSR inicial si falla la red
        });
    };

    sync();
    const unsubscribe = subscribeMockStore(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug]);

  const resolved = resolveDetailSyncState({
    initialItem: initialCase,
    syncedItem: syncedCase,
    hasSynced,
  });

  if (resolved.status === "loading") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
        <Skeleton className="mb-6 h-5 w-64" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="mt-4 aspect-[16/10] w-full rounded-2xl" />
      </div>
    );
  }

  if (resolved.status === "not-found") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-5 md:px-6">
        <EmptyState
          icon={<CameraIcon size={24} aria-hidden="true" />}
          title="Caso de galería no disponible"
          description="Este caso no existe o aún se encuentra en estado Borrador."
          action={
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/galeria" />}
            >
              <ArrowLeftIcon size={15} aria-hidden="true" />
              Volver a la Galería
            </Button>
          }
        />
      </div>
    );
  }

  const galleryCase = resolved.item;

  const publicPhotos = galleryCase.photos.filter(
    (photo) => photo.isPublic === true
  );
  const beforePhotos = publicPhotos.filter((photo) => photo.stage === "BEFORE");
  const afterPhotos = publicPhotos.filter((photo) => photo.stage === "AFTER");

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildServiceWhatsappMessage(
      settings.whatsappDefaultMessage,
      `un trabajo similar a "${galleryCase.publicTitle}"`
    )
  );

  const reviewHref = `/solicitar-revision?categoria=${encodeURIComponent(galleryCase.equipmentCategory)}`;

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
              href="/galeria"
              className="transition-colors hover:text-primary"
            >
              Galería Antes/Después
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="min-w-0 font-medium text-foreground break-anywhere">
            {galleryCase.publicTitle}
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground whitespace-nowrap">
                <EquipmentCategoryIcon
                  category={galleryCase.equipmentCategory}
                  className="size-4 text-primary"
                />
                {EQUIPMENT_CATEGORY_LABELS[galleryCase.equipmentCategory]}
              </span>

              {galleryCase.publishedAt ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground whitespace-nowrap tabular-clp">
                  <CalendarBlankIcon size={14} aria-hidden="true" />
                  Publicado {formatDateCl(galleryCase.publishedAt)}
                </span>
              ) : null}

              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 whitespace-nowrap">
                <ShieldCheckIcon size={14} aria-hidden="true" />
                Caso anonimizado
              </span>
            </div>

            <h1 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-brand-slate sm:text-4xl break-anywhere">
              {galleryCase.publicTitle}
            </h1>
          </header>

          <div className="rounded-2xl border border-border bg-card p-3 shadow-[var(--shadow-sm)] sm:p-4">
            <BeforeAfterSlider
              beforeUrl={galleryCase.coverBeforePhoto.secureUrl}
              afterUrl={galleryCase.coverAfterPhoto.secureUrl}
              beforeAlt={`Antes: ${galleryCase.publicTitle}`}
              afterAlt={`Después: ${galleryCase.publicTitle}`}
              aspect="16/10"
              initialPosition={50}
            />
          </div>

          <section className="rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
            <h2 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
              Resumen técnico del trabajo
            </h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base break-anywhere">
              {galleryCase.technicalSummary}
            </p>
          </section>

          {beforePhotos.length > 0 || afterPhotos.length > 0 ? (
            <section className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
              <div className="space-y-1">
                <h2 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
                  Registro fotográfico público
                </h2>
                <p className="text-sm text-muted-foreground">
                  Fotografías aprobadas y sin información personal ni números de
                  serie.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <h3 className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-foreground uppercase">
                    <span className="inline-flex items-center rounded-[var(--radius-xs)] bg-[#0F172A] px-2 py-0.5 text-[11px] font-semibold text-white">
                      ANTES
                    </span>
                    <span className="text-muted-foreground tabular-clp">
                      ({beforePhotos.length})
                    </span>
                  </h3>
                  <div className="space-y-3">
                    {beforePhotos.map((photo, index) => (
                      <figure
                        key={photo.id}
                        className="overflow-hidden rounded-xl border border-border bg-background"
                      >
                        <div className="aspect-[4/3] w-full bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.secureUrl}
                            alt={
                              photo.caption ||
                              `Foto Antes ${index + 1} — ${galleryCase.publicTitle}`
                            }
                            width={photo.width || 1200}
                            height={photo.height || 900}
                            className="size-full object-cover"
                          />
                        </div>
                        {photo.caption ? (
                          <figcaption className="px-3.5 py-2.5 text-xs text-muted-foreground break-anywhere">
                            {photo.caption}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-foreground uppercase">
                    <span className="inline-flex items-center rounded-[var(--radius-xs)] bg-[#065F46] px-2 py-0.5 text-[11px] font-semibold text-white">
                      DESPUÉS
                    </span>
                    <span className="text-muted-foreground tabular-clp">
                      ({afterPhotos.length})
                    </span>
                  </h3>
                  <div className="space-y-3">
                    {afterPhotos.map((photo, index) => (
                      <figure
                        key={photo.id}
                        className="overflow-hidden rounded-xl border border-border bg-background"
                      >
                        <div className="aspect-[4/3] w-full bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.secureUrl}
                            alt={
                              photo.caption ||
                              `Foto Después ${index + 1} — ${galleryCase.publicTitle}`
                            }
                            width={photo.width || 1200}
                            height={photo.height || 900}
                            className="size-full object-cover"
                          />
                        </div>
                        {photo.caption ? (
                          <figcaption className="px-3.5 py-2.5 text-xs text-muted-foreground break-anywhere">
                            {photo.caption}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-22 space-y-5 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-sm)]">
            <div className="space-y-2">
              <h2 className="font-heading text-lg font-semibold text-brand-slate">
                ¿Tu equipo presenta un síntoma similar?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Solicita una revisión técnica para evaluar temperaturas, estado
                interno y presupuesto en CLP antes de intervenir.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button
                variant="cta"
                size="lg"
                className="min-h-12 w-full"
                nativeButton={false}
                render={<Link href={reviewHref} />}
              >
                Solicitar una revisión similar
                <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
              </Button>

              <Button
                variant="whatsapp-outline"
                size="lg"
                className="min-h-12 w-full"
                nativeButton={false}
                render={
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsappBrandIcon className="size-4" />
                Consultar por WhatsApp
              </Button>
            </div>

            <div className="border-t border-border pt-4">
              <Link
                href="/galeria"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                <ArrowLeftIcon size={15} aria-hidden="true" />
                Volver a la Galería
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
