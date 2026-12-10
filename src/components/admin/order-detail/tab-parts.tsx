"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowSquareOutIcon,
  CubeIcon,
  ShoppingBagIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { PartSourceBadge } from "@/components/shared/status-badge";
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
import {
  parseSignedClpInput,
  validateOrderPartInput,
  type OrderPartInputErrors,
} from "@/lib/admin/hito4a-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type InventoryItem,
  type OrderPartItem,
  type PartSourceType,
  type ServiceOrderDetailDto,
} from "@/lib/api/types";
import { formatClp } from "@/lib/formatters/clp";

function AddPartDialog({
  orderId,
  sourceType,
  inventoryItems,
  open,
  onOpenChange,
  onOrderUpdated,
}: {
  orderId: string;
  sourceType: PartSourceType;
  inventoryItems: InventoryItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <AddPartDialogInner
          key={sourceType}
          orderId={orderId}
          sourceType={sourceType}
          inventoryItems={inventoryItems}
          onOpenChange={onOpenChange}
          onOrderUpdated={onOrderUpdated}
        />
      ) : null}
    </Dialog>
  );
}

function AddPartDialogInner({
  orderId,
  sourceType,
  inventoryItems,
  onOpenChange,
  onOrderUpdated,
}: {
  orderId: string;
  sourceType: PartSourceType;
  inventoryItems: InventoryItem[];
  onOpenChange: (open: boolean) => void;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const isInventory = sourceType === "INVENTORY";
  const [selectedItemId, setSelectedItemId] = React.useState("");
  const [customName, setCustomName] = React.useState("");
  const [quantityText, setQuantityText] = React.useState("1");
  const [unitCostText, setUnitCostText] = React.useState("");
  const [unitChargedText, setUnitChargedText] = React.useState("");
  const [errors, setErrors] = React.useState<OrderPartInputErrors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const selectedInvItem = inventoryItems.find((i) => i.id === selectedItemId);

  const handleSelectInventoryItem = (val: string | null) => {
    const id = val ?? "";
    setSelectedItemId(id);
    setErrors((prev) => ({
      ...prev,
      inventoryItemId: undefined,
      quantity: undefined,
    }));
    const found = inventoryItems.find((i) => i.id === id);
    if (found) {
      setUnitCostText(String(found.unitCostClp));
      setUnitChargedText(String(found.referencePriceClp));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const quantity = Number.parseInt(quantityText, 10);
    const unitCostClp =
      unitCostText.trim() === "" ? 0 : parseSignedClpInput(unitCostText);
    const unitChargedClp = parseSignedClpInput(unitChargedText);

    const validationErrors = validateOrderPartInput({
      sourceType,
      inventoryItemId: selectedItemId,
      availableStock: selectedInvItem?.stockQuantity ?? 0,
      quantity,
      partNameSnapshot: customName,
      unitCostClp: isInventory ? selectedInvItem?.unitCostClp ?? 0 : unitCostClp,
      unitChargedClp,
    });
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["inventoryItemId", "part-inv-select"],
      ["partNameSnapshot", "part-custom-name"],
      ["quantity", "part-qty"],
      ["unitCostClp", "part-cost"],
      ["unitChargedClp", "part-charged"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const updated = await apiClient.admin.orders.addPartItem(orderId, {
        sourceType,
        inventoryItemId: isInventory ? selectedItemId : null,
        partNameSnapshot: isInventory
          ? selectedInvItem?.name
          : customName.trim(),
        quantity,
        unitCostClp: isInventory
          ? selectedInvItem?.unitCostClp
          : (unitCostClp ?? 0),
        unitChargedClp: unitChargedClp ?? 0,
      });
      onOrderUpdated(updated);
      toast.success(
        isInventory
          ? `Ítem descontado del inventario y agregado a la orden.`
          : `Repuesto Bajo Pedido agregado a la orden.`
      );
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible agregar el repuesto."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {isInventory
            ? "Agregar desde Inventario"
            : "Agregar Repuesto Bajo Pedido"}
        </DialogTitle>
        <DialogDescription>
          {isInventory
            ? "Descuenta automáticamente el stock del taller y registra un movimiento 'Salida por Orden'."
            : "Registra un repuesto comprado específicamente para este equipo sin afectar el stock del inventario."}
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
        {isInventory ? (
          <div className="space-y-1">
            <Label htmlFor="part-inv-select" className="text-xs font-medium">
              Ítem de Inventario *
            </Label>
            <Select
              value={selectedItemId}
              onValueChange={handleSelectInventoryItem}
              disabled={submitting}
            >
              <SelectTrigger
                id="part-inv-select"
                aria-invalid={Boolean(errors.inventoryItemId)}
                aria-describedby={
                  errors.inventoryItemId ? "part-inv-select-error" : undefined
                }
                className="h-11 w-full border-border-strong bg-card sm:h-9"
              >
                <SelectValue placeholder="Seleccionar repuesto en stock...">
                  {selectedInvItem
                    ? `${selectedInvItem.name} (Stock: ${selectedInvItem.stockQuantity})`
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {inventoryItems.map((item) => (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                    disabled={item.stockQuantity <= 0}
                  >
                    {item.name} — Stock: {item.stockQuantity} (
                    {formatClp(item.referencePriceClp)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.inventoryItemId ? (
              <p
                id="part-inv-select-error"
                className="text-xs text-destructive"
              >
                {errors.inventoryItemId}
              </p>
            ) : null}
            {selectedInvItem ? (
              <p className="text-[11px] text-muted-foreground tabular-clp">
                Disponible:{" "}
                <strong className="text-foreground">
                  {selectedInvItem.stockQuantity} u.
                </strong>{" "}
                · Costo unit.:{" "}
                <ClpAmount amount={selectedInvItem.unitCostClp} /> · Ref. venta:{" "}
                <ClpAmount amount={selectedInvItem.referencePriceClp} />
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1">
            <Label htmlFor="part-custom-name" className="text-xs font-medium">
              Nombre del repuesto *
            </Label>
            <Input
              id="part-custom-name"
              value={customName}
              onChange={(e) => {
                setCustomName(e.target.value);
                setErrors((prev) => ({ ...prev, partNameSnapshot: undefined }));
              }}
              placeholder="Ej. Ventilador OEM ASUS ROG Strix"
              aria-invalid={Boolean(errors.partNameSnapshot)}
              aria-describedby={
                errors.partNameSnapshot ? "part-custom-name-error" : undefined
              }
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={submitting}
            />
            {errors.partNameSnapshot ? (
              <p
                id="part-custom-name-error"
                className="text-xs text-destructive"
              >
                {errors.partNameSnapshot}
              </p>
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="part-qty" className="text-xs font-medium">
              Cantidad *
            </Label>
            <Input
              id="part-qty"
              type="number"
              inputMode="numeric"
              min={1}
              max={isInventory ? selectedInvItem?.stockQuantity : 999}
              value={quantityText}
              onChange={(e) => {
                setQuantityText(e.target.value);
                setErrors((prev) => ({ ...prev, quantity: undefined }));
              }}
              aria-invalid={Boolean(errors.quantity)}
              aria-describedby={errors.quantity ? "part-qty-error" : undefined}
              className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-sm"
              disabled={submitting}
            />
            {errors.quantity ? (
              <p id="part-qty-error" className="text-xs text-destructive">
                {errors.quantity}
              </p>
            ) : null}
          </div>

          {!isInventory ? (
            <div className="space-y-1">
              <Label htmlFor="part-cost" className="text-xs font-medium">
                Costo compra unit. (CLP)
              </Label>
              <Input
                id="part-cost"
                inputMode="numeric"
                value={unitCostText}
                onChange={(e) => {
                  setUnitCostText(e.target.value);
                  setErrors((prev) => ({ ...prev, unitCostClp: undefined }));
                }}
                aria-invalid={Boolean(errors.unitCostClp)}
                aria-describedby={
                  errors.unitCostClp ? "part-cost-error" : undefined
                }
                placeholder="18000"
                className="h-11 border-border-strong bg-card text-right font-mono tabular-clp sm:h-9 md:text-sm"
                disabled={submitting}
              />
              {errors.unitCostClp ? (
                <p id="part-cost-error" className="text-xs text-destructive">
                  {errors.unitCostClp}
                </p>
              ) : null}
            </div>
          ) : null}

          <div
            className={isInventory ? "space-y-1" : "space-y-1 sm:col-span-2"}
          >
            <Label htmlFor="part-charged" className="text-xs font-medium">
              Precio cobrado unit. (CLP) *
            </Label>
            <Input
              id="part-charged"
              inputMode="numeric"
              value={unitChargedText}
              onChange={(e) => {
                setUnitChargedText(e.target.value);
                setErrors((prev) => ({ ...prev, unitChargedClp: undefined }));
              }}
              aria-invalid={Boolean(errors.unitChargedClp)}
              aria-describedby={
                errors.unitChargedClp ? "part-charged-error" : undefined
              }
              placeholder="28000"
              className="h-11 border-border-strong bg-card text-right font-mono tabular-clp sm:h-9 md:text-sm"
              disabled={submitting}
            />
            {errors.unitChargedClp ? (
              <p id="part-charged-error" className="text-xs text-destructive">
                {errors.unitChargedClp}
              </p>
            ) : null}
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-9"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 sm:min-h-9"
            disabled={submitting}
          >
            {submitting ? "Agregando..." : "Agregar repuesto"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function TabParts({
  order,
  onOrderUpdated,
}: {
  order: ServiceOrderDetailDto;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const [inventoryItems, setInventoryItems] = React.useState<InventoryItem[]>(
    []
  );
  const [addModal, setAddModal] = React.useState<{
    open: boolean;
    sourceType: PartSourceType;
  }>({ open: false, sourceType: "INVENTORY" });

  const [removeTarget, setRemoveTarget] = React.useState<OrderPartItem | null>(
    null
  );
  const [nonRecoverable, setNonRecoverable] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  const isCancelledTerminal = order.status === "CANCELLED";
  const reqIdRef = React.useRef(0);

  const loadInventory = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.inventory
      .list()
      .then((items) => {
        if (reqId !== reqIdRef.current) return;
        setInventoryItems(items.filter((i) => i.isActive));
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        toast.error("No se pudo cargar el inventario disponible.");
      });
  }, []);

  React.useEffect(() => {
    loadInventory();
    const unsubscribe = subscribeMockStore(() => {
      loadInventory();
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [loadInventory]);

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const updated = await apiClient.admin.orders.removePartItem(
        order.id,
        removeTarget.id,
        {
          nonRecoverable:
            removeTarget.sourceType === "INVENTORY" ? nonRecoverable : false,
        }
      );
      onOrderUpdated(updated);
      loadInventory();
      setRemoveTarget(null);
      setNonRecoverable(false);
      toast.success(
        removeTarget.sourceType === "INVENTORY" && !nonRecoverable
          ? `Repuesto retirado y reintegrado al inventario (+${removeTarget.quantity}).`
          : "Repuesto eliminado de la orden."
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible retirar el repuesto."
      );
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Cabecera con 2 botones claramente diferenciados */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-sm font-semibold text-brand-slate">
            Repuestos e insumos de la orden
          </h2>
          <p className="text-xs text-muted-foreground">
            Cobrado:{" "}
            <strong className="font-mono text-foreground tabular-clp">
              <ClpAmount amount={order.partsChargedClp} />
            </strong>{" "}
            · Costo real:{" "}
            <strong className="font-mono text-foreground tabular-clp">
              <ClpAmount amount={order.partsCostClp} />
            </strong>
            {" · "}
            <Link
              href="/admin/inventario"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <span>Ver inventario</span>
              <ArrowSquareOutIcon size={12} aria-hidden="true" />
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={isCancelledTerminal}
            className="min-h-11 font-semibold sm:min-h-9"
            onClick={() =>
              setAddModal({ open: true, sourceType: "INVENTORY" })
            }
          >
            <CubeIcon size={15} weight="bold" aria-hidden="true" />
            + Desde Inventario
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isCancelledTerminal}
            className="min-h-11 font-semibold sm:min-h-9"
            onClick={() =>
              setAddModal({ open: true, sourceType: "CUSTOM_ORDER" })
            }
          >
            <ShoppingBagIcon size={15} aria-hidden="true" />
            + Repuesto Bajo Pedido
          </Button>
        </div>
      </div>

      {isCancelledTerminal ? (
        <p className="rounded-md border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground">
          Esta orden está en estado terminal{" "}
          <strong className="text-foreground">Cancelado / No Reparado</strong>.
          El reintegro de inventario ya fue procesado y los repuestos no pueden
          modificarse.
        </p>
      ) : null}

      {/* Listado */}
      {order.partItems.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={<CubeIcon size={22} aria-hidden="true" />}
            title="Sin repuestos asignados a esta orden"
            description="Agrega un Ítem de Inventario del taller (descuenta stock) o un Repuesto Bajo Pedido."
          />
        </div>
      ) : (
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]">
          {/* Desktop (>= 768px) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-4 py-2.5">
                    Repuesto
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Origen
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Cant.
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Costo unit.
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Cobrado unit.
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Subtotal
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.partItems.map((part) => (
                  <tr key={part.id} className="h-11 hover:bg-muted/35">
                    <td className="px-4 py-2.5 font-medium text-foreground">
                      {part.partNameSnapshot}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <PartSourceBadge sourceType={part.sourceType} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-clp">
                      {part.quantity}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-muted-foreground tabular-clp">
                      <ClpAmount amount={part.unitCostClp} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-clp">
                      <ClpAmount amount={part.unitChargedClp} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-foreground tabular-clp">
                      <ClpAmount amount={part.quantity * part.unitChargedClp} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isCancelledTerminal}
                        className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Quitar ${part.partNameSnapshot}`}
                        onClick={() => {
                          setNonRecoverable(false);
                          setRemoveTarget(part);
                        }}
                      >
                        <TrashIcon size={15} aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil (< 768px) */}
          <ul className="divide-y divide-border md:hidden">
            {order.partItems.map((part) => (
              <li key={part.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground break-anywhere">
                      {part.partNameSnapshot}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <PartSourceBadge sourceType={part.sourceType} />
                      <span className="font-mono text-xs text-muted-foreground tabular-clp">
                        x{part.quantity}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isCancelledTerminal}
                    className="size-11 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Quitar ${part.partNameSnapshot}`}
                    onClick={() => {
                      setNonRecoverable(false);
                      setRemoveTarget(part);
                    }}
                  >
                    <TrashIcon size={16} aria-hidden="true" />
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-muted-foreground tabular-clp">
                    Costo: <ClpAmount amount={part.unitCostClp} /> · Unit.:{" "}
                    <ClpAmount amount={part.unitChargedClp} />
                  </span>
                  <span className="font-mono font-semibold text-foreground tabular-clp">
                    Subtotal:{" "}
                    <ClpAmount amount={part.quantity * part.unitChargedClp} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AddPartDialog
        orderId={order.id}
        sourceType={addModal.sourceType}
        inventoryItems={inventoryItems}
        open={addModal.open}
        onOpenChange={(open) => setAddModal((prev) => ({ ...prev, open }))}
        onOrderUpdated={(updated) => {
          onOrderUpdated(updated);
          loadInventory();
        }}
      />

      <AlertDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRemoveTarget(null);
            setNonRecoverable(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar repuesto de la orden?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará{" "}
              <strong>
                {removeTarget?.partNameSnapshot} (x{removeTarget?.quantity})
              </strong>{" "}
              y se recalcularán los totales de la orden.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {removeTarget?.sourceType === "INVENTORY" ? (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-muted/40 p-3 text-xs">
              <Checkbox
                checked={nonRecoverable}
                onCheckedChange={(checked) =>
                  setNonRecoverable(Boolean(checked))
                }
              />
              <span>
                <span className="font-semibold text-foreground">
                  Marcar como no recuperable
                </span>
                <span className="mt-0.5 block text-muted-foreground">
                  Si queda desmarcado, se reintegrará automáticamente (+
                  {removeTarget.quantity}) al stock del inventario mediante un
                  movimiento &ldquo;Reintegro&rdquo;.
                </span>
              </span>
            </label>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel
              className="min-h-11 sm:min-h-9"
              disabled={removing}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11 sm:min-h-9"
              disabled={removing}
              onClick={() => void handleConfirmRemove()}
            >
              {removing ? "Quitando..." : "Quitar repuesto"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
