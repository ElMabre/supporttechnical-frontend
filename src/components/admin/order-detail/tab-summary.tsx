"use client";

import * as React from "react";
import {
  CheckIcon,
  LockIcon,
  ShieldCheckIcon,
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
import { Textarea } from "@/components/ui/textarea";
import {
  computeWarrantyExpiryIso,
  validateOrderSummaryForm,
  type OrderSummaryFormErrors,
} from "@/lib/admin/hito4a-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type DeliveryMode,
  type OrderType,
  type ServiceOrderDetailDto,
} from "@/lib/api/types";
import {
  DELIVERY_MODE_LABELS,
  ORDER_TYPE_LABELS,
} from "@/lib/domain/labels";
import { formatDateCl } from "@/lib/formatters/clp";

const ORDER_TYPES = Object.keys(ORDER_TYPE_LABELS) as OrderType[];
const DELIVERY_MODES = Object.keys(DELIVERY_MODE_LABELS) as DeliveryMode[];

function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function TabSummary({
  order,
  onOrderUpdated,
}: {
  order: ServiceOrderDetailDto;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const [orderType, setOrderType] = React.useState<OrderType>(order.orderType);
  const [deliveryMode, setDeliveryMode] = React.useState<DeliveryMode>(
    order.deliveryMode
  );
  const [serviceAddress, setServiceAddress] = React.useState(
    order.serviceAddress ?? ""
  );
  const [reportedIssue, setReportedIssue] = React.useState(order.reportedIssue);
  const [technicalDiagnosis, setTechnicalDiagnosis] = React.useState(
    order.technicalDiagnosis ?? ""
  );
  const [workPerformed, setWorkPerformed] = React.useState(
    order.workPerformed ?? ""
  );
  const [physicalCondition, setPhysicalCondition] = React.useState(
    order.physicalCondition ?? ""
  );
  const [receivedAccessories, setReceivedAccessories] = React.useState(
    order.receivedAccessories ?? ""
  );
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = React.useState(
    isoToDateInput(order.estimatedDeliveryDate)
  );
  const [warrantyDays, setWarrantyDays] = React.useState(
    order.warrantyDays !== null ? String(order.warrantyDays) : ""
  );
  const [saving, setSaving] = React.useState(false);
  const [errors, setErrors] = React.useState<OrderSummaryFormErrors>({});
  const [syncedOrderId, setSyncedOrderId] = React.useState(order.id);

  // Solo sincroniza al cambiar de orden para nunca sobrescribir borradores al actualizar estado/archivo en cabecera.
  if (syncedOrderId !== order.id) {
    setSyncedOrderId(order.id);
    setOrderType(order.orderType);
    setDeliveryMode(order.deliveryMode);
    setServiceAddress(order.serviceAddress ?? "");
    setReportedIssue(order.reportedIssue);
    setTechnicalDiagnosis(order.technicalDiagnosis ?? "");
    setWorkPerformed(order.workPerformed ?? "");
    setPhysicalCondition(order.physicalCondition ?? "");
    setReceivedAccessories(order.receivedAccessories ?? "");
    setEstimatedDeliveryDate(isoToDateInput(order.estimatedDeliveryDate));
    setWarrantyDays(
      order.warrantyDays !== null ? String(order.warrantyDays) : ""
    );
    setErrors({});
  }

  const parsedWarrantyDays =
    warrantyDays.trim() === "" ? null : Number.parseInt(warrantyDays, 10);
  const warrantyExpiryIso = computeWarrantyExpiryIso(
    order.deliveredAt,
    parsedWarrantyDays
  );

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateOrderSummaryForm({
      reportedIssue,
      warrantyDays,
    });
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["reportedIssue", "sum-issue"],
      ["warrantyDays", "sum-warranty"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSaving(true);
    try {
      const updated = await apiClient.admin.orders.update(order.id, {
        orderType,
        deliveryMode,
        serviceAddress:
          deliveryMode === "IN_PERSON" ? null : serviceAddress.trim() || null,
        reportedIssue: reportedIssue.trim(),
        technicalDiagnosis: technicalDiagnosis.trim() || null,
        workPerformed: workPerformed.trim() || null,
        physicalCondition: physicalCondition.trim() || null,
        receivedAccessories: receivedAccessories.trim() || null,
        estimatedDeliveryDate: estimatedDeliveryDate
          ? new Date(`${estimatedDeliveryDate}T18:00:00.000Z`).toISOString()
          : null,
        warrantyDays:
          parsedWarrantyDays !== null && Number.isFinite(parsedWarrantyDays)
            ? Math.max(0, parsedWarrantyDays)
            : null,
      });
      onOrderUpdated(updated);
      toast.success("Resumen y detalles técnicos guardados.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible guardar el resumen de la orden."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSave} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Columna izquierda: Diagnóstico y trabajo */}
        <div className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] xl:col-span-7">
          <h2 className="font-heading text-sm font-semibold text-brand-slate">
            Diagnóstico y trabajo técnico
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="sum-issue" className="text-xs font-medium">
              Motivo / falla reportada por el cliente *
            </Label>
            <Textarea
              id="sum-issue"
              rows={2}
              value={reportedIssue}
              onChange={(e) => {
                setReportedIssue(e.target.value);
                setErrors((prev) => ({ ...prev, reportedIssue: undefined }));
              }}
              aria-invalid={Boolean(errors.reportedIssue)}
              aria-describedby={errors.reportedIssue ? "sum-issue-error" : undefined}
              className="border-border-strong bg-background md:text-sm"
              disabled={saving}
            />
            {errors.reportedIssue ? (
              <p id="sum-issue-error" className="text-xs text-destructive">
                {errors.reportedIssue}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sum-diagnosis" className="text-xs font-medium">
              Diagnóstico técnico
            </Label>
            <Textarea
              id="sum-diagnosis"
              rows={3}
              value={technicalDiagnosis}
              onChange={(e) => setTechnicalDiagnosis(e.target.value)}
              placeholder="Ej. Pasta térmica reseca, disipador saturado de polvo, temperaturas CPU > 95 °C bajo carga..."
              className="border-border-strong bg-background md:text-sm"
              disabled={saving}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sum-work" className="text-xs font-medium">
              Trabajo realizado y pruebas de verificación
            </Label>
            <Textarea
              id="sum-work"
              rows={3}
              value={workPerformed}
              onChange={(e) => setWorkPerformed(e.target.value)}
              placeholder="Ej. Limpieza interna completa, cambio de pasta térmica Arctic MX-6, test de estrés 30 min máx 74 °C..."
              className="border-border-strong bg-background md:text-sm"
              disabled={saving}
            />
          </div>
        </div>

        {/* Columna derecha: Recepción, entrega y garantía */}
        <div className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] xl:col-span-5">
          <h2 className="font-heading text-sm font-semibold text-brand-slate">
            Recepción, entrega y garantía
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="sum-type" className="text-xs font-medium">
                Tipo de trabajo
              </Label>
              <Select
                value={orderType}
                onValueChange={(val) => {
                  if (val) setOrderType(val as OrderType);
                }}
                disabled={saving}
              >
                <SelectTrigger
                  id="sum-type"
                  className="h-11 w-full border-border-strong bg-background sm:h-9"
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
              <Label htmlFor="sum-delivery" className="text-xs font-medium">
                Modalidad de Entrega
              </Label>
              <Select
                value={deliveryMode}
                onValueChange={(val) => {
                  if (val) setDeliveryMode(val as DeliveryMode);
                }}
                disabled={saving}
              >
                <SelectTrigger
                  id="sum-delivery"
                  className="h-11 w-full border-border-strong bg-background sm:h-9"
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
              <Label
                htmlFor="sum-address"
                className="flex items-center gap-1 text-xs font-medium"
              >
                <LockIcon size={12} aria-hidden="true" />
                Dirección de retiro/entrega (Solo visible en Panel Admin)
              </Label>
              <Input
                id="sum-address"
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="Dirección y comuna de coordinación..."
                className="h-11 border-border-strong bg-background sm:h-9 md:text-sm"
                disabled={saving}
              />
            </div>
          ) : null}

          <div className="space-y-1">
            <Label htmlFor="sum-condition" className="text-xs font-medium">
              Estado físico al ingreso
            </Label>
            <Input
              id="sum-condition"
              value={physicalCondition}
              onChange={(e) => setPhysicalCondition(e.target.value)}
              placeholder="Ej. Carcasa en buen estado, sin tornillos faltantes"
              className="h-11 border-border-strong bg-background sm:h-9 md:text-sm"
              disabled={saving}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="sum-accessories" className="text-xs font-medium">
              Accesorios recibidos
            </Label>
            <Input
              id="sum-accessories"
              value={receivedAccessories}
              onChange={(e) => setReceivedAccessories(e.target.value)}
              placeholder="Ej. Cargador original, cable de poder"
              className="h-11 border-border-strong bg-background sm:h-9 md:text-sm"
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="sum-eta" className="text-xs font-medium">
                Entrega estimada
              </Label>
              <Input
                id="sum-eta"
                type="date"
                value={estimatedDeliveryDate}
                onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                className="h-11 border-border-strong bg-background sm:h-9 md:text-sm"
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="sum-warranty" className="text-xs font-medium">
                Garantía (días)
              </Label>
              <Input
                id="sum-warranty"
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
                  errors.warrantyDays ? "sum-warranty-error" : undefined
                }
                className="h-11 border-border-strong bg-background font-mono sm:h-9 md:text-sm"
                disabled={saving}
              />
              {errors.warrantyDays ? (
                <p id="sum-warranty-error" className="text-xs text-destructive">
                  {errors.warrantyDays}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
            <ShieldCheckIcon
              size={16}
              className="mt-0.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              {warrantyExpiryIso ? (
                <p>
                  Entregado el{" "}
                  <strong className="font-mono text-foreground tabular-clp">
                    {formatDateCl(order.deliveredAt)}
                  </strong>
                  . Garantía vigente hasta{" "}
                  <strong className="font-mono text-success tabular-clp">
                    {formatDateCl(warrantyExpiryIso)}
                  </strong>
                  .
                </p>
              ) : parsedWarrantyDays && parsedWarrantyDays > 0 ? (
                <p>
                  Garantía de{" "}
                  <strong className="text-foreground">
                    {parsedWarrantyDays} días
                  </strong>{" "}
                  (comienza a regir al marcar la orden como{" "}
                  <strong>Entregado</strong>).
                </p>
              ) : (
                <p>Sin garantía configurada para esta orden.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="default"
          disabled={saving}
          className="min-h-11 min-w-44 font-semibold sm:min-h-9"
        >
          <CheckIcon size={15} weight="bold" aria-hidden="true" />
          {saving ? "Guardando..." : "Guardar resumen"}
        </Button>
      </div>
    </form>
  );
}
