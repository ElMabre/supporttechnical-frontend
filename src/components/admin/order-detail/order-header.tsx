"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArchiveIcon,
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { copyTextWithFallback } from "@/lib/admin/hito4a-helpers";
import { formatCountEs } from "@/lib/admin/hito5-cms-helpers";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type OrderStatus,
  type ServiceOrderDetailDto,
} from "@/lib/api/types";
import {
  EQUIPMENT_CATEGORY_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from "@/lib/domain/labels";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";
import { cn } from "@/lib/utils";

export function OrderHeader({
  order,
  onOrderUpdated,
}: {
  order: ServiceOrderDetailDto;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const isCancelledTerminal = order.status === "CANCELLED";
  const [updatingStatus, setUpdatingStatus] = React.useState(false);
  const [copyState, setCopyState] = React.useState<"idle" | "copying" | "copied">(
    "idle"
  );
  const [archiveDialogOpen, setArchiveDialogOpen] = React.useState(false);
  const [archiving, setArchiving] = React.useState(false);

  const [cancelDialogOpen, setCancelDialogOpen] = React.useState(false);
  const [nonRecoverableIds, setNonRecoverableIds] = React.useState<Set<string>>(
    () => new Set()
  );

  const inventoryParts = React.useMemo(
    () => order.partItems.filter((p) => p.sourceType === "INVENTORY"),
    [order.partItems]
  );

  const handleStatusSelect = async (nextStatus: OrderStatus) => {
    if (nextStatus === order.status) return;

    if (nextStatus === "CANCELLED") {
      setNonRecoverableIds(new Set());
      setCancelDialogOpen(true);
      return;
    }

    setUpdatingStatus(true);
    try {
      const updated = await apiClient.admin.orders.update(order.id, {
        status: nextStatus,
      });
      onOrderUpdated(updated);
      toast.success(
        `Estado actualizado a "${ORDER_STATUS_LABELS[nextStatus]}".`
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible cambiar el estado de la orden."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmCancel = async () => {
    setUpdatingStatus(true);
    try {
      const updated = await apiClient.admin.orders.update(order.id, {
        status: "CANCELLED",
        nonRecoverablePartIds: Array.from(nonRecoverableIds),
      });
      onOrderUpdated(updated);
      setCancelDialogOpen(false);
      const returnedCount = inventoryParts.length - nonRecoverableIds.size;
      toast.success(
        returnedCount > 0
          ? `Orden cancelada. Se ${returnedCount === 1 ? "reintegró" : "reintegraron"} ${formatCountEs(returnedCount, "ítem", "ítems")} al inventario.`
          : "Orden marcada como Cancelado / No Reparado."
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible cancelar la orden."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCopyWhatsappSummary = async () => {
    setCopyState("copying");
    try {
      const { text } = await apiClient.admin.orders.getWhatsappSummary(order.id);
      await copyTextWithFallback(text);
      setCopyState("copied");
      toast.success("Resumen copiado y listo para pegar en WhatsApp.");
      window.setTimeout(() => {
        setCopyState("idle");
      }, 2200);
    } catch (err) {
      setCopyState("idle");
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible copiar el resumen al portapapeles."
      );
    }
  };

  const handleToggleArchive = async () => {
    setArchiving(true);
    try {
      const updated = await apiClient.admin.orders.archive(order.id);
      onOrderUpdated(updated);
      setArchiveDialogOpen(false);
      toast.success(
        updated.archivedAt
          ? `Orden ${order.code} archivada correctamente.`
          : `Orden ${order.code} restaurada al listado activo.`
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible actualizar el archivo de la orden."
      );
    } finally {
      setArchiving(false);
    }
  };

  const whatsappClientHref = buildWhatsappUrl(
    order.client.phone,
    `Hola ${order.client.fullName}, te escribimos desde SupportTechnical respecto a tu orden ${order.code} (${order.equipment.brand} ${order.equipment.model}).`
  );

  return (
    <>
      <section
        aria-label="Cabecera de Orden de Servicio"
        className="sticky top-14 z-10 -mx-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur-sm lg:-mx-6 lg:px-6"
      >
        <div className="space-y-3">
          {/* Fila superior: volver + código + acciones principales */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin/ordenes"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:min-h-8"
                >
                  <ArrowLeftIcon size={13} aria-hidden="true" />
                  Órdenes
                </Link>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
                <span className="font-mono text-sm font-bold text-brand-slate tabular-clp sm:text-base">
                  {order.code}
                </span>
                <OrderStatusBadge status={order.status} />
                {order.archivedAt ? (
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground uppercase">
                    Archivada
                  </span>
                ) : null}
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                  <EquipmentCategoryIcon
                    category={order.equipment.category}
                    className="size-3.5 shrink-0 text-primary"
                  />
                  <span className="min-w-0 break-anywhere">
                    {order.equipment.brand} {order.equipment.model}
                  </span>
                  <span className="hidden shrink-0 text-muted-foreground sm:inline">
                    ({EQUIPMENT_CATEGORY_LABELS[order.equipment.category]})
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <Link
                  href={`/admin/clientes/${order.client.id}`}
                  className="font-medium text-primary underline-offset-4 hover:underline break-anywhere"
                >
                  {order.client.fullName}
                </Link>
                <span className="hidden font-mono tabular-clp sm:inline">
                  ({order.client.phone})
                </span>
              </div>
            </div>

            {/* Acciones derechas */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Indicador financiero rápido */}
              <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs">
                <div className="flex flex-col text-right leading-tight">
                  <span className="font-mono font-semibold text-foreground tabular-clp">
                    <ClpAmount amount={order.totalChargedClp} />
                  </span>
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
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>

              {/* Selector de estado (bloqueado en estado terminal CANCELLED) */}
              <Select
                value={order.status}
                onValueChange={(val) => {
                  if (val) void handleStatusSelect(val as OrderStatus);
                }}
                disabled={updatingStatus || isCancelledTerminal}
              >
                <SelectTrigger
                  aria-label={
                    isCancelledTerminal
                      ? "Estado terminal Cancelado / No Reparado"
                      : "Cambiar estado de la orden"
                  }
                  title={
                    isCancelledTerminal
                      ? "Estado terminal: una orden cancelada no puede reabrirse"
                      : undefined
                  }
                  className="h-11 min-w-44 border-border-strong bg-card sm:h-9"
                >
                  <SelectValue>{ORDER_STATUS_LABELS[order.status]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ORDER_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {ORDER_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* WhatsApp directo al cliente (outline verde) */}
              <Button
                variant="whatsapp-outline"
                size="sm"
                className="min-h-11 sm:min-h-9"
                nativeButton={false}
                render={
                  <a
                    href={whatsappClientHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsappBrandIcon className="size-4" />
                <span className="hidden sm:inline">Chat</span>
              </Button>

              {/* Copiar resumen para WhatsApp (ancho estable sin CLS) */}
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={copyState === "copying"}
                onClick={() => void handleCopyWhatsappSummary()}
                className={cn(
                  "min-h-11 min-w-[218px] justify-center font-semibold sm:min-h-9",
                  copyState === "copied" &&
                    "bg-success text-white hover:bg-success/90"
                )}
              >
                {copyState === "copied" ? (
                  <>
                    <CheckIcon size={15} weight="bold" aria-hidden="true" />
                    <span>¡Resumen copiado!</span>
                  </>
                ) : (
                  <>
                    <CopyIcon size={15} aria-hidden="true" />
                    <span>Copiar resumen para WhatsApp</span>
                  </>
                )}
              </Button>

              {/* Archivar / Desarchivar */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11 shrink-0 sm:size-9"
                aria-label={
                  order.archivedAt ? "Restaurar orden archivada" : "Archivar orden"
                }
                title={order.archivedAt ? "Restaurar orden" : "Archivar orden"}
                onClick={() => setArchiveDialogOpen(true)}
              >
                {order.archivedAt ? (
                  <ArrowCounterClockwiseIcon size={16} aria-hidden="true" />
                ) : (
                  <ArchiveIcon size={16} aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Confirmación de Archivar */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {order.archivedAt
                ? `¿Restaurar la orden ${order.code}?`
                : `¿Archivar la orden ${order.code}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {order.archivedAt
                ? "La orden volverá a mostrarse en el listado activo y se incluirá nuevamente en los indicadores del Dashboard."
                : "El archivo realiza un borrado lógico para conservar el historial técnico del equipo. Puedes consultarla activando 'Mostrar archivadas'."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {!order.archivedAt && order.hasPublishedGalleryCase ? (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
              <WarningIcon
                size={16}
                weight="fill"
                className="mt-0.5 shrink-0 text-warning"
                aria-hidden="true"
              />
              <span>
                Esta orden tiene un <strong>Caso de Galería Publicado</strong> en
                el Sitio Público. Archivar la orden no borra el caso publicado,
                pero recuerda gestionarlo en la pestaña Redes y Galería o CMS.
              </span>
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel
              className="min-h-11 sm:min-h-9"
              disabled={archiving}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant={order.archivedAt ? "default" : "destructive"}
              className="min-h-11 sm:min-h-9"
              disabled={archiving}
              onClick={() => void handleToggleArchive()}
            >
              {archiving
                ? "Procesando..."
                : order.archivedAt
                  ? "Restaurar orden"
                  : "Archivar orden"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmación de Cancelar / Reintegro de inventario */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirmar Cancelado / No Reparado
            </AlertDialogTitle>
            <AlertDialogDescription>
              {inventoryParts.length > 0
                ? "Al cancelar la orden, los ítems provenientes de Inventario se reintegrarán automáticamente al stock con movimiento 'Reintegro', salvo los que marques como no recuperables."
                : "¿Seguro deseas marcar esta orden como Cancelado / No Reparado?"}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {inventoryParts.length > 0 ? (
            <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs font-semibold text-foreground">
                Ítems de Inventario asignados ({inventoryParts.length}):
              </p>
              <ul className="space-y-2">
                {inventoryParts.map((part) => {
                  const checked = nonRecoverableIds.has(part.id);
                  return (
                    <li
                      key={part.id}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <label className="flex cursor-pointer items-start gap-2">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(nextChecked) => {
                            setNonRecoverableIds((prev) => {
                              const next = new Set(prev);
                              if (nextChecked) {
                                next.add(part.id);
                              } else {
                                next.delete(part.id);
                              }
                              return next;
                            });
                          }}
                        />
                        <span>
                          <span className="font-medium text-foreground">
                            {part.partNameSnapshot} (x{part.quantity})
                          </span>
                          <span className="block text-[11px] text-muted-foreground">
                            Marcar como no recuperable (no reintegrar stock)
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel
              className="min-h-11 sm:min-h-9"
              disabled={updatingStatus}
            >
              Volver
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11 sm:min-h-9"
              disabled={updatingStatus}
              onClick={() => void handleConfirmCancel()}
            >
              {updatingStatus ? "Cancelando..." : "Confirmar cancelación"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
