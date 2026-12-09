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
import { TabPhotos } from "@/components/admin/order-detail/tab-photos";
import { TabServicesBilling } from "@/components/admin/order-detail/tab-services-billing";
import { TabSocialGallery } from "@/components/admin/order-detail/tab-social-gallery";
import { TabSummary } from "@/components/admin/order-detail/tab-summary";
import { EmptyState } from "@/components/shared/empty-state";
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

        <TabsContent value="photos" className="mt-0">
          <TabPhotos
            order={order}
            onOrderUpdated={setOrder}
            onGoToSocialTab={() => setActiveTab("social")}
          />
        </TabsContent>

        <TabsContent value="social" className="mt-0">
          <TabSocialGallery
            order={order}
            onOrderUpdated={setOrder}
            onGoToPhotosTab={() => setActiveTab("photos")}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
