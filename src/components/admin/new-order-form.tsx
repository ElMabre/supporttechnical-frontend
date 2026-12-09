"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftIcon,
  CpuIcon,
  PlusIcon,
  UserCheckIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import {
  validateNewOrderForm,
  type NewOrderFormErrors,
} from "@/lib/admin/hito4a-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type Client,
  type DeliveryMode,
  type Equipment,
  type EquipmentCategory,
  type OrderType,
} from "@/lib/api/types";
import {
  DELIVERY_MODE_LABELS,
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
  ORDER_TYPE_LABELS,
} from "@/lib/domain/labels";
import { cn } from "@/lib/utils";

const ORDER_TYPES = Object.keys(ORDER_TYPE_LABELS) as OrderType[];
const DELIVERY_MODES = Object.keys(DELIVERY_MODE_LABELS) as DeliveryMode[];

export function NewOrderFormSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-96 w-full rounded-lg" />
    </div>
  );
}

export function NewOrderForm({
  initialClientId,
  initialEquipmentId,
  onCreated,
  onCancel,
  compact = false,
}: {
  initialClientId?: string;
  initialEquipmentId?: string;
  onCreated: (orderId: string) => void;
  onCancel?: () => void;
  compact?: boolean;
}) {
  const [clients, setClients] = React.useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = React.useState(true);
  const [clientMode, setClientMode] = React.useState<"existing" | "new">(
    "existing"
  );
  const [clientId, setClientId] = React.useState(initialClientId ?? "");
  const [newClientName, setNewClientName] = React.useState("");
  const [newClientPhone, setNewClientPhone] = React.useState("");
  const [newClientEmail, setNewClientEmail] = React.useState("");

  const [equipments, setEquipments] = React.useState<Equipment[]>([]);
  const [equipmentMode, setEquipmentMode] = React.useState<"existing" | "new">(
    "existing"
  );
  const [equipmentId, setEquipmentId] = React.useState(
    initialEquipmentId ?? ""
  );
  const [newEqCategory, setNewEqCategory] =
    React.useState<EquipmentCategory>("NOTEBOOK");
  const [newEqBrand, setNewEqBrand] = React.useState("");
  const [newEqModel, setNewEqModel] = React.useState("");
  const [newEqSerial, setNewEqSerial] = React.useState("");

  const [orderType, setOrderType] = React.useState<OrderType>("MAINTENANCE");
  const [deliveryMode, setDeliveryMode] =
    React.useState<DeliveryMode>("IN_PERSON");
  const [serviceAddress, setServiceAddress] = React.useState("");
  const [reportedIssue, setReportedIssue] = React.useState("");
  const [physicalCondition, setPhysicalCondition] = React.useState("");
  const [receivedAccessories, setReceivedAccessories] = React.useState("");
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = React.useState("");
  const [warrantyDays, setWarrantyDays] = React.useState("30");

  const [errors, setErrors] = React.useState<NewOrderFormErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    void apiClient.admin.clients
      .list()
      .then((list) => {
        if (!active) return;
        setClients(list);
        setLoadingClients(false);
        if (list.length === 0) {
          setClientMode("new");
          setEquipmentMode("new");
          setClientId("");
        } else if (
          initialClientId &&
          list.some((c) => c.id === initialClientId)
        ) {
          setClientId(initialClientId);
          setClientMode("existing");
        } else if (initialClientId) {
          setClientId("");
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadingClients(false);
        setServerError("No se pudo cargar el listado de clientes.");
      });
    return () => {
      active = false;
    };
  }, [initialClientId]);

  React.useEffect(() => {
    if (clientMode !== "existing" || !clientId) {
      return;
    }

    let active = true;
    void apiClient.admin.clients
      .getById(clientId)
      .then((detail) => {
        if (!active) return;
        setEquipments(detail.equipments);
        if (detail.equipments.length === 0) {
          setEquipmentMode("new");
          setEquipmentId("");
        } else if (
          initialEquipmentId &&
          detail.equipments.some((e) => e.id === initialEquipmentId)
        ) {
          setEquipmentMode("existing");
          setEquipmentId(initialEquipmentId);
        } else {
          setEquipmentMode("existing");
          setEquipmentId(detail.equipments[0].id);
        }
      })
      .catch(() => {
        if (!active) return;
        setEquipments([]);
        setEquipmentMode("new");
        setEquipmentId("");
      });
    return () => {
      active = false;
    };
  }, [clientMode, clientId, initialEquipmentId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validateNewOrderForm({
      clientMode,
      clientId,
      newClientName,
      newClientPhone,
      newClientEmail,
      equipmentMode,
      equipmentId,
      newEquipmentBrand: newEqBrand,
      newEquipmentModel: newEqModel,
      reportedIssue,
      warrantyDays,
    });
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["clientId", "no-client"],
      ["newClientName", "no-cli-name"],
      ["newClientPhone", "no-cli-phone"],
      ["newClientEmail", "no-cli-email"],
      ["equipmentId", "no-equipment"],
      ["newEquipmentBrand", "no-eq-brand"],
      ["newEquipmentModel", "no-eq-model"],
      ["reportedIssue", "no-issue"],
      ["warrantyDays", "no-warranty"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      let resolvedClientId = clientId;
      if (clientMode === "new") {
        const createdClient = await apiClient.admin.clients.create({
          fullName: newClientName.trim(),
          phone: newClientPhone.trim(),
          email: newClientEmail.trim() || null,
        });
        resolvedClientId = createdClient.id;
        // Evita duplicar el cliente si un paso posterior falla y el usuario reintenta
        setClients((prev) => [createdClient, ...prev]);
        setClientId(createdClient.id);
        setClientMode("existing");
      }

      const effectiveEquipmentMode =
        clientMode === "new" ? "new" : equipmentMode;
      let resolvedEquipmentId = equipmentId;
      if (effectiveEquipmentMode === "new") {
        const createdEq = await apiClient.admin.equipments.create({
          clientId: resolvedClientId,
          category: newEqCategory,
          brand: newEqBrand.trim(),
          model: newEqModel.trim(),
          serialNumber: newEqSerial.trim() || null,
        });
        resolvedEquipmentId = createdEq.id;
        // Evita duplicar el equipo si orders.create falla y el usuario reintenta
        setEquipments((prev) => [...prev, createdEq]);
        setEquipmentId(createdEq.id);
        setEquipmentMode("existing");
      }

      const createdOrder = await apiClient.admin.orders.create({
        clientId: resolvedClientId,
        equipmentId: resolvedEquipmentId,
        orderType,
        deliveryMode,
        serviceAddress:
          deliveryMode === "IN_PERSON" ? null : serviceAddress.trim() || null,
        reportedIssue: reportedIssue.trim(),
        physicalCondition: physicalCondition.trim() || null,
        receivedAccessories: receivedAccessories.trim() || null,
        estimatedDeliveryDate: estimatedDeliveryDate
          ? new Date(`${estimatedDeliveryDate}T18:00:00.000Z`).toISOString()
          : null,
        warrantyDays:
          warrantyDays.trim() === "" ? null : Number.parseInt(warrantyDays, 10),
      });

      toast.success(`Orden ${createdOrder.code} creada correctamente.`);
      onCreated(createdOrder.id);
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "No fue posible crear la Orden de Servicio."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingClients) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      {serverError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {serverError}
        </p>
      ) : null}

      {/* 1. Cliente */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          1. Cliente
        </legend>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={clients.length === 0 || submitting}
            aria-pressed={clientMode === "existing"}
            onClick={() => setClientMode("existing")}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors sm:min-h-9",
              clientMode === "existing"
                ? "border-primary bg-primary/10 font-semibold text-primary"
                : "border-border bg-card text-muted-foreground hover:bg-muted"
            )}
          >
            <UserCheckIcon size={15} aria-hidden="true" />
            Cliente existente
          </button>
          <button
            type="button"
            disabled={submitting}
            aria-pressed={clientMode === "new"}
            onClick={() => {
              setClientMode("new");
              setEquipments([]);
              setEquipmentId("");
              setEquipmentMode("new");
            }}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors sm:min-h-9",
              clientMode === "new"
                ? "border-primary bg-primary/10 font-semibold text-primary"
                : "border-border bg-card text-muted-foreground hover:bg-muted"
            )}
          >
            <UserPlusIcon size={15} aria-hidden="true" />
            Crear cliente nuevo
          </button>
        </div>

        {clientMode === "existing" ? (
          <div className="space-y-1">
            <Label htmlFor="no-client" className="text-xs font-medium">
              Seleccionar cliente *
            </Label>
            <Select
              value={clientId}
              onValueChange={(val) => {
                setClientId(val ?? "");
                setEquipments([]);
                setEquipmentId("");
                setEquipmentMode("new");
                setErrors((prev) => ({
                  ...prev,
                  clientId: undefined,
                  equipmentId: undefined,
                }));
              }}
              disabled={submitting}
            >
              <SelectTrigger
                id="no-client"
                aria-invalid={Boolean(errors.clientId)}
                aria-describedby={errors.clientId ? "no-client-error" : undefined}
                className="h-11 w-full border-border-strong bg-card sm:h-9"
              >
                <SelectValue placeholder="Elegir cliente del directorio...">
                  {clients.find((c) => c.id === clientId)
                    ? `${clients.find((c) => c.id === clientId)?.fullName} (${clients.find((c) => c.id === clientId)?.phone})`
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.fullName} ({c.phone})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.clientId ? (
              <p id="no-client-error" className="text-xs text-destructive">
                {errors.clientId}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="no-cli-name" className="text-xs font-medium">
                Nombre completo *
              </Label>
              <Input
                id="no-cli-name"
                value={newClientName}
                onChange={(e) => {
                  setNewClientName(e.target.value);
                  setErrors((prev) => ({ ...prev, newClientName: undefined }));
                }}
                placeholder="Ej. Carolina Díaz"
                aria-invalid={Boolean(errors.newClientName)}
                aria-describedby={
                  errors.newClientName ? "no-cli-name-error" : undefined
                }
                className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
                disabled={submitting}
              />
              {errors.newClientName ? (
                <p id="no-cli-name-error" className="text-xs text-destructive">
                  {errors.newClientName}
                </p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="no-cli-phone" className="text-xs font-medium">
                Teléfono / WhatsApp *
              </Label>
              <Input
                id="no-cli-phone"
                type="tel"
                inputMode="tel"
                value={newClientPhone}
                onChange={(e) => {
                  setNewClientPhone(e.target.value);
                  setErrors((prev) => ({ ...prev, newClientPhone: undefined }));
                }}
                placeholder="+56 9 8765 4321"
                aria-invalid={Boolean(errors.newClientPhone)}
                aria-describedby={
                  errors.newClientPhone ? "no-cli-phone-error" : undefined
                }
                className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-xs"
                disabled={submitting}
              />
              {errors.newClientPhone ? (
                <p id="no-cli-phone-error" className="text-xs text-destructive">
                  {errors.newClientPhone}
                </p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="no-cli-email" className="text-xs font-medium">
                Correo (opcional)
              </Label>
              <Input
                id="no-cli-email"
                type="email"
                inputMode="email"
                autoCapitalize="none"
                value={newClientEmail}
                onChange={(e) => {
                  setNewClientEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, newClientEmail: undefined }));
                }}
                placeholder="cliente@correo.cl"
                aria-invalid={Boolean(errors.newClientEmail)}
                aria-describedby={
                  errors.newClientEmail ? "no-cli-email-error" : undefined
                }
                className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
                disabled={submitting}
              />
              {errors.newClientEmail ? (
                <p id="no-cli-email-error" className="text-xs text-destructive">
                  {errors.newClientEmail}
                </p>
              ) : null}
            </div>
          </div>
        )}
      </fieldset>

      {/* 2. Equipo */}
      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          2. Equipo a ingresar
        </legend>

        {clientMode === "existing" && equipments.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={submitting}
              aria-pressed={equipmentMode === "existing"}
              onClick={() => setEquipmentMode("existing")}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors sm:min-h-9",
                equipmentMode === "existing"
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              <CpuIcon size={15} aria-hidden="true" />
              Equipo registrado ({equipments.length})
            </button>
            <button
              type="button"
              disabled={submitting}
              aria-pressed={equipmentMode === "new"}
              onClick={() => setEquipmentMode("new")}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors sm:min-h-9",
                equipmentMode === "new"
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              <PlusIcon size={15} aria-hidden="true" />
              Registrar equipo nuevo
            </button>
          </div>
        ) : null}

        {clientMode === "existing" &&
        equipmentMode === "existing" &&
        equipments.length > 0 ? (
          <div className="space-y-1">
            <Label htmlFor="no-equipment" className="text-xs font-medium">
              Seleccionar equipo *
            </Label>
            <Select
              value={equipmentId}
              onValueChange={(val) => {
                setEquipmentId(val ?? "");
                setErrors((prev) => ({ ...prev, equipmentId: undefined }));
              }}
              disabled={submitting}
            >
              <SelectTrigger
                id="no-equipment"
                aria-invalid={Boolean(errors.equipmentId)}
                aria-describedby={
                  errors.equipmentId ? "no-equipment-error" : undefined
                }
                className="h-11 w-full border-border-strong bg-card sm:h-9"
              >
                <SelectValue placeholder="Elegir equipo...">
                  {(() => {
                    const eq = equipments.find((item) => item.id === equipmentId);
                    return eq
                      ? `${eq.brand} ${eq.model} (${EQUIPMENT_CATEGORY_LABELS[eq.category]})`
                      : undefined;
                  })()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {equipments.map((eq) => (
                  <SelectItem key={eq.id} value={eq.id}>
                    {eq.brand} {eq.model} ({EQUIPMENT_CATEGORY_LABELS[eq.category]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.equipmentId ? (
              <p id="no-equipment-error" className="text-xs text-destructive">
                {errors.equipmentId}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="no-eq-cat" className="text-xs font-medium">
                Categoría *
              </Label>
              <Select
                value={newEqCategory}
                onValueChange={(val) => {
                  if (val) setNewEqCategory(val as EquipmentCategory);
                }}
                disabled={submitting}
              >
                <SelectTrigger
                  id="no-eq-cat"
                  className="h-11 w-full border-border-strong bg-card sm:h-9"
                >
                  <SelectValue>
                    {EQUIPMENT_CATEGORY_LABELS[newEqCategory]}
                  </SelectValue>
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
            <div className="space-y-1">
              <Label htmlFor="no-eq-brand" className="text-xs font-medium">
                Marca *
              </Label>
              <Input
                id="no-eq-brand"
                value={newEqBrand}
                onChange={(e) => {
                  setNewEqBrand(e.target.value);
                  setErrors((prev) => ({
                    ...prev,
                    newEquipmentBrand: undefined,
                  }));
                }}
                placeholder="Ej. ASUS, Lenovo, Sony"
                aria-invalid={Boolean(errors.newEquipmentBrand)}
                aria-describedby={
                  errors.newEquipmentBrand ? "no-eq-brand-error" : undefined
                }
                className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
                disabled={submitting}
              />
              {errors.newEquipmentBrand ? (
                <p id="no-eq-brand-error" className="text-xs text-destructive">
                  {errors.newEquipmentBrand}
                </p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="no-eq-model" className="text-xs font-medium">
                Modelo *
              </Label>
              <Input
                id="no-eq-model"
                value={newEqModel}
                onChange={(e) => {
                  setNewEqModel(e.target.value);
                  setErrors((prev) => ({
                    ...prev,
                    newEquipmentModel: undefined,
                  }));
                }}
                placeholder="Ej. TUF Gaming A15, PS5"
                aria-invalid={Boolean(errors.newEquipmentModel)}
                aria-describedby={
                  errors.newEquipmentModel ? "no-eq-model-error" : undefined
                }
                className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
                disabled={submitting}
              />
              {errors.newEquipmentModel ? (
                <p id="no-eq-model-error" className="text-xs text-destructive">
                  {errors.newEquipmentModel}
                </p>
              ) : null}
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="no-eq-serial" className="text-xs font-medium">
                Número de serie (opcional)
              </Label>
              <Input
                id="no-eq-serial"
                value={newEqSerial}
                onChange={(e) => setNewEqSerial(e.target.value)}
                placeholder="Ej. S/N R9N0CX12"
                className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-xs"
                disabled={submitting}
              />
            </div>
          </div>
        )}
      </fieldset>

      {/* 3. Recepción y Modalidad */}
      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          3. Recepción y Modalidad de Entrega
        </legend>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="no-order-type" className="text-xs font-medium">
              Tipo de trabajo *
            </Label>
            <Select
              value={orderType}
              onValueChange={(val) => {
                if (val) setOrderType(val as OrderType);
              }}
              disabled={submitting}
            >
              <SelectTrigger
                id="no-order-type"
                className="h-11 w-full border-border-strong bg-card sm:h-9"
              >
                <SelectValue>{ORDER_TYPE_LABELS[orderType]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {ORDER_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {ORDER_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="no-delivery-mode" className="text-xs font-medium">
              Modalidad de Entrega *
            </Label>
            <Select
              value={deliveryMode}
              onValueChange={(val) => {
                if (val) setDeliveryMode(val as DeliveryMode);
              }}
              disabled={submitting}
            >
              <SelectTrigger
                id="no-delivery-mode"
                className="h-11 w-full border-border-strong bg-card sm:h-9"
              >
                <SelectValue>{DELIVERY_MODE_LABELS[deliveryMode]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {DELIVERY_MODES.map((mode) => (
                  <SelectItem key={mode} value={mode}>
                    {DELIVERY_MODE_LABELS[mode]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {deliveryMode !== "IN_PERSON" ? (
          <div className="space-y-1">
            <Label htmlFor="no-address" className="text-xs font-medium">
              Dirección / comuna de traslado (Solo visible en Panel Admin)
            </Label>
            <Input
              id="no-address"
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              placeholder="Ej. Av. Irarrázaval 2400, Depto 502, Ñuñoa"
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={submitting}
            />
          </div>
        ) : null}

        <div className="space-y-1">
          <Label htmlFor="no-issue" className="text-xs font-medium">
            Motivo / falla reportada por el cliente *
          </Label>
          <Textarea
            id="no-issue"
            rows={3}
            value={reportedIssue}
            onChange={(e) => {
              setReportedIssue(e.target.value);
              setErrors((prev) => ({ ...prev, reportedIssue: undefined }));
            }}
            placeholder="Ej. Se apaga tras 15 minutos de juego y ventiladores suenan al máximo..."
            aria-invalid={Boolean(errors.reportedIssue)}
            aria-describedby={errors.reportedIssue ? "no-issue-error" : undefined}
            className="border-border-strong bg-card md:text-sm"
            disabled={submitting}
          />
          {errors.reportedIssue ? (
            <p id="no-issue-error" className="text-xs text-destructive">
              {errors.reportedIssue}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="no-condition" className="text-xs font-medium">
              Estado físico al recibir (opcional)
            </Label>
            <Input
              id="no-condition"
              value={physicalCondition}
              onChange={(e) => setPhysicalCondition(e.target.value)}
              placeholder="Ej. Sin golpes visibles, tapa rayada leve"
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={submitting}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="no-accessories" className="text-xs font-medium">
              Accesorios recibidos (opcional)
            </Label>
            <Input
              id="no-accessories"
              value={receivedAccessories}
              onChange={(e) => setReceivedAccessories(e.target.value)}
              placeholder="Ej. Cargador original + funda"
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={submitting}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="no-eta" className="text-xs font-medium">
              Fecha estimada de entrega (opcional)
            </Label>
            <Input
              id="no-eta"
              type="date"
              value={estimatedDeliveryDate}
              onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={submitting}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="no-warranty" className="text-xs font-medium">
              Garantía (días, opcional)
            </Label>
            <Input
              id="no-warranty"
              type="number"
              inputMode="numeric"
              min={0}
              max={730}
              value={warrantyDays}
              onChange={(e) => {
                setWarrantyDays(e.target.value);
                setErrors((prev) => ({ ...prev, warrantyDays: undefined }));
              }}
              aria-invalid={Boolean(errors.warrantyDays)}
              aria-describedby={
                errors.warrantyDays ? "no-warranty-error" : undefined
              }
              className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-sm"
              disabled={submitting}
            />
            {errors.warrantyDays ? (
              <p id="no-warranty-error" className="text-xs text-destructive">
                {errors.warrantyDays}
              </p>
            ) : null}
          </div>
        </div>
      </fieldset>

      <div
        className={cn(
          "flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end",
          compact && "pt-3"
        )}
      >
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-9"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancelar
          </Button>
        ) : null}
        <Button
          type="submit"
          variant="default"
          className="min-h-11 min-w-44 font-semibold sm:min-h-9"
          disabled={submitting}
        >
          {submitting ? "Creando orden..." : "Crear Orden de Servicio"}
        </Button>
      </div>
    </form>
  );
}

export function NewOrderPageView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialClientId = searchParams.get("clientId") ?? undefined;
  const initialEquipmentId = searchParams.get("equipmentId") ?? undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/admin/ordenes"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground md:min-h-8"
        >
          <ArrowLeftIcon size={14} aria-hidden="true" />
          Volver al listado de órdenes
        </Link>
      </div>

      <section className="rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] sm:p-6">
        <div className="mb-5 border-b border-border pb-3">
          <h2 className="font-heading text-lg font-bold text-brand-slate">
            Nueva Orden de Servicio
          </h2>
          <p className="text-xs text-muted-foreground">
            Ingresa el equipo al taller reutilizando un cliente existente o
            registrando uno nuevo.
          </p>
        </div>

        <NewOrderForm
          initialClientId={initialClientId}
          initialEquipmentId={initialEquipmentId}
          onCreated={(orderId) => router.push(`/admin/ordenes/${orderId}`)}
          onCancel={() => router.push("/admin/ordenes")}
        />
      </section>
    </div>
  );
}
