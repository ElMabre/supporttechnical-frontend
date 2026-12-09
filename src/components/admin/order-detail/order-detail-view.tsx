"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  CameraIcon,
  ClipboardTextIcon,
  CoinsIcon,
  CubeIcon,
  ShareNetworkIcon,
} from "@phosphor-icons/react";
import { OrderHeader } from "@/components/admin/order-detail/order-header";
import { TabParts } from "@/components/admin/order-detail/tab-parts";
import { TabServicesBilling } from "@/components/admin/order-detail/tab-services-billing";
import { TabSummary } from "@/components/admin/order-detail/tab-summary";
import { EmptyState } from "@/components/shared/empty-state";
import {
  GalleryStatusBadge,
  PhotoStageBadge,
  PhotoVisibilityBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type { ServiceOrderDetailDto } from "@/lib/api/types";

export function OrderDetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-20 w-full rounded-lg" />
      <Skeleton className="h-10 w-full max-w-2xl rounded-lg" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Skeleton className="h-72 w-full rounded-lg xl:col-span-7" />
        <Skeleton className="h-72 w-full rounded-lg xl:col-span-5" />
      </div>
    </div>
  );
}

export function OrderDetailView({ orderId }: { orderId: string }) {
  const [order, setOrder] = React.useState<ServiceOrderDetailDto | null>(null);
  const [notFoundError, setNotFoundError] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("summary");

  const reqIdRef = React.useRef(0);

  const loadOrder = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.orders
      .getById(orderId)
      .then((detail) => {
        if (reqId !== reqIdRef.current) return;
        setOrder(detail);
        setNotFoundError(false);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setNotFoundError(true);
      });
  }, [orderId]);

  React.useEffect(() => {
    loadOrder();
    const unsubscribe = subscribeMockStore(() => {
      loadOrder();
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [loadOrder]);

  if (notFoundError) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
        <EmptyState
          icon={<ClipboardTextIcon size={22} aria-hidden="true" />}
          title="Orden de Servicio no encontrada"
          description="El código o identificador solicitado no existe en el registro del taller."
          action={
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/admin/ordenes" />}
            >
              <ArrowLeftIcon size={14} aria-hidden="true" />
              Volver a Órdenes
            </Button>
          }
        />
      </div>
    );
  }

  if (!order) {
    return <OrderDetailSkeleton />;
  }

  const beforePhotos = order.photos.filter((p) => p.stage === "BEFORE");
  const afterPhotos = order.photos.filter((p) => p.stage === "AFTER");

  return (
    <div className="space-y-4">
      <OrderHeader order={order} onOrderUpdated={setOrder} />

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (typeof value === "string") setActiveTab(value);
        }}
        className="space-y-4"
      >
        {/* Barra de 5 pestañas con scroll horizontal limpio en móvil */}
        <div className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
          <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-2 rounded-lg bg-muted p-1 lg:w-fit lg:min-w-0 lg:gap-1">
            <TabsTrigger
              value="summary"
              className="min-h-11 shrink-0 flex-none px-3 text-xs sm:min-h-9 sm:text-[13px]"
            >
              <ClipboardTextIcon size={15} aria-hidden="true" />
              <span>Resumen y estado</span>
            </TabsTrigger>
            <TabsTrigger
              value="services"
              className="min-h-11 shrink-0 flex-none px-3 text-xs sm:min-h-9 sm:text-[13px]"
            >
              <CoinsIcon size={15} aria-hidden="true" />
              <span>Servicios y cobros</span>
              <span className="rounded bg-background/80 px-1.5 font-mono text-[10px] font-semibold tabular-clp">
                {order.serviceItems.length}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="parts"
              className="min-h-11 shrink-0 flex-none px-3 text-xs sm:min-h-9 sm:text-[13px]"
            >
              <CubeIcon size={15} aria-hidden="true" />
              <span>Repuestos</span>
              <span className="rounded bg-background/80 px-1.5 font-mono text-[10px] font-semibold tabular-clp">
                {order.partItems.length}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="photos"
              className="min-h-11 shrink-0 flex-none px-3 text-xs sm:min-h-9 sm:text-[13px]"
            >
              <CameraIcon size={15} aria-hidden="true" />
              <span>Fotos Antes/Después</span>
              <span className="rounded bg-background/80 px-1.5 font-mono text-[10px] font-semibold tabular-clp">
                {order.photos.length}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="social"
              className="min-h-11 shrink-0 flex-none px-3 text-xs sm:min-h-9 sm:text-[13px]"
            >
              <ShareNetworkIcon size={15} aria-hidden="true" />
              <span>Redes y Galería</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="summary" className="mt-0">
          <TabSummary order={order} onOrderUpdated={setOrder} />
        </TabsContent>

        <TabsContent value="services" className="mt-0">
          <TabServicesBilling order={order} onOrderUpdated={setOrder} />
        </TabsContent>

        <TabsContent value="parts" className="mt-0">
          <TabParts order={order} onOrderUpdated={setOrder} />
        </TabsContent>

        {/* Pestaña 4: Placeholder operativo preparado para Hito 4B */}
        <TabsContent value="photos" className="mt-0">
          <section className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-xs)]">
            <div className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-heading text-sm font-semibold text-brand-slate">
                  Evidencia Fotográfica Antes / Después
                </h2>
                <p className="text-xs text-muted-foreground">
                  {beforePhotos.length} foto(s) Antes · {afterPhotos.length}{" "}
                  foto(s) Después registradas en esta orden.
                </p>
              </div>
              <span className="inline-flex w-fit items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                Subida firmada, visibilidad y .zip en Hito 4B
              </span>
            </div>

            {order.photos.length === 0 ? (
              <EmptyState
                icon={<CameraIcon size={22} aria-hidden="true" />}
                title="Sin fotografías adjuntas todavía"
                description="El gestor completo de subida directa a Cloudinary, interruptor 'Apta para público', descarga individual y empaquetado .zip se habilitará en el Hito 4B."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {order.photos.map((photo) => (
                  <figure
                    key={photo.id}
                    className="overflow-hidden rounded-lg border border-border bg-background"
                  >
                    <div className="relative aspect-[4/3] bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.secureUrl}
                        alt={
                          photo.caption ??
                          `Evidencia ${photo.stage} de orden ${order.code}`
                        }
                        className="size-full object-cover"
                      />
                      <div className="absolute top-2 left-2">
                        <PhotoStageBadge stage={photo.stage} />
                      </div>
                    </div>
                    <figcaption className="flex items-center justify-between gap-2 p-2.5 text-xs">
                      <span className="truncate text-muted-foreground">
                        {photo.caption ?? "Sin descripción"}
                      </span>
                      <PhotoVisibilityBadge isPublic={photo.isPublic} />
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>
        </TabsContent>

        {/* Pestaña 5: Placeholder operativo preparado para Hito 4B */}
        <TabsContent value="social" className="mt-0">
          <section className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-xs)]">
            <div className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-heading text-sm font-semibold text-brand-slate">
                  Paquete para Redes Sociales y Caso de Galería
                </h2>
                <p className="text-xs text-muted-foreground">
                  Generador de comparativos 1:1 / 4:5 con marca de agua, descarga
                  .zip con caption y publicación en la Galería Pública.
                </p>
              </div>
              <span className="inline-flex w-fit items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                Disponible en Hito 4B
              </span>
            </div>

            {order.galleryCase ? (
              <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/40 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    Caso de Galería vinculado: {order.galleryCase.publicTitle}
                  </p>
                  <p className="text-muted-foreground">
                    Slug público:{" "}
                    <span className="font-mono">{order.galleryCase.slug}</span>
                  </p>
                </div>
                <GalleryStatusBadge status={order.galleryCase.status} />
              </div>
            ) : (
              <EmptyState
                icon={<ShareNetworkIcon size={22} aria-hidden="true" />}
                title="Paquete para Redes y Galería listo para Hito 4B"
                description="Una vez completado el Hito 4B podrás elegir el par Antes/Después, descargar el .zip para redes y publicar el Caso de Galería anonimizado desde aquí."
              />
            )}
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
