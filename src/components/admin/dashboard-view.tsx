"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ClipboardTextIcon,
  CurrencyDollarIcon,
  TrayIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import {
  DeliveryModeBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  ReviewRequestStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type { DashboardSummaryDto } from "@/lib/api/types";
import { buildActiveOrdersBreakdown } from "@/lib/admin/admin-nav";
import { EQUIPMENT_CATEGORY_LABELS } from "@/lib/domain/labels";
import { formatDateCl } from "@/lib/formatters/clp";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";
import { cn } from "@/lib/utils";

export function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Skeleton className="h-80 w-full rounded-lg xl:col-span-5" />
        <Skeleton className="h-80 w-full rounded-lg xl:col-span-7" />
      </div>
    </div>
  );
}

export function DashboardView() {
  const [summary, setSummary] = React.useState<DashboardSummaryDto | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    const load = () => {
      void apiClient.admin.dashboard
        .getSummary()
        .then((data) => {
          if (!active) return;
          setSummary(data);
          setError(null);
        })
        .catch(() => {
          if (!active) return;
          setError("No se pudo cargar el resumen operativo del taller.");
        });
    };

    load();
    const unsubscribe = subscribeMockStore(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
      >
        {error}
      </div>
    );
  }

  if (!summary) {
    return <DashboardSkeleton />;
  }

  const activeBreakdown = buildActiveOrdersBreakdown(
    summary.activeOrdersByStatus
  );
  const billedClp =
    summary.currentMonthBilledClp ?? summary.currentMonthRevenueClp;
  const pendingClp =
    summary.currentMonthPendingClp ??
    Math.max(0, billedClp - summary.currentMonthRevenueClp);

  return (
    <div className="space-y-4">
      {/* FILA DE 4 TARJETAS KPI (densidad operativa 8/10) */}
      <section aria-label="Indicadores clave del taller">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {/* KPI 1: Solicitudes nuevas */}
          <Link
            href="/admin/solicitudes?status=NEW"
            className={cn(
              "group flex min-w-0 flex-col justify-between rounded-lg border bg-card p-3.5 shadow-[var(--shadow-xs)] transition-[transform,border-color] duration-150 ease-[var(--ease-out)] hover:border-primary/40 active:scale-[0.99] sm:p-4",
              summary.newReviewRequestsCount > 0
                ? "border-primary/30"
                : "border-border"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-muted-foreground">
                Solicitudes nuevas
              </span>
              <TrayIcon
                size={16}
                weight={summary.newReviewRequestsCount > 0 ? "fill" : "regular"}
                className={cn(
                  "shrink-0",
                  summary.newReviewRequestsCount > 0
                    ? "text-primary"
                    : "text-muted-foreground"
                )}
                aria-hidden="true"
              />
            </div>

            <div className="mt-2.5">
              <p
                className={cn(
                  "font-heading text-2xl leading-none font-bold tracking-tight tabular-clp sm:text-[1.75rem]",
                  summary.newReviewRequestsCount > 0
                    ? "text-primary"
                    : "text-foreground"
                )}
              >
                {summary.newReviewRequestsCount}
              </p>
              <p className="mt-1.5 flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                <span className="truncate">
                  {summary.newReviewRequestsCount > 0
                    ? "Pendientes de atender"
                    : "Bandeja al día"}
                </span>
                <ArrowRightIcon
                  size={12}
                  aria-hidden="true"
                  className="shrink-0 text-primary transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </p>
            </div>
          </Link>

          {/* KPI 2: Órdenes activas + micro-desglose */}
          <Link
            href="/admin/ordenes"
            className="group flex min-w-0 flex-col justify-between rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)] transition-[transform,border-color] duration-150 ease-[var(--ease-out)] hover:border-primary/40 active:scale-[0.99] sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-muted-foreground">
                Órdenes activas
              </span>
              <WrenchIcon
                size={16}
                className="shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            <div className="mt-2.5">
              <p className="font-heading text-2xl leading-none font-bold tracking-tight text-foreground tabular-clp sm:text-[1.75rem]">
                {summary.activeOrdersCount}
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground tabular-clp">
                {activeBreakdown.length > 0
                  ? activeBreakdown
                      .map((item) => `${item.count} ${item.label}`)
                      .join(" · ")
                  : "Sin equipos en mesón"}
              </p>
            </div>
          </Link>

          {/* KPI 3: Listas para retiro */}
          <Link
            href="/admin/ordenes?status=READY_FOR_PICKUP"
            className={cn(
              "group flex min-w-0 flex-col justify-between rounded-lg border bg-card p-3.5 shadow-[var(--shadow-xs)] transition-[transform,border-color] duration-150 ease-[var(--ease-out)] hover:border-success/50 active:scale-[0.99] sm:p-4",
              summary.readyForPickupCount > 0
                ? "border-success/35"
                : "border-border"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-muted-foreground">
                Listas para retiro
              </span>
              <CheckCircleIcon
                size={16}
                weight={summary.readyForPickupCount > 0 ? "fill" : "regular"}
                className={cn(
                  "shrink-0",
                  summary.readyForPickupCount > 0
                    ? "text-success"
                    : "text-muted-foreground"
                )}
                aria-hidden="true"
              />
            </div>

            <div className="mt-2.5">
              <p
                className={cn(
                  "font-heading text-2xl leading-none font-bold tracking-tight tabular-clp sm:text-[1.75rem]",
                  summary.readyForPickupCount > 0
                    ? "text-success"
                    : "text-foreground"
                )}
              >
                {summary.readyForPickupCount}
              </p>
              <p className="mt-1.5 flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                <span className="truncate">
                  {summary.readyForPickupCount > 0
                    ? "Coordinar entrega"
                    : "Sin equipos listos"}
                </span>
                <ArrowRightIcon
                  size={12}
                  aria-hidden="true"
                  className="shrink-0 text-success transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </p>
            </div>
          </Link>

          {/* KPI 4: Mes actual (Facturado, Ganancia Neta, Cobrado y Por cobrar CLP) */}
          <div className="flex min-w-0 flex-col justify-between rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)] sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-muted-foreground">
                Mes actual (CLP)
              </span>
              <CurrencyDollarIcon
                size={16}
                className="shrink-0 text-success"
                aria-hidden="true"
              />
            </div>

            <div className="mt-2 min-w-0">
              <p className="text-[11px] font-medium text-muted-foreground">
                Facturado del mes
              </p>
              <p className="truncate font-mono text-lg leading-tight font-bold text-foreground tabular-clp sm:text-xl">
                <ClpAmount amount={billedClp} />
              </p>
              <div className="mt-1.5 space-y-0.5 border-t border-border/70 pt-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted-foreground">
                    Ganancia neta est.
                  </span>
                  <ClpAmount
                    amount={summary.currentMonthNetProfitClp}
                    className={cn(
                      "shrink-0 font-semibold",
                      summary.currentMonthNetProfitClp < 0
                        ? "text-destructive"
                        : "text-success"
                    )}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted-foreground">Cobrado</span>
                  <ClpAmount
                    amount={summary.currentMonthRevenueClp}
                    className="shrink-0 font-medium text-foreground"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted-foreground">
                    Por cobrar
                  </span>
                  <ClpAmount
                    amount={pendingClp}
                    className={cn(
                      "shrink-0 font-medium",
                      pendingClp > 0 ? "text-warning" : "text-success"
                    )}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PANELES OPERATIVOS (Solicitudes recientes + Órdenes activas prioritarias) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* PANEL A: Solicitudes recientes sin atender */}
        <section
          aria-labelledby="dashboard-requests-heading"
          className="flex min-w-0 flex-col rounded-lg border border-border bg-card shadow-[var(--shadow-xs)] xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <h2
                id="dashboard-requests-heading"
                className="truncate font-heading text-sm font-semibold text-brand-slate sm:text-[15px]"
              >
                Solicitudes recientes sin atender
              </h2>
              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-muted px-1.5 font-mono text-[11px] font-semibold text-foreground tabular-clp">
                {summary.recentReviewRequests.length}
              </span>
            </div>
            <Link
              href="/admin/solicitudes"
              className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline md:min-h-8"
            >
              Ver todas
              <ArrowRightIcon size={13} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          {summary.recentReviewRequests.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<TrayIcon size={20} aria-hidden="true" />}
                title="No hay solicitudes nuevas pendientes"
                description="Todas las solicitudes recibidas desde el Sitio Público ya fueron atendidas."
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {summary.recentReviewRequests.map((req) => {
                const whatsappHref = buildWhatsappUrl(
                  req.clientPhone,
                  `Hola ${req.clientName}, te escribimos desde SupportTechnical respecto a tu solicitud de revisión (${EQUIPMENT_CATEGORY_LABELS[req.equipmentCategory]}).`
                );

                return (
                  <li
                    key={req.id}
                    className="space-y-2 px-4 py-3 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {req.clientName}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <EquipmentCategoryIcon
                            category={req.equipmentCategory}
                            className="size-3.5 shrink-0 text-primary"
                          />
                          <span className="truncate">
                            {EQUIPMENT_CATEGORY_LABELS[req.equipmentCategory]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0 tabular-clp">
                            {formatDateCl(req.createdAt)}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <DeliveryModeBadge mode={req.deliveryMode} />
                        <ReviewRequestStatusBadge status={req.status} />
                      </div>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground break-anywhere">
                      {req.problemDescription}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <Button
                        variant="whatsapp-outline"
                        size="xs"
                        className="min-h-11 px-3 text-xs md:min-h-8 md:px-2.5"
                        nativeButton={false}
                        render={
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                          />
                        }
                      >
                        <WhatsappBrandIcon className="size-3.5" />
                        WhatsApp
                      </Button>

                      <Link
                        href={`/admin/solicitudes?focus=${req.id}`}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 md:min-h-8 md:px-2"
                      >
                        Atender / Convertir
                        <ArrowRightIcon size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* PANEL B: Órdenes activas prioritarias (Tabla >= 768px / Tarjetas 3 líneas < 768px) */}
        <section
          aria-labelledby="dashboard-orders-heading"
          className="flex min-w-0 flex-col rounded-lg border border-border bg-card shadow-[var(--shadow-xs)] xl:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <h2
                id="dashboard-orders-heading"
                className="truncate font-heading text-sm font-semibold text-brand-slate sm:text-[15px]"
              >
                Órdenes activas prioritarias
              </h2>
              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-muted px-1.5 font-mono text-[11px] font-semibold text-foreground tabular-clp">
                {summary.priorityActiveOrders.length}
              </span>
            </div>
            <Link
              href="/admin/ordenes"
              className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline md:min-h-8"
            >
              Ver todas
              <ArrowRightIcon size={13} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          {summary.priorityActiveOrders.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<ClipboardTextIcon size={20} aria-hidden="true" />}
                title="Sin órdenes activas en este momento"
                description="Crea una nueva orden de servicio o convierte una solicitud de revisión."
                action={
                  <Button
                    variant="default"
                    size="sm"
                    nativeButton={false}
                    render={<Link href="/admin/ordenes?nueva=1" />}
                  >
                    + Nueva Orden
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              {/* DESKTOP / TABLET (>= 768px): Tabla HTML semántica densa (4 columnas equilibradas) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-border bg-muted text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      <th scope="col" className="px-4 py-2.5">
                        Orden
                      </th>
                      <th scope="col" className="px-3 py-2.5">
                        Equipo y cliente
                      </th>
                      <th scope="col" className="px-3 py-2.5">
                        Estado
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Total y pago
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {summary.priorityActiveOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="h-11 transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-2.5 align-middle whitespace-nowrap">
                          <Link
                            href={`/admin/ordenes/${order.id}`}
                            className="font-mono text-xs font-semibold text-primary underline-offset-4 hover:underline tabular-clp"
                          >
                            {order.code}
                          </Link>
                        </td>
                        <td className="max-w-[260px] px-3 py-2.5 align-middle">
                          <Link
                            href={`/admin/ordenes/${order.id}`}
                            className="block min-w-0"
                          >
                            <p className="truncate font-medium text-foreground">
                              {order.equipment.brand} {order.equipment.model}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {order.client.fullName}
                            </p>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5 align-middle">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-2.5 text-right align-middle whitespace-nowrap">
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="font-mono text-xs font-semibold text-foreground tabular-clp">
                                <ClpAmount amount={order.totalChargedClp} />
                              </span>
                              <PaymentStatusBadge status={order.paymentStatus} />
                            </div>
                            {order.balanceDueClp > 0 ? (
                              <span className="font-mono text-[11px] text-warning tabular-clp">
                                Por cobrar:{" "}
                                <ClpAmount amount={order.balanceDueClp} />
                              </span>
                            ) : (
                              <span className="font-mono text-[11px] text-success">
                                Al día
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MÓVIL (< 768px): Tarjetas operativas compactas de 3 líneas (sin scroll horizontal) */}
              <ul className="divide-y divide-border md:hidden">
                {summary.priorityActiveOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/ordenes/${order.id}`}
                      className="flex flex-col gap-1.5 px-4 py-3 transition-colors active:bg-muted/60"
                    >
                      {/* Línea 1: Código mono + Badge de estado */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-primary tabular-clp">
                          {order.code}
                        </span>
                        <OrderStatusBadge status={order.status} />
                      </div>

                      {/* Línea 2: Equipo + Cliente */}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {order.equipment.brand} {order.equipment.model}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {order.client.fullName}
                        </p>
                      </div>

                      {/* Línea 3: Total/Saldo CLP + Pago + acceso */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-mono text-xs font-semibold text-foreground tabular-clp">
                            <ClpAmount amount={order.totalChargedClp} />
                          </span>
                          {order.balanceDueClp > 0 ? (
                            <span className="font-mono text-[11px] text-warning tabular-clp">
                              Por cobrar:{" "}
                              <ClpAmount amount={order.balanceDueClp} />
                            </span>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <PaymentStatusBadge status={order.paymentStatus} />
                          <CaretRightIcon
                            size={14}
                            className="shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
