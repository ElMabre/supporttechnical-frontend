"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClipboardTextIcon,
  CpuIcon,
  PencilSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { ClientFormDialog } from "@/components/admin/clients-manager";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import {
  groupOrdersByEquipment,
  validateEquipmentForm,
  type EquipmentFormErrors,
} from "@/lib/admin/hito4a-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type ClientDetailDto,
  type Equipment,
  type EquipmentCategory,
} from "@/lib/api/types";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
  ORDER_TYPE_LABELS,
} from "@/lib/domain/labels";
import { formatDateCl } from "@/lib/formatters/clp";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";

export function ClientDetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-36 w-full rounded-lg" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton className="h-56 w-full rounded-lg" />
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
    </div>
  );
}

function EquipmentFormDialog({
  clientId,
  equipment,
  open,
  onOpenChange,
  onSaved,
}: {
  clientId: string;
  equipment: Equipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <EquipmentFormDialogInner
          key={equipment?.id ?? "new"}
          clientId={clientId}
          equipment={equipment}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function EquipmentFormDialogInner({
  clientId,
  equipment,
  onOpenChange,
  onSaved,
}: {
  clientId: string;
  equipment: Equipment | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const isEditing = Boolean(equipment);
  const [category, setCategory] = React.useState<EquipmentCategory>(
    equipment?.category ?? "NOTEBOOK"
  );
  const [brand, setBrand] = React.useState(equipment?.brand ?? "");
  const [model, setModel] = React.useState(equipment?.model ?? "");
  const [serialNumber, setSerialNumber] = React.useState(
    equipment?.serialNumber ?? ""
  );
  const [notes, setNotes] = React.useState(equipment?.notes ?? "");
  const [errors, setErrors] = React.useState<EquipmentFormErrors>({});
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateEquipmentForm({ category, brand, model });
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["category", "eq-category"],
      ["brand", "eq-brand"],
      ["model", "eq-model"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSaving(true);
    try {
      if (equipment) {
        await apiClient.admin.equipments.update(equipment.id, {
          category,
          brand: brand.trim(),
          model: model.trim(),
          serialNumber: serialNumber.trim() || null,
          notes: notes.trim() || null,
        });
        toast.success("Equipo actualizado correctamente.");
      } else {
        await apiClient.admin.equipments.create({
          clientId,
          category,
          brand: brand.trim(),
          model: model.trim(),
          serialNumber: serialNumber.trim() || null,
          notes: notes.trim() || null,
        });
        toast.success("Equipo registrado correctamente.");
      }
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible guardar el equipo."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Editar equipo" : "Agregar equipo"}
        </DialogTitle>
        <DialogDescription>
          Asocia equipos recurrentes al cliente para conservar su historial
          técnico completo.
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1">
          <Label htmlFor="eq-category" className="text-xs font-medium">
            Categoría *
          </Label>
          <Select
            value={category}
            onValueChange={(val) => {
              if (val) setCategory(val as EquipmentCategory);
            }}
            disabled={saving}
          >
            <SelectTrigger
              id="eq-category"
              className="h-11 w-full border-border-strong bg-card sm:h-9"
            >
              <SelectValue>{EQUIPMENT_CATEGORY_LABELS[category]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {EQUIPMENT_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {EQUIPMENT_CATEGORY_LABELS[cat]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="eq-brand" className="text-xs font-medium">
              Marca *
            </Label>
            <Input
              id="eq-brand"
              value={brand}
              onChange={(event) => {
                setBrand(event.target.value);
                setErrors((prev) => ({ ...prev, brand: undefined }));
              }}
              placeholder="Ej. Lenovo, ASUS, Sony"
              aria-invalid={Boolean(errors.brand)}
              aria-describedby={errors.brand ? "eq-brand-error" : undefined}
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={saving}
            />
            {errors.brand ? (
              <p id="eq-brand-error" className="text-xs text-destructive">
                {errors.brand}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="eq-model" className="text-xs font-medium">
              Modelo *
            </Label>
            <Input
              id="eq-model"
              value={model}
              onChange={(event) => {
                setModel(event.target.value);
                setErrors((prev) => ({ ...prev, model: undefined }));
              }}
              placeholder="Ej. ThinkPad X1, PS5"
              aria-invalid={Boolean(errors.model)}
              aria-describedby={errors.model ? "eq-model-error" : undefined}
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={saving}
            />
            {errors.model ? (
              <p id="eq-model-error" className="text-xs text-destructive">
                {errors.model}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="eq-serial" className="text-xs font-medium">
            Número de serie (opcional)
          </Label>
          <Input
            id="eq-serial"
            value={serialNumber}
            onChange={(event) => setSerialNumber(event.target.value)}
            placeholder="Ej. S/N PF4A9821"
            className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-xs"
            disabled={saving}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="eq-notes" className="text-xs font-medium">
            Observaciones técnicas (opcional)
          </Label>
          <Textarea
            id="eq-notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ej. SSD NVMe 1TB, 16GB RAM DDR5, rayón leve en tapa..."
            className="border-border-strong bg-card md:text-sm"
            disabled={saving}
          />
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-9"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 sm:min-h-9"
            disabled={saving}
          >
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Agregar equipo"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function ClientDetailView({ clientId }: { clientId: string }) {
  const [detail, setDetail] = React.useState<ClientDetailDto | null>(null);
  const [notFoundError, setNotFoundError] = React.useState(false);
  const [editClientOpen, setEditClientOpen] = React.useState(false);
  const [equipmentModal, setEquipmentModal] = React.useState<{
    open: boolean;
    equipment: Equipment | null;
  }>({ open: false, equipment: null });

  const reqIdRef = React.useRef(0);

  const loadClient = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.clients
      .getById(clientId)
      .then((data) => {
        if (reqId !== reqIdRef.current) return;
        setDetail(data);
        setNotFoundError(false);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setNotFoundError(true);
      });
  }, [clientId]);

  React.useEffect(() => {
    loadClient();
    const unsubscribe = subscribeMockStore(() => {
      loadClient();
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [loadClient]);

  if (notFoundError) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
        <EmptyState
          icon={<CpuIcon size={22} aria-hidden="true" />}
          title="Cliente no encontrado"
          description="El cliente solicitado no existe o fue removido del directorio."
          action={
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/admin/clientes" />}
            >
              <ArrowLeftIcon size={14} aria-hidden="true" />
              Volver a Clientes
            </Button>
          }
        />
      </div>
    );
  }

  if (!detail) {
    return <ClientDetailSkeleton />;
  }

  const equipmentGroups = groupOrdersByEquipment(
    detail.equipments,
    detail.orders
  );
  const whatsappHref = buildWhatsappUrl(
    detail.phone,
    `Hola ${detail.fullName}, te escribimos desde SupportTechnical.`
  );

  return (
    <div className="space-y-4">
      {/* Navegación de regreso */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/admin/clientes"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground md:min-h-8"
        >
          <ArrowLeftIcon size={14} aria-hidden="true" />
          Volver al directorio de clientes
        </Link>
      </div>

      {/* Cabecera de ficha del cliente */}
      <section className="rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <h2 className="font-heading text-xl font-bold tracking-tight text-brand-slate">
              {detail.fullName}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="font-mono font-medium text-foreground tabular-clp">
                {detail.phone}
              </span>
              <span>{detail.email ?? "Sin correo electrónico"}</span>
              <span className="tabular-clp">
                Cliente desde {formatDateCl(detail.createdAt)}
              </span>
            </div>
            {detail.notes ? (
              <p className="max-w-2xl rounded-md bg-muted/60 px-3 py-2 text-xs text-foreground break-anywhere">
                <span className="font-semibold text-muted-foreground">
                  Notas:{" "}
                </span>
                {detail.notes}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="whatsapp-outline"
              size="sm"
              className="min-h-11 sm:min-h-9"
              nativeButton={false}
              render={
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <WhatsappBrandIcon className="size-4" />
              WhatsApp
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 sm:min-h-9"
              onClick={() => setEditClientOpen(true)}
            >
              <PencilSimpleIcon size={15} aria-hidden="true" />
              Editar datos
            </Button>

            <Button
              variant="default"
              size="sm"
              className="min-h-11 font-semibold sm:min-h-9"
              nativeButton={false}
              render={<Link href={`/admin/ordenes/nueva?clientId=${detail.id}`} />}
            >
              <PlusIcon size={15} weight="bold" aria-hidden="true" />
              Nueva Orden
            </Button>
          </div>
        </div>
      </section>

      {/* Equipos e Historial por Equipo */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-semibold text-brand-slate">
              Equipos registrados e historial ({detail.equipments.length})
            </h3>
            <p className="text-xs text-muted-foreground">
              Cada equipo conserva el registro completo de sus Órdenes de Servicio.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 sm:min-h-9"
            onClick={() => setEquipmentModal({ open: true, equipment: null })}
          >
            <PlusIcon size={15} weight="bold" aria-hidden="true" />
            Agregar Equipo
          </Button>
        </div>

        {equipmentGroups.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
            <EmptyState
              icon={<CpuIcon size={22} aria-hidden="true" />}
              title="Este cliente aún no tiene equipos registrados"
              description="Registra un PC, notebook, consola o periférico para vincularle Órdenes de Servicio."
              action={
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() =>
                    setEquipmentModal({ open: true, equipment: null })
                  }
                >
                  + Agregar Equipo
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            {equipmentGroups.map(({ equipment, orders }) => (
              <article
                key={equipment.id}
                className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]"
              >
                <div className="flex flex-col gap-3 border-b border-border bg-muted/35 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">
                      <EquipmentCategoryIcon
                        category={equipment.category}
                        className="size-5"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-heading text-sm font-bold text-brand-slate sm:text-base">
                          {equipment.brand} {equipment.model}
                        </h4>
                        <span className="rounded bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border">
                          {EQUIPMENT_CATEGORY_LABELS[equipment.category]}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        {equipment.serialNumber ? (
                          <span className="font-mono break-anywhere">
                            S/N: {equipment.serialNumber}
                          </span>
                        ) : (
                          <span>Sin número de serie</span>
                        )}
                        <span className="tabular-clp">
                          {orders.length}{" "}
                          {orders.length === 1 ? "orden" : "órdenes"}
                        </span>
                      </div>
                      {equipment.notes ? (
                        <p className="mt-1 text-xs text-muted-foreground break-anywhere">
                          {equipment.notes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="min-h-11 px-3 sm:min-h-8 sm:px-2.5"
                      onClick={() =>
                        setEquipmentModal({ open: true, equipment })
                      }
                    >
                      <PencilSimpleIcon size={14} aria-hidden="true" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      className="min-h-11 border-primary/30 px-3 font-semibold text-primary hover:bg-primary/10 sm:min-h-8 sm:px-2.5"
                      nativeButton={false}
                      render={
                        <Link
                          href={`/admin/ordenes/nueva?clientId=${detail.id}&equipmentId=${equipment.id}`}
                        />
                      }
                    >
                      <PlusIcon size={13} weight="bold" aria-hidden="true" />
                      Nueva Orden
                    </Button>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="flex items-center gap-2 px-4 py-3 text-xs text-muted-foreground">
                    <ClipboardTextIcon size={15} aria-hidden="true" />
                    <span>
                      Sin órdenes históricas registradas para este equipo.
                    </span>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {orders.map((order) => (
                      <li key={order.id}>
                        <Link
                          href={`/admin/ordenes/${order.id}`}
                          className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-primary tabular-clp">
                                {order.code}
                              </span>
                              <span className="text-xs font-medium text-foreground">
                                {ORDER_TYPE_LABELS[order.orderType]}
                              </span>
                              <span className="text-xs text-muted-foreground tabular-clp">
                                · {formatDateCl(order.createdAt)}
                              </span>
                              {order.archivedAt ? (
                                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                                  Archivada
                                </span>
                              ) : null}
                            </div>
                            <p className="line-clamp-1 text-xs text-muted-foreground break-anywhere">
                              {order.reportedIssue}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                            <OrderStatusBadge status={order.status} />
                            <div className="flex items-center gap-1.5">
                              <ClpAmount
                                amount={order.totalChargedClp}
                                className="text-xs font-semibold text-foreground"
                              />
                              <PaymentStatusBadge status={order.paymentStatus} />
                            </div>
                            <ArrowRightIcon
                              size={14}
                              className="hidden text-muted-foreground sm:inline"
                              aria-hidden="true"
                            />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <ClientFormDialog
        client={detail}
        open={editClientOpen}
        onOpenChange={setEditClientOpen}
        onSaved={() => loadClient()}
      />

      <EquipmentFormDialog
        clientId={detail.id}
        equipment={equipmentModal.equipment}
        open={equipmentModal.open}
        onOpenChange={(open) =>
          setEquipmentModal((prev) => ({ ...prev, open }))
        }
        onSaved={() => loadClient()}
      />
    </div>
  );
}
