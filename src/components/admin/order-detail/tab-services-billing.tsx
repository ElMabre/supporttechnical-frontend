"use client";

import * as React from "react";
import {
  CheckIcon,
  CoinsIcon,
  PlusIcon,
  TrashIcon,
  TruckIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { ClpAmount } from "@/components/shared/clp-amount";
import { PaymentStatusBadge } from "@/components/shared/status-badge";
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
import {
  parseSignedClpInput,
  validateOrderBillingUpdate,
  type OrderBillingErrors,
} from "@/lib/admin/hito4a-helpers";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type AdminServiceDto,
  type OrderServiceItem,
  type ServiceOrderDetailDto,
} from "@/lib/api/types";
import { formatClp } from "@/lib/formatters/clp";
import { cn } from "@/lib/utils";

function EditableServiceRow({
  orderId,
  item,
  onOrderUpdated,
}: {
  orderId: string;
  item: OrderServiceItem;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const [priceText, setPriceText] = React.useState(String(item.chargedPriceClp));
  const [saving, setSaving] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  const parsedPrice = parseSignedClpInput(priceText);
  const isDirty = parsedPrice !== item.chargedPriceClp;

  const handleSavePrice = async () => {
    if (parsedPrice === null || parsedPrice < 0) {
      toast.error("Ingresa un precio cobrado válido (entero CLP >= 0).");
      return;
    }
    setSaving(true);
    try {
      const updated = await apiClient.admin.orders.updateServiceItem(
        orderId,
        item.id,
        { chargedPriceClp: parsedPrice }
      );
      onOrderUpdated(updated);
      toast.success(`Precio cobrado actualizado para "${item.serviceNameSnapshot}".`);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible actualizar el precio del servicio."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      const updated = await apiClient.admin.orders.removeServiceItem(
        orderId,
        item.id
      );
      onOrderUpdated(updated);
      toast.success(`Servicio "${item.serviceNameSnapshot}" quitado.`);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible eliminar la línea de servicio."
      );
    } finally {
      setRemoving(false);
    }
  };

  return (
    <li className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium text-foreground break-anywhere">
          {item.serviceNameSnapshot}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {item.referencePriceClp !== null ? (
            <span className="font-mono tabular-clp">
              Tarifa ref.: <ClpAmount amount={item.referencePriceClp} />
            </span>
          ) : (
            <span>Mano de obra manual</span>
          )}
          {item.notes ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="break-anywhere">{item.notes}</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <div className="flex items-center gap-1.5">
          <Label
            htmlFor={`srv-price-${item.id}`}
            className="text-xs text-muted-foreground"
          >
            Cobrado:
          </Label>
          <Input
            id={`srv-price-${item.id}`}
            inputMode="numeric"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && isDirty) {
                e.preventDefault();
                void handleSavePrice();
              }
            }}
            className="h-11 w-28 border-border-strong bg-background text-right font-mono tabular-clp sm:h-8 md:text-xs"
            disabled={saving || removing}
          />
        </div>

        {isDirty ? (
          <Button
            type="button"
            variant="default"
            size="xs"
            className="min-h-11 px-3 sm:min-h-8 sm:px-2.5"
            disabled={saving}
            onClick={() => void handleSavePrice()}
          >
            <CheckIcon size={13} weight="bold" aria-hidden="true" />
            {saving ? "..." : "Aplicar"}
          </Button>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-8"
          aria-label={`Eliminar ${item.serviceNameSnapshot}`}
          disabled={removing}
          onClick={() => void handleRemove()}
        >
          <TrashIcon size={15} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

export function TabServicesBilling({
  order,
  onOrderUpdated,
}: {
  order: ServiceOrderDetailDto;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const [catalogServices, setCatalogServices] = React.useState<AdminServiceDto[]>(
    []
  );
  const [entryMode, setEntryMode] = React.useState<"catalog" | "manual">(
    "catalog"
  );
  const [selectedServiceId, setSelectedServiceId] = React.useState("");
  const [manualName, setManualName] = React.useState("");
  const [chargedPriceText, setChargedPriceText] = React.useState("");
  const [serviceNotes, setServiceNotes] = React.useState("");
  const [addingService, setAddingService] = React.useState(false);

  const [deliveryFeeText, setDeliveryFeeText] = React.useState(
    String(order.deliveryFeeClp)
  );
  const [deliveryCostText, setDeliveryCostText] = React.useState(
    String(order.deliveryCostClp)
  );
  const [depositText, setDepositText] = React.useState(
    String(order.depositPaidClp)
  );
  const [billingErrors, setBillingErrors] = React.useState<OrderBillingErrors>(
    {}
  );
  const [savingBilling, setSavingBilling] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    void apiClient.admin.services
      .list()
      .then((list) => {
        if (!active) return;
        setCatalogServices(list.filter((s) => s.isActive));
      })
      .catch(() => {
        if (!active) return;
        toast.error("No se pudo cargar el catálogo de servicios.");
      });
    return () => {
      active = false;
    };
  }, []);

  const [deliverySyncKey, setDeliverySyncKey] = React.useState(
    `${order.id}-${order.deliveryFeeClp}-${order.deliveryCostClp}`
  );
  const currentDeliveryKey = `${order.id}-${order.deliveryFeeClp}-${order.deliveryCostClp}`;
  if (deliverySyncKey !== currentDeliveryKey) {
    setDeliverySyncKey(currentDeliveryKey);
    setDeliveryFeeText(String(order.deliveryFeeClp));
    setDeliveryCostText(String(order.deliveryCostClp));
    setBillingErrors((prev) => ({
      ...prev,
      deliveryFeeClp: undefined,
      deliveryCostClp: undefined,
    }));
  }

  const [depositSyncKey, setDepositSyncKey] = React.useState(
    `${order.id}-${order.depositPaidClp}`
  );
  const currentDepositKey = `${order.id}-${order.depositPaidClp}`;
  if (depositSyncKey !== currentDepositKey) {
    setDepositSyncKey(currentDepositKey);
    setDepositText(String(order.depositPaidClp));
    setBillingErrors((prev) => ({ ...prev, depositPaidClp: undefined }));
  }

  const selectedCatalogService = catalogServices.find(
    (s) => s.id === selectedServiceId
  );

  const handleSelectCatalogService = (serviceId: string | null) => {
    const id = serviceId ?? "";
    setSelectedServiceId(id);
    const found = catalogServices.find((s) => s.id === id);
    if (found) {
      setChargedPriceText(String(found.referencePriceClp));
    }
  };

  const handleAddService = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedCharged = parseSignedClpInput(chargedPriceText);
    if (parsedCharged === null || parsedCharged < 0) {
      toast.error("Ingresa un precio cobrado válido (entero CLP >= 0).");
      return;
    }
    const chargedPriceClp = parsedCharged;

    if (entryMode === "catalog") {
      if (!selectedCatalogService) {
        toast.error("Selecciona un servicio del catálogo.");
        return;
      }
      setAddingService(true);
      try {
        const updated = await apiClient.admin.orders.addServiceItem(order.id, {
          serviceId: selectedCatalogService.id,
          serviceNameSnapshot: selectedCatalogService.name,
          referencePriceClp: selectedCatalogService.referencePriceClp,
          chargedPriceClp,
          notes: serviceNotes.trim() || null,
        });
        onOrderUpdated(updated);
        setSelectedServiceId("");
        setChargedPriceText("");
        setServiceNotes("");
        toast.success(`Servicio "${selectedCatalogService.name}" agregado.`);
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "No fue posible agregar el servicio."
        );
      } finally {
        setAddingService(false);
      }
    } else {
      if (!manualName.trim()) {
        toast.error("Ingresa una descripción para la línea de mano de obra.");
        return;
      }
      setAddingService(true);
      try {
        const updated = await apiClient.admin.orders.addServiceItem(order.id, {
          serviceId: null,
          serviceNameSnapshot: manualName.trim(),
          referencePriceClp: null,
          chargedPriceClp,
          notes: serviceNotes.trim() || null,
        });
        onOrderUpdated(updated);
        setManualName("");
        setChargedPriceText("");
        setServiceNotes("");
        toast.success("Línea manual agregada a la orden.");
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "No fue posible agregar la línea manual."
        );
      } finally {
        setAddingService(false);
      }
    }
  };

  const saveDelivery = async () => {
    const parsedFee =
      deliveryFeeText.trim() === "" ? 0 : parseSignedClpInput(deliveryFeeText);
    const parsedCost =
      deliveryCostText.trim() === ""
        ? 0
        : parseSignedClpInput(deliveryCostText);

    const validationErrors = validateOrderBillingUpdate({
      servicesTotalClp: order.servicesTotalClp,
      partsChargedClp: order.partsChargedClp,
      deliveryFeeClp: parsedFee ?? -1,
      deliveryCostClp: parsedCost ?? -1,
      depositPaidClp: order.depositPaidClp,
    });
    const nextErrors: OrderBillingErrors = {
      ...billingErrors,
      deliveryFeeClp: validationErrors.deliveryFeeClp,
      deliveryCostClp: validationErrors.deliveryCostClp,
    };
    setBillingErrors(nextErrors);
    if (nextErrors.deliveryFeeClp || nextErrors.deliveryCostClp) return;

    setSavingBilling(true);
    try {
      const updated = await apiClient.admin.orders.update(order.id, {
        deliveryFeeClp: parsedFee ?? 0,
        deliveryCostClp: parsedCost ?? 0,
      });
      onOrderUpdated(updated);
      toast.success("Montos de traslado actualizados.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible actualizar los montos de traslado."
      );
    } finally {
      setSavingBilling(false);
    }
  };

  const saveDeposit = async (overrideDeposit?: number) => {
    const parsedDeposit =
      overrideDeposit !== undefined
        ? overrideDeposit
        : depositText.trim() === ""
          ? 0
          : parseSignedClpInput(depositText);

    const validationErrors = validateOrderBillingUpdate({
      servicesTotalClp: order.servicesTotalClp,
      partsChargedClp: order.partsChargedClp,
      deliveryFeeClp: order.deliveryFeeClp,
      deliveryCostClp: order.deliveryCostClp,
      depositPaidClp: parsedDeposit ?? -1,
    });
    setBillingErrors((prev) => ({
      ...prev,
      depositPaidClp: validationErrors.depositPaidClp,
    }));
    if (validationErrors.depositPaidClp) {
      document.getElementById("bill-deposit")?.focus();
      return;
    }

    setSavingBilling(true);
    try {
      const updated = await apiClient.admin.orders.update(order.id, {
        depositPaidClp: parsedDeposit ?? 0,
      });
      onOrderUpdated(updated);
      toast.success("Abono registrado correctamente.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible actualizar el abono."
      );
    } finally {
      setSavingBilling(false);
    }
  };

  const showDeliveryBlock =
    order.deliveryMode !== "IN_PERSON" ||
    order.deliveryFeeClp > 0 ||
    order.deliveryCostClp > 0;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Columna izquierda: Servicios aplicados + Traslado */}
      <div className="space-y-4 xl:col-span-7">
        {/* Agregar servicio */}
        <section className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-semibold text-brand-slate">
              Agregar servicio o mano de obra
            </h2>
            <div className="flex rounded-md border border-border bg-muted/50 p-0.5 text-xs">
              <button
                type="button"
                aria-pressed={entryMode === "catalog"}
                onClick={() => setEntryMode("catalog")}
                className={cn(
                  "min-h-11 rounded px-3 font-medium transition-colors active:scale-[0.97] sm:min-h-8 sm:px-2.5",
                  entryMode === "catalog"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Del catálogo
              </button>
              <button
                type="button"
                aria-pressed={entryMode === "manual"}
                onClick={() => setEntryMode("manual")}
                className={cn(
                  "min-h-11 rounded px-3 font-medium transition-colors active:scale-[0.97] sm:min-h-8 sm:px-2.5",
                  entryMode === "manual"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Manual
              </button>
            </div>
          </div>

          <form onSubmit={handleAddService} className="space-y-3">
            {entryMode === "catalog" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="space-y-1 sm:col-span-8">
                  <Label htmlFor="add-cat-srv" className="text-xs font-medium">
                    Servicio del catálogo
                  </Label>
                  <Select
                    value={selectedServiceId}
                    onValueChange={handleSelectCatalogService}
                    disabled={addingService}
                  >
                    <SelectTrigger
                      id="add-cat-srv"
                      className="h-11 w-full border-border-strong bg-background sm:h-9"
                    >
                      <SelectValue placeholder="Elegir servicio...">
                        {selectedCatalogService
                          ? `${selectedCatalogService.name} (Ref. ${formatClp(selectedCatalogService.referencePriceClp)})`
                          : undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {catalogServices.map((srv) => (
                        <SelectItem key={srv.id} value={srv.id}>
                          {srv.name} (Ref. {formatClp(srv.referencePriceClp)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedCatalogService ? (
                    <p className="text-[11px] text-muted-foreground tabular-clp">
                      Tarifa referencial privada:{" "}
                      <strong>
                        <ClpAmount
                          amount={selectedCatalogService.referencePriceClp}
                          withCurrency
                        />
                      </strong>{" "}
                      (puedes ajustar el precio cobrado libremente).
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1 sm:col-span-4">
                  <Label htmlFor="add-srv-price" className="text-xs font-medium">
                    Precio cobrado (CLP)
                  </Label>
                  <Input
                    id="add-srv-price"
                    inputMode="numeric"
                    value={chargedPriceText}
                    onChange={(e) => setChargedPriceText(e.target.value)}
                    placeholder="25000"
                    className="h-11 border-border-strong bg-background text-right font-mono tabular-clp sm:h-9 md:text-sm"
                    disabled={addingService}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="space-y-1 sm:col-span-8">
                  <Label htmlFor="add-man-name" className="text-xs font-medium">
                    Descripción del trabajo manual
                  </Label>
                  <Input
                    id="add-man-name"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Ej. Respaldo de datos + configuración BIOS"
                    className="h-11 border-border-strong bg-background sm:h-9 md:text-sm"
                    disabled={addingService}
                  />
                </div>
                <div className="space-y-1 sm:col-span-4">
                  <Label htmlFor="add-man-price" className="text-xs font-medium">
                    Precio cobrado (CLP)
                  </Label>
                  <Input
                    id="add-man-price"
                    inputMode="numeric"
                    value={chargedPriceText}
                    onChange={(e) => setChargedPriceText(e.target.value)}
                    placeholder="15000"
                    className="h-11 border-border-strong bg-background text-right font-mono tabular-clp sm:h-9 md:text-sm"
                    disabled={addingService}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1">
                <Label htmlFor="add-srv-notes" className="text-xs font-medium">
                  Nota breve (opcional)
                </Label>
                <Input
                  id="add-srv-notes"
                  value={serviceNotes}
                  onChange={(e) => setServiceNotes(e.target.value)}
                  placeholder="Ej. Descuento cliente frecuente..."
                  className="h-11 border-border-strong bg-background sm:h-9 md:text-sm"
                  disabled={addingService}
                />
              </div>

              <Button
                type="submit"
                variant="default"
                className="min-h-11 shrink-0 font-semibold sm:min-h-9"
                disabled={addingService}
              >
                <PlusIcon size={15} weight="bold" aria-hidden="true" />
                {addingService ? "Agregando..." : "Agregar servicio"}
              </Button>
            </div>
          </form>
        </section>

        {/* Lista de servicios en la orden */}
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-heading text-sm font-semibold text-brand-slate">
              Servicios aplicados ({order.serviceItems.length})
            </h3>
            <ClpAmount
              amount={order.servicesTotalClp}
              className="text-xs font-semibold text-foreground"
            />
          </div>

          {order.serviceItems.length === 0 ? (
            <p className="px-4 py-5 text-xs text-muted-foreground">
              Aún no hay servicios agregados a esta orden. Selecciona uno del
              catálogo o agrega una línea manual arriba.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {order.serviceItems.map((item) => (
                <EditableServiceRow
                  key={`${item.id}-${item.chargedPriceClp}`}
                  orderId={order.id}
                  item={item}
                  onOrderUpdated={onOrderUpdated}
                />
              ))}
            </ul>
          )}
        </section>

        {/* Bloque de traslado a domicilio */}
        {showDeliveryBlock ? (
          <section className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
            <div className="flex items-center gap-2">
              <TruckIcon
                size={16}
                className="text-primary"
                aria-hidden="true"
              />
              <h3 className="font-heading text-sm font-semibold text-brand-slate">
                Traslado a domicilio (CLP)
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="bill-del-fee" className="text-xs font-medium">
                  Cargo cobrado al cliente
                </Label>
                <Input
                  id="bill-del-fee"
                  inputMode="numeric"
                  value={deliveryFeeText}
                  onChange={(e) => {
                    setDeliveryFeeText(e.target.value);
                    setBillingErrors((prev) => ({
                      ...prev,
                      deliveryFeeClp: undefined,
                    }));
                  }}
                  aria-invalid={Boolean(billingErrors.deliveryFeeClp)}
                  aria-describedby={
                    billingErrors.deliveryFeeClp
                      ? "bill-del-fee-error"
                      : undefined
                  }
                  className="h-11 border-border-strong bg-background text-right font-mono tabular-clp sm:h-9 md:text-sm"
                  disabled={savingBilling}
                />
                {billingErrors.deliveryFeeClp ? (
                  <p id="bill-del-fee-error" className="text-xs text-destructive">
                    {billingErrors.deliveryFeeClp}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="bill-del-cost" className="text-xs font-medium">
                  Costo real del taller (bencina/Uber)
                </Label>
                <Input
                  id="bill-del-cost"
                  inputMode="numeric"
                  value={deliveryCostText}
                  onChange={(e) => {
                    setDeliveryCostText(e.target.value);
                    setBillingErrors((prev) => ({
                      ...prev,
                      deliveryCostClp: undefined,
                    }));
                  }}
                  aria-invalid={Boolean(billingErrors.deliveryCostClp)}
                  aria-describedby={
                    billingErrors.deliveryCostClp
                      ? "bill-del-cost-error"
                      : undefined
                  }
                  className="h-11 border-border-strong bg-background text-right font-mono tabular-clp sm:h-9 md:text-sm"
                  disabled={savingBilling}
                />
                {billingErrors.deliveryCostClp ? (
                  <p id="bill-del-cost-error" className="text-xs text-destructive">
                    {billingErrors.deliveryCostClp}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 sm:min-h-9"
                disabled={savingBilling}
                onClick={() => void saveDelivery()}
              >
                Guardar traslado
              </Button>
            </div>
          </section>
        ) : null}
      </div>

      {/* Columna derecha: Resumen financiero CLP y abonos */}
      <aside className="space-y-4 xl:col-span-5">
        <div className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <CoinsIcon size={17} className="text-primary" aria-hidden="true" />
              <h2 className="font-heading text-sm font-semibold text-brand-slate">
                Resumen financiero (CLP)
              </h2>
            </div>
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>

          <dl className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Subtotal servicios</dt>
              <dd className="font-mono font-medium text-foreground tabular-clp">
                <ClpAmount amount={order.servicesTotalClp} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Repuestos cobrados</dt>
              <dd className="font-mono font-medium text-foreground tabular-clp">
                <ClpAmount amount={order.partsChargedClp} />
              </dd>
            </div>
            {order.deliveryFeeClp > 0 ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Traslado cobrado</dt>
                <dd className="font-mono font-medium text-foreground tabular-clp">
                  <ClpAmount amount={order.deliveryFeeClp} />
                </dd>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-sm">
              <dt className="font-semibold text-foreground">Total a cobrar</dt>
              <dd className="font-mono text-base font-bold text-foreground tabular-clp">
                <ClpAmount amount={order.totalChargedClp} withCurrency />
              </dd>
            </div>

            <div className="space-y-1 border-t border-border/70 pt-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Costo repuestos</dt>
                <dd className="font-mono text-muted-foreground tabular-clp">
                  -<ClpAmount amount={order.partsCostClp} />
                </dd>
              </div>
              {order.deliveryCostClp > 0 ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Costo traslado</dt>
                  <dd className="font-mono text-muted-foreground tabular-clp">
                    -<ClpAmount amount={order.deliveryCostClp} />
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 pt-1">
                <dt className="font-semibold text-foreground">Ganancia neta</dt>
                <dd
                  className={cn(
                    "font-mono text-sm font-bold tabular-clp",
                    order.netProfitClp < 0 ? "text-destructive" : "text-success"
                  )}
                >
                  <ClpAmount amount={order.netProfitClp} withCurrency />
                </dd>
              </div>
            </div>
          </dl>

          {/* Registro de abono / saldo */}
          <div className="space-y-3 border-t border-border pt-3">
            <div className="space-y-1">
              <Label htmlFor="bill-deposit" className="text-xs font-medium">
                Monto abonado por el cliente (CLP)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="bill-deposit"
                  inputMode="numeric"
                  value={depositText}
                  onChange={(e) => {
                    setDepositText(e.target.value);
                    setBillingErrors((prev) => ({
                      ...prev,
                      depositPaidClp: undefined,
                    }));
                  }}
                  aria-invalid={Boolean(billingErrors.depositPaidClp)}
                  aria-describedby={
                    billingErrors.depositPaidClp
                      ? "bill-deposit-error"
                      : undefined
                  }
                  className="h-11 flex-1 border-border-strong bg-background text-right font-mono tabular-clp sm:h-9 md:text-sm"
                  disabled={savingBilling}
                />
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className="min-h-11 shrink-0 font-semibold sm:min-h-9"
                  disabled={savingBilling}
                  onClick={() => void saveDeposit()}
                >
                  {savingBilling ? "..." : "Guardar"}
                </Button>
              </div>
              {billingErrors.depositPaidClp ? (
                <p id="bill-deposit-error" className="text-xs text-destructive">
                  {billingErrors.depositPaidClp}
                </p>
              ) : null}
            </div>

            {order.totalChargedClp > 0 && order.balanceDueClp > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 w-full border-success/40 font-semibold text-success hover:bg-success/10 tabular-clp sm:min-h-9"
                disabled={savingBilling}
                onClick={() => void saveDeposit(order.totalChargedClp)}
              >
                <CheckIcon size={15} weight="bold" aria-hidden="true" />
                Marcar pagado total ({formatClp(order.totalChargedClp)})
              </Button>
            ) : null}

            <div className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2.5">
              <span className="text-xs font-semibold text-foreground">
                Por cobrar
              </span>
              <span
                className={cn(
                  "font-mono text-base font-bold tabular-clp",
                  order.balanceDueClp > 0 ? "text-warning" : "text-success"
                )}
              >
                <ClpAmount amount={order.balanceDueClp} withCurrency />
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
