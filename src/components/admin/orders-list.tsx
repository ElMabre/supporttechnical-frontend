"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CaretRightIcon,
  ClipboardTextIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { NewOrderDialog } from "@/components/admin/new-order-dialog";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { ListPagination } from "@/components/shared/list-pagination";
import {
  DeliveryModeBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type {
  OrderStatus,
  OrderType,
  ServiceOrderSummaryDto,
} from "@/lib/api/types";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
} from "@/lib/domain/labels";
import { paginateItems } from "@/lib/admin/hito5-cms-helpers";
import { formatDateCl } from "@/lib/formatters/clp";

const ORDER_TYPES = Object.keys(ORDER_TYPE_LABELS) as OrderType[];

function isOrderStatus(value: string | null): value is OrderStatus {
  return value !== null && ORDER_STATUSES.includes(value as OrderStatus);
}

export function OrdersListSkeleton() {
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-border bg-card p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-9 w-full lg:w-72" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
      </div>
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

export function OrdersList() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const urlStatus = searchParams.get("status");
  const statusFilter: OrderStatus | "ALL" = isOrderStatus(urlStatus)
    ? urlStatus
    : "ALL";
  const newDialogOpen = searchParams.get("nueva") === "1";

  const [query, setQuery] = React.useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = React.useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const [typeFilter, setTypeFilter] = React.useState<OrderType | "ALL">("ALL");
  const [includeArchived, setIncludeArchived] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [orders, setOrders] = React.useState<ServiceOrderSummaryDto[] | null>(
    null
  );
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const reqIdRef = React.useRef(0);

  const loadOrders = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.orders
      .list({
        query,
        status: statusFilter,
        orderType: typeFilter,
        includeArchived,
      })
      .then((list) => {
        if (reqId !== reqIdRef.current) return;
        setOrders(list);
        setLoadError(null);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setLoadError("No se pudo cargar el listado de órdenes de servicio.");
        setOrders([]);
      });
  }, [query, statusFilter, typeFilter, includeArchived]);

  React.useEffect(() => {
    loadOrders();
    const unsubscribe = subscribeMockStore(() => {
      loadOrders();
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [loadOrders]);

  const syncStatusUrl = (nextStatus: OrderStatus | "ALL") => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextStatus === "ALL") {
      params.delete("status");
    } else {
      params.set("status", nextStatus);
    }
    params.delete("nueva");
    const qs = params.toString();
    router.replace(qs ? `/admin/ordenes?${qs}` : "/admin/ordenes", {
      scroll: false,
    });
  };

  const clearAllFilters = () => {
    setQuery("");
    setTypeFilter("ALL");
    setIncludeArchived(false);
    router.replace("/admin/ordenes", { scroll: false });
  };

  const handleCloseNewDialog = (open: boolean) => {
    if (!open && searchParams.get("nueva") === "1") {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("nueva");
      const qs = params.toString();
      router.replace(qs ? `/admin/ordenes?${qs}` : "/admin/ordenes", {
        scroll: false,
      });
    }
  };

  if (loadError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
      >
        <span>{loadError}</span>
        <Button type="button" variant="outline" size="sm" onClick={loadOrders}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (orders === null) {
    return <OrdersListSkeleton />;
  }

  const hasActiveFilters =
    Boolean(query.trim()) ||
    statusFilter !== "ALL" ||
    typeFilter !== "ALL" ||
    includeArchived;

  const paginatedOrders = paginateItems(orders, page, 20);

  return (
    <div className="space-y-4">
      {/* Barra de herramientas unificada */}
      <section
        aria-label="Filtros de órdenes de servicio"
        className="space-y-3 rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative flex-1 xl:max-w-sm">
            <MagnifyingGlassIcon
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por código ST-2026-..., cliente o equipo..."
              aria-label="Buscar órdenes de servicio"
              className="h-11 border-border-strong bg-background pl-9 md:h-9 md:text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                if (val) syncStatusUrl(val as OrderStatus | "ALL");
              }}
            >
              <SelectTrigger
                aria-label="Filtrar por estado de orden"
                className="h-11 min-w-44 border-border-strong bg-background sm:h-9"
              >
                <SelectValue>
                  {statusFilter === "ALL"
                    ? "Estado: Todos"
                    : ORDER_STATUS_LABELS[statusFilter]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Estado: Todos</SelectItem>
                {ORDER_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {ORDER_STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={typeFilter}
              onValueChange={(val) => {
                if (val) setTypeFilter(val as OrderType | "ALL");
              }}
            >
              <SelectTrigger
                aria-label="Filtrar por tipo de trabajo"
                className="h-11 min-w-40 border-border-strong bg-background sm:h-9"
              >
                <SelectValue>
                  {typeFilter === "ALL"
                    ? "Tipo: Todos"
                    : ORDER_TYPE_LABELS[typeFilter]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tipo: Todos</SelectItem>
                {ORDER_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {ORDER_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex min-h-11 items-center gap-2 rounded-md border border-border bg-background px-3 sm:min-h-9">
              <Switch
                id="orders-show-archived"
                checked={includeArchived}
                onCheckedChange={setIncludeArchived}
              />
              <Label
                htmlFor="orders-show-archived"
                className="cursor-pointer text-xs font-medium text-muted-foreground"
              >
                Mostrar archivadas
              </Label>
            </div>

            <Button
              variant="default"
              className="min-h-11 shrink-0 font-semibold sm:min-h-9"
              nativeButton={false}
              render={<Link href="/admin/ordenes/nueva" />}
            >
              <PlusIcon size={15} weight="bold" aria-hidden="true" />
              Nueva Orden
            </Button>
          </div>
        </div>
      </section>

      {/* Listado */}
      {orders.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={<ClipboardTextIcon size={22} aria-hidden="true" />}
            title={
              hasActiveFilters
                ? "No se encontraron órdenes con los filtros actuales"
                : "Aún no hay Órdenes de Servicio"
            }
            description={
              hasActiveFilters
                ? "Limpia la búsqueda o ajusta los filtros de estado y tipo para ver más resultados."
                : "Crea una nueva orden o convierte una Solicitud de Revisión desde la bandeja."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearAllFilters}
                >
                  Limpiar filtros
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/admin/ordenes/nueva" />}
                >
                  + Nueva Orden
                </Button>
              )
            }
          />
        </div>
      ) : (
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]">
          {/* DESKTOP (>= 768px): Tabla operativa densa */}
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
                    Modalidad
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
                {paginatedOrders.items.map((order) => (
                  <tr
                    key={order.id}
                    className="h-12 transition-colors hover:bg-muted/35"
                  >
                    <td className="px-4 py-2.5 align-middle whitespace-nowrap">
                      <div className="flex flex-col">
                        <Link
                          href={`/admin/ordenes/${order.id}`}
                          className="font-mono text-xs font-semibold text-primary underline-offset-4 hover:underline tabular-clp"
                        >
                          {order.code}
                        </Link>
                        <span className="text-[11px] text-muted-foreground tabular-clp">
                          {ORDER_TYPE_LABELS[order.orderType]} ·{" "}
                          {formatDateCl(order.createdAt)}
                        </span>
                      </div>
                    </td>

                    <td className="max-w-[260px] px-3 py-2.5 align-middle">
                      <Link
                        href={`/admin/ordenes/${order.id}`}
                        className="block min-w-0 font-medium text-foreground hover:text-primary"
                      >
                        <span className="block truncate">
                          {order.equipment.brand} {order.equipment.model}
                        </span>
                      </Link>
                      <Link
                        href={`/admin/clientes/${order.client.id}`}
                        className="block truncate text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                      >
                        {order.client.fullName}
                      </Link>
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <DeliveryModeBadge mode={order.deliveryMode} />
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        {order.archivedAt ? (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                            Archivada
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-2.5 text-right align-middle whitespace-nowrap">
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center justify-end gap-1.5">
                          <ClpAmount
                            amount={order.totalChargedClp}
                            className="text-xs font-semibold text-foreground"
                          />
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

          {/* MÓVIL (< 768px): Tarjetas compactas de 3 líneas */}
          <ul className="divide-y divide-border md:hidden">
            {paginatedOrders.items.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/ordenes/${order.id}`}
                  className="flex flex-col gap-1.5 px-4 py-3.5 transition-colors active:bg-muted/60"
                >
                  {/* Línea 1: Código + Badge Estado */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary tabular-clp">
                        {order.code}
                      </span>
                      {order.archivedAt ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                          Archivada
                        </span>
                      ) : null}
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  {/* Línea 2: Equipo + Cliente + Modalidad */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {order.equipment.brand} {order.equipment.model}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {order.client.fullName} ·{" "}
                        {ORDER_TYPE_LABELS[order.orderType]}
                      </p>
                    </div>
                    <DeliveryModeBadge mode={order.deliveryMode} />
                  </div>

                  {/* Línea 3: Total + Por cobrar + Pago */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <ClpAmount
                        amount={order.totalChargedClp}
                        className="text-xs font-semibold text-foreground"
                      />
                      {order.balanceDueClp > 0 ? (
                        <span className="font-mono text-[11px] text-warning tabular-clp">
                          Por cobrar: <ClpAmount amount={order.balanceDueClp} />
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] text-success">
                          Al día
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <CaretRightIcon
                        size={14}
                        className="text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <ListPagination
            currentPage={paginatedOrders.currentPage}
            totalPages={paginatedOrders.totalPages}
            startIndex={paginatedOrders.startIndex}
            endIndex={paginatedOrders.endIndex}
            total={paginatedOrders.total}
            singularLabel="orden"
            pluralLabel="órdenes"
            onPageChange={setPage}
          />
        </section>
      )}

      <NewOrderDialog
        open={newDialogOpen}
        onOpenChange={handleCloseNewDialog}
        onCreated={(orderId) => router.push(`/admin/ordenes/${orderId}`)}
      />
    </div>
  );
}
