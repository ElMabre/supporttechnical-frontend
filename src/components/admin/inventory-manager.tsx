"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ArrowsClockwiseIcon,
  ClockCounterClockwiseIcon,
  CubeIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  WrenchIcon,
  XIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { ListPagination } from "@/components/shared/list-pagination";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  formatDateTimeCl,
  normalizeSearchText,
  parseSignedClpInput,
} from "@/lib/admin/hito4a-helpers";
import {
  computeMovementPreview,
  DEFAULT_INVENTORY_CATEGORIES,
  validateInventoryItemForm,
  validateInventoryMovementForm,
  type InventoryItemFormErrors,
  type InventoryMovementFormErrors,
  type ManualMovementType,
} from "@/lib/admin/hito4b-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type InventoryItem,
  type InventoryMovement,
  type InventoryMovementType,
} from "@/lib/api/types";
import { paginateItems } from "@/lib/admin/hito5-cms-helpers";
import { INVENTORY_MOVEMENT_LABELS } from "@/lib/domain/labels";
import { cn } from "@/lib/utils";

const MOVEMENT_BADGE_STYLES: Record<
  InventoryMovementType,
  { className: string; icon: React.ReactNode }
> = {
  IN: {
    className: "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]",
    icon: <ArrowDownLeftIcon size={13} aria-hidden="true" />,
  },
  OUT_ORDER: {
    className: "bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]",
    icon: <ArrowUpRightIcon size={13} aria-hidden="true" />,
  },
  OUT_WORKSHOP: {
    className: "bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]",
    icon: <WrenchIcon size={13} aria-hidden="true" />,
  },
  RETURN: {
    className: "bg-[#CCFBF1] text-[#115E59] border-[#5EEAD4]",
    icon: <ArrowsClockwiseIcon size={13} aria-hidden="true" />,
  },
  ADJUSTMENT: {
    className: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
    icon: <SlidersHorizontalIcon size={13} aria-hidden="true" />,
  },
};

function MovementTypeBadge({ type }: { type: InventoryMovementType }) {
  const style = MOVEMENT_BADGE_STYLES[type];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight whitespace-nowrap",
        style.className
      )}
    >
      {style.icon}
      <span>{INVENTORY_MOVEMENT_LABELS[type]}</span>
    </span>
  );
}

export function InventoryManagerSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-9 w-full sm:w-80" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

/* ===========================
   Dialog Crear / Editar Ítem
   =========================== */

function InventoryItemDialog({
  item,
  existingCategories,
  open,
  onOpenChange,
  onSaved,
}: {
  item: InventoryItem | null;
  existingCategories: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (saved: InventoryItem) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <InventoryItemDialogInner
          key={item?.id ?? "new"}
          item={item}
          existingCategories={existingCategories}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function InventoryItemDialogInner({
  item,
  existingCategories,
  onOpenChange,
  onSaved,
}: {
  item: InventoryItem | null;
  existingCategories: string[];
  onOpenChange: (open: boolean) => void;
  onSaved: (saved: InventoryItem) => void;
}) {
  const isEditing = Boolean(item);
  const [sku, setSku] = React.useState(item?.sku ?? "");
  const [name, setName] = React.useState(item?.name ?? "");
  const [category, setCategory] = React.useState(item?.category ?? "Consumibles");
  const [description, setDescription] = React.useState(item?.description ?? "");
  const [stockQuantityText, setStockQuantityText] = React.useState(
    item ? String(item.stockQuantity) : "0"
  );
  const [unitCostText, setUnitCostText] = React.useState(
    item ? String(item.unitCostClp) : ""
  );
  const [referencePriceText, setReferencePriceText] = React.useState(
    item ? String(item.referencePriceClp) : ""
  );
  const [isActive, setIsActive] = React.useState(item?.isActive ?? true);
  const [errors, setErrors] = React.useState<InventoryItemFormErrors>({});
  const [saving, setSaving] = React.useState(false);

  const suggestedCategories = React.useMemo(() => {
    const merged = new Set<string>([
      ...DEFAULT_INVENTORY_CATEGORIES,
      ...existingCategories,
    ]);
    return Array.from(merged);
  }, [existingCategories]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateInventoryItemForm({
      name,
      category,
      stockQuantityText,
      unitCostText,
      referencePriceText,
      isEditing,
    });
    setErrors(validationErrors);

    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["name", "inv-name"],
      ["category", "inv-category"],
      ["stockQuantity", "inv-stock"],
      ["unitCostClp", "inv-cost"],
      ["referencePriceClp", "inv-price"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    const parsedCost = parseSignedClpInput(unitCostText) ?? 0;
    const parsedPrice = parseSignedClpInput(referencePriceText) ?? 0;
    const parsedStock = parseSignedClpInput(stockQuantityText) ?? 0;

    setSaving(true);
    try {
      const saved = item
        ? await apiClient.admin.inventory.update(item.id, {
            sku: sku.trim() || null,
            name: name.trim(),
            category: category.trim(),
            description: description.trim() || null,
            unitCostClp: parsedCost,
            referencePriceClp: parsedPrice,
            isActive,
          })
        : await apiClient.admin.inventory.create({
            sku: sku.trim() || null,
            name: name.trim(),
            category: category.trim(),
            description: description.trim() || null,
            stockQuantity: parsedStock,
            unitCostClp: parsedCost,
            referencePriceClp: parsedPrice,
            isActive,
          });

      toast.success(
        isEditing
          ? `Ítem "${saved.name}" actualizado.`
          : `Ítem "${saved.name}" registrado en inventario.`
      );
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible guardar el ítem de inventario."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Editar Ítem de Inventario" : "Nuevo Ítem de Inventario"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Actualiza datos comerciales o estado del ítem. El stock se ajusta mediante movimientos auditables."
            : "Registra un repuesto o consumible por unidad cerrada (ej. SSD, RAM, jeringa de pasta térmica o cable)."}
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="inv-name" className="text-xs font-medium">
              Nombre del ítem *
            </Label>
            <Input
              id="inv-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Ej. SSD NVMe Kingston 500GB o Pasta Arctic MX-6 4g"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "inv-name-error" : undefined}
              className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
              disabled={saving}
            />
            {errors.name ? (
              <p id="inv-name-error" className="text-xs text-destructive">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="inv-sku" className="text-xs font-medium">
              SKU (opcional)
            </Label>
            <Input
              id="inv-sku"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="ST-SSD-500"
              autoCapitalize="characters"
              autoCorrect="off"
              className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-sm"
              disabled={saving}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="inv-category" className="text-xs font-medium">
            Categoría *
          </Label>
          <Input
            id="inv-category"
            list="inventory-category-suggestions"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setErrors((prev) => ({ ...prev, category: undefined }));
            }}
            placeholder="Ej. Consumibles, Almacenamiento, Memoria RAM"
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? "inv-category-error" : undefined}
            className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
            disabled={saving}
          />
          <datalist id="inventory-category-suggestions">
            {suggestedCategories.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
          {errors.category ? (
            <p id="inv-category-error" className="text-xs text-destructive">
              {errors.category}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="inv-description" className="text-xs font-medium">
            Descripción técnica / presentación (opcional)
          </Label>
          <Textarea
            id="inv-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej. Envase cerrado 4g, rendimiento estimado 8-10 mantenciones."
            className="border-border-strong bg-card md:text-sm"
            disabled={saving}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {!isEditing ? (
            <div className="space-y-1">
              <Label htmlFor="inv-stock" className="text-xs font-medium">
                Stock inicial (u.) *
              </Label>
              <Input
                id="inv-stock"
                inputMode="numeric"
                value={stockQuantityText}
                onChange={(e) => {
                  setStockQuantityText(e.target.value);
                  setErrors((prev) => ({ ...prev, stockQuantity: undefined }));
                }}
                aria-invalid={Boolean(errors.stockQuantity)}
                aria-describedby={
                  errors.stockQuantity ? "inv-stock-error" : undefined
                }
                className="h-11 border-border-strong bg-card text-right font-mono tabular-clp sm:h-9 md:text-sm"
                disabled={saving}
              />
              {errors.stockQuantity ? (
                <p id="inv-stock-error" className="text-xs text-destructive">
                  {errors.stockQuantity}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground">
                Stock actual (solo lectura)
              </Label>
              <div className="flex h-11 items-center justify-end rounded-md border border-border bg-muted/50 px-3 font-mono text-sm font-semibold text-foreground tabular-clp sm:h-9">
                {item?.stockQuantity ?? 0} u.
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="inv-cost" className="text-xs font-medium">
              Costo unit. (CLP) *
            </Label>
            <Input
              id="inv-cost"
              inputMode="numeric"
              value={unitCostText}
              onChange={(e) => {
                setUnitCostText(e.target.value);
                setErrors((prev) => ({ ...prev, unitCostClp: undefined }));
              }}
              placeholder="18000"
              aria-invalid={Boolean(errors.unitCostClp)}
              aria-describedby={errors.unitCostClp ? "inv-cost-error" : undefined}
              className="h-11 border-border-strong bg-card text-right font-mono tabular-clp sm:h-9 md:text-sm"
              disabled={saving}
            />
            {errors.unitCostClp ? (
              <p id="inv-cost-error" className="text-xs text-destructive">
                {errors.unitCostClp}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="inv-price" className="text-xs font-medium">
              Precio ref. (CLP) *
            </Label>
            <Input
              id="inv-price"
              inputMode="numeric"
              value={referencePriceText}
              onChange={(e) => {
                setReferencePriceText(e.target.value);
                setErrors((prev) => ({ ...prev, referencePriceClp: undefined }));
              }}
              placeholder="28000"
              aria-invalid={Boolean(errors.referencePriceClp)}
              aria-describedby={
                errors.referencePriceClp ? "inv-price-error" : undefined
              }
              className="h-11 border-border-strong bg-card text-right font-mono tabular-clp sm:h-9 md:text-sm"
              disabled={saving}
            />
            {errors.referencePriceClp ? (
              <p id="inv-price-error" className="text-xs text-destructive">
                {errors.referencePriceClp}
              </p>
            ) : null}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border bg-muted/35 px-3 py-2.5 text-xs">
          <span>
            <span className="font-semibold text-foreground">
              Ítem activo para asignar a órdenes
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              Desactívalo si dejaste de trabajar este repuesto sin perder su
              historial de movimientos.
            </span>
          </span>
          <Switch
            checked={isActive}
            onCheckedChange={setIsActive}
            disabled={saving}
            aria-label="Ítem activo en catálogo"
          />
        </label>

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
                : "Crear ítem"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/* ===========================
   Dialog Registrar Movimiento
   =========================== */

const MANUAL_MOVEMENT_OPTIONS: Array<{
  type: ManualMovementType;
  label: string;
  helper: string;
  placeholder: string;
}> = [
  {
    type: "IN",
    label: "Entrada",
    helper: "Suma unidades al stock actual (reposición o compra).",
    placeholder: "Ej. Compra reposición proveedor local",
  },
  {
    type: "OUT_WORKSHOP",
    label: "Salida taller",
    helper:
      "Descuenta una unidad cerrada usada en mesón (ej. jeringa de pasta térmica o botella de alcohol).",
    placeholder: "Ej. Apertura de envase para uso general en taller",
  },
  {
    type: "ADJUSTMENT",
    label: "Ajuste",
    helper:
      "Corrige diferencias de inventario físico. Acepta valores positivos (+2) o negativos (-1).",
    placeholder: "Ej. Ajuste tras conteo físico mensual",
  },
];

function InventoryMovementDialog({
  item,
  initialType,
  open,
  onOpenChange,
  onApplied,
}: {
  item: InventoryItem | null;
  initialType: ManualMovementType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplied: (updated: InventoryItem) => void;
}) {
  return (
    <Dialog open={open && Boolean(item)} onOpenChange={onOpenChange}>
      {open && item ? (
        <InventoryMovementDialogInner
          key={`${item.id}-${initialType}`}
          item={item}
          initialType={initialType}
          onOpenChange={onOpenChange}
          onApplied={onApplied}
        />
      ) : null}
    </Dialog>
  );
}

function InventoryMovementDialogInner({
  item,
  initialType,
  onOpenChange,
  onApplied,
}: {
  item: InventoryItem;
  initialType: ManualMovementType;
  onOpenChange: (open: boolean) => void;
  onApplied: (updated: InventoryItem) => void;
}) {
  const [movementType, setMovementType] =
    React.useState<ManualMovementType>(initialType);
  const [quantityText, setQuantityText] = React.useState("1");
  const [reason, setReason] = React.useState("");
  const [errors, setErrors] = React.useState<InventoryMovementFormErrors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const activeOption =
    MANUAL_MOVEMENT_OPTIONS.find((o) => o.type === movementType) ??
    MANUAL_MOVEMENT_OPTIONS[0];

  const preview = computeMovementPreview({
    currentStock: item.stockQuantity,
    movementType,
    rawQuantity: quantityText,
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateInventoryMovementForm({
      currentStock: item.stockQuantity,
      movementType,
      rawQuantity: quantityText,
    });
    setErrors(validationErrors);
    if (validationErrors.quantity) {
      document.getElementById("mov-qty")?.focus();
      return;
    }

    const parsed = parseSignedClpInput(quantityText) ?? 0;
    const quantityDelta =
      movementType === "IN"
        ? Math.abs(parsed)
        : movementType === "OUT_WORKSHOP"
          ? -Math.abs(parsed)
          : parsed;

    setSubmitting(true);
    try {
      const result = await apiClient.admin.inventory.createMovement(item.id, {
        movementType,
        quantityDelta,
        reason: reason.trim() || null,
      });
      toast.success(
        `Movimiento "${INVENTORY_MOVEMENT_LABELS[movementType]}" registrado. Stock actual: ${result.item.stockQuantity} u.`
      );
      onApplied(result.item);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible registrar el movimiento de stock."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Registrar movimiento de stock</DialogTitle>
        <DialogDescription>
          {item.name}
          {item.sku ? ` · SKU ${item.sku}` : ""}
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Tipo de movimiento</Label>
          <div
            role="group"
            aria-label="Tipo de movimiento de inventario"
            className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted/60 p-1"
          >
            {MANUAL_MOVEMENT_OPTIONS.map((opt) => {
              const selected = movementType === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  aria-pressed={selected}
                  disabled={submitting}
                  onClick={() => {
                    setMovementType(opt.type);
                    setErrors({});
                  }}
                  className={cn(
                    "min-h-11 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9",
                    selected
                      ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-card hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{activeOption.helper}</p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="mov-qty" className="text-xs font-medium">
            {movementType === "ADJUSTMENT"
              ? "Variación de unidades (ej. +2 o -1) *"
              : "Cantidad de unidades *"}
          </Label>
          <Input
            id="mov-qty"
            inputMode={movementType === "ADJUSTMENT" ? "text" : "numeric"}
            value={quantityText}
            onChange={(e) => {
              setQuantityText(e.target.value);
              setErrors({});
            }}
            placeholder={movementType === "ADJUSTMENT" ? "-1 o 2" : "1"}
            aria-invalid={Boolean(errors.quantity)}
            aria-describedby={errors.quantity ? "mov-qty-error" : undefined}
            className="h-11 border-border-strong bg-card text-right font-mono tabular-clp sm:h-9 md:text-sm"
            disabled={submitting}
          />
          {errors.quantity ? (
            <p id="mov-qty-error" className="text-xs text-destructive">
              {errors.quantity}
            </p>
          ) : null}
        </div>

        {/* Vista previa en vivo del stock resultante (regla >= 0) */}
        <div
          className={cn(
            "grid grid-cols-3 gap-2 rounded-lg border p-3 text-center text-xs",
            preview.resultingStock !== null && preview.resultingStock < 0
              ? "border-destructive/50 bg-destructive/5"
              : "border-border bg-muted/40"
          )}
        >
          <div>
            <p className="text-[11px] text-muted-foreground">Stock actual</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-clp">
              {item.stockQuantity}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Variación</p>
            <p
              className={cn(
                "mt-0.5 font-mono text-sm font-semibold tabular-clp",
                preview.delta === null || preview.delta === 0
                  ? "text-muted-foreground"
                  : preview.delta > 0
                    ? "text-[#047857]"
                    : "text-[#9A3412]"
              )}
            >
              {preview.delta === null
                ? "—"
                : preview.delta > 0
                  ? `+${preview.delta}`
                  : String(preview.delta)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Resultante</p>
            <p
              className={cn(
                "mt-0.5 font-mono text-sm font-bold tabular-clp",
                preview.resultingStock !== null && preview.resultingStock < 0
                  ? "text-destructive"
                  : "text-foreground"
              )}
            >
              {preview.resultingStock === null ? "—" : preview.resultingStock}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="mov-reason" className="text-xs font-medium">
            Motivo / observación (opcional)
          </Label>
          <Textarea
            id="mov-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={activeOption.placeholder}
            className="border-border-strong bg-card md:text-sm"
            disabled={submitting}
          />
        </div>

        <DialogFooter className="pt-1">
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
            disabled={
              submitting ||
              (preview.resultingStock !== null && preview.resultingStock < 0)
            }
          >
            {submitting ? "Registrando..." : "Confirmar movimiento"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/* ===========================
   Sheet Historial de Movimientos
   =========================== */

function InventoryMovementsSheet({
  item,
  open,
  onOpenChange,
  onRequestNewMovement,
}: {
  item: InventoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestNewMovement: (item: InventoryItem, type: ManualMovementType) => void;
}) {
  return (
    <Sheet open={open && Boolean(item)} onOpenChange={onOpenChange}>
      {open && item ? (
        <InventoryMovementsSheetInner
          key={item.id}
          item={item}
          onOpenChange={onOpenChange}
          onRequestNewMovement={onRequestNewMovement}
        />
      ) : null}
    </Sheet>
  );
}

function InventoryMovementsSheetInner({
  item,
  onOpenChange,
  onRequestNewMovement,
}: {
  item: InventoryItem;
  onOpenChange: (open: boolean) => void;
  onRequestNewMovement: (item: InventoryItem, type: ManualMovementType) => void;
}) {
  const [movements, setMovements] = React.useState<InventoryMovement[] | null>(
    null
  );
  const [loadError, setLoadError] = React.useState(false);
  const reqIdRef = React.useRef(0);
  const itemId = item.id;

  const loadMovements = React.useCallback((inventoryItemId: string) => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.inventory
      .listMovements(inventoryItemId)
      .then((rows) => {
        if (reqId !== reqIdRef.current) return;
        setMovements(rows);
        setLoadError(false);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setLoadError(true);
        setMovements([]);
      });
  }, []);

  React.useEffect(() => {
    loadMovements(itemId);
    const unsubscribe = subscribeMockStore(() => {
      loadMovements(itemId);
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [itemId, loadMovements]);

  return (
    <SheetContent
      side="right"
      className="flex w-full flex-col gap-0 p-0 pt-[env(safe-area-inset-top,0px)] sm:max-w-lg"
    >
      <SheetHeader className="border-b border-border px-5 py-4 pr-14">
        <SheetTitle className="font-heading text-base font-bold text-brand-slate">
          Historial de movimientos
        </SheetTitle>
        <SheetDescription className="text-xs text-muted-foreground break-anywhere">
          {item.name}
          {item.sku ? ` · ${item.sku}` : ""} · Stock actual:{" "}
          <strong className="font-mono text-foreground tabular-clp">
            {item.stockQuantity} u.
          </strong>
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/35 px-5 py-2.5">
        <Button
          type="button"
          size="sm"
          variant="default"
          className="min-h-11 md:min-h-8"
          onClick={() => onRequestNewMovement(item, "IN")}
        >
          <ArrowDownLeftIcon size={14} aria-hidden="true" />
          Entrada
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-11 md:min-h-8"
          onClick={() => onRequestNewMovement(item, "OUT_WORKSHOP")}
        >
          <WrenchIcon size={14} aria-hidden="true" />
          Salida taller
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-11 md:min-h-8"
          onClick={() => onRequestNewMovement(item, "ADJUSTMENT")}
        >
          <SlidersHorizontalIcon size={14} aria-hidden="true" />
          Ajuste
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        {movements === null ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        ) : loadError ? (
          <EmptyState
            icon={<ClockCounterClockwiseIcon size={22} aria-hidden="true" />}
            title="No se pudo cargar el historial"
            description="Intenta nuevamente en unos segundos."
          />
        ) : movements.length === 0 ? (
          <EmptyState
            icon={<ClockCounterClockwiseIcon size={22} aria-hidden="true" />}
            title="Sin movimientos registrados"
            description="Las entradas, salidas de taller, salidas por orden, reintegros y ajustes aparecerán aquí."
          />
        ) : (
          <ol className="space-y-2.5">
            {movements.map((mov) => (
              <li
                key={mov.id}
                className="rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <MovementTypeBadge type={mov.movementType} />
                  <span className="font-mono text-xs text-muted-foreground tabular-clp">
                    {formatDateTimeCl(mov.createdAt)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "font-mono text-base font-bold tabular-clp",
                      mov.quantityDelta > 0
                        ? "text-[#047857]"
                        : "text-[#9A3412]"
                    )}
                  >
                    {mov.quantityDelta > 0
                      ? `+${mov.quantityDelta} u.`
                      : `${mov.quantityDelta} u.`}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-clp">
                    Stock resultante:{" "}
                    <strong className="font-mono text-foreground">
                      {mov.stockAfter} u.
                    </strong>
                  </span>
                </div>

                {mov.reason ? (
                  <p className="mt-1.5 text-xs text-foreground break-anywhere">
                    {mov.reason}
                  </p>
                ) : null}

                {mov.serviceOrderId ? (
                  <div className="mt-2 border-t border-border/70 pt-2">
                    <Link
                      href={`/admin/ordenes/${mov.serviceOrderId}`}
                      onClick={() => onOpenChange(false)}
                      className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-primary hover:underline md:min-h-0"
                    >
                      <span>
                        Ver Orden{" "}
                        <span className="font-mono">
                          {mov.orderCode ?? mov.serviceOrderId}
                        </span>
                      </span>
                      <ArrowUpRightIcon size={13} aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </SheetContent>
  );
}

/* ===========================
   Vista Principal de Inventario
   =========================== */

export function InventoryManager() {
  const [items, setItems] = React.useState<InventoryItem[] | null>(null);
  const [loadError, setLoadError] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [showInactive, setShowInactive] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const [itemDialog, setItemDialog] = React.useState<{
    open: boolean;
    item: InventoryItem | null;
  }>({ open: false, item: null });

  const [movementDialog, setMovementDialog] = React.useState<{
    open: boolean;
    itemId: string | null;
    type: ManualMovementType;
  }>({ open: false, itemId: null, type: "IN" });

  const [historyItemId, setHistoryItemId] = React.useState<string | null>(null);

  const reqIdRef = React.useRef(0);

  const loadInventory = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.inventory
      .list()
      .then((list) => {
        if (reqId !== reqIdRef.current) return;
        setItems(list);
        setLoadError(false);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setLoadError(true);
        setItems([]);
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

  const categories = React.useMemo(() => {
    if (!items) return [];
    const set = new Set<string>();
    for (const it of items) {
      if (it.category.trim()) set.add(it.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [items]);

  const filteredItems = React.useMemo(() => {
    if (!items) return [];
    const q = normalizeSearchText(searchQuery);
    return items.filter((item) => {
      if (!showInactive && !item.isActive) return false;
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeSearchText(
        `${item.sku ?? ""} ${item.name} ${item.category} ${item.description ?? ""}`
      );
      return hay.includes(q);
    });
  }, [items, searchQuery, selectedCategory, showInactive]);

  const stats = React.useMemo(() => {
    const activeItems = (items ?? []).filter((i) => i.isActive);
    const totalUnits = activeItems.reduce((acc, i) => acc + i.stockQuantity, 0);
    const totalCostValue = activeItems.reduce(
      (acc, i) => acc + i.stockQuantity * i.unitCostClp,
      0
    );
    return {
      activeCount: activeItems.length,
      totalUnits,
      totalCostValue,
    };
  }, [items]);

  const activeMovementItem = React.useMemo(
    () => items?.find((i) => i.id === movementDialog.itemId) ?? null,
    [items, movementDialog.itemId]
  );

  const activeHistoryItem = React.useMemo(
    () => items?.find((i) => i.id === historyItemId) ?? null,
    [items, historyItemId]
  );

  if (items === null) {
    return <InventoryManagerSkeleton />;
  }

  return (
    <div className="space-y-4">
      {/* Encabezado operativo */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-bold tracking-tight text-brand-slate sm:text-2xl">
            Inventario Híbrido
          </h1>
          <p className="text-xs text-muted-foreground sm:text-[13px]">
            Repuestos y consumibles por unidad cerrada con trazabilidad de
            entradas, salidas y reintegros desde Órdenes de Servicio.
          </p>
        </div>

        <Button
          type="button"
          variant="default"
          className="min-h-11 shrink-0 font-semibold sm:min-h-9"
          onClick={() => setItemDialog({ open: true, item: null })}
        >
          <PlusIcon size={16} weight="bold" aria-hidden="true" />
          Nuevo Ítem
        </Button>
      </div>

      {/* 3 métricas limpias (sin alertas de stock mínimo en MVP) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]">
          <p className="text-xs font-medium text-muted-foreground">
            Ítems activos en catálogo
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-slate tabular-clp">
            {stats.activeCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]">
          <p className="text-xs font-medium text-muted-foreground">
            Unidades disponibles en taller
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-slate tabular-clp">
            {stats.totalUnits}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]">
          <p className="text-xs font-medium text-muted-foreground">
            Stock valorizado (costo CLP)
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-slate tabular-clp">
            <ClpAmount amount={stats.totalCostValue} />
          </p>
        </div>
      </div>

      {/* Barra de búsqueda y filtros */}
      <div className="space-y-3 rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <MagnifyingGlassIcon
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, SKU o categoría..."
              aria-label="Buscar en inventario"
              className="h-11 border-border-strong bg-background pr-11 pl-9 md:h-9 md:pr-9 md:text-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground md:right-1 md:size-7"
              >
                <XIcon size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Switch
              checked={showInactive}
              onCheckedChange={setShowInactive}
              aria-label="Mostrar ítems inactivos"
            />
            <span>Mostrar inactivos</span>
          </label>
        </div>

        {categories.length > 0 ? (
          <div
            role="group"
            aria-label="Filtrar inventario por categoría"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === "ALL"}
              onClick={() => setSelectedCategory("ALL")}
              className={cn(
                "min-h-11 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors md:min-h-8 md:px-3",
                selectedCategory === "ALL"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground"
              )}
            >
              Todas
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "min-h-11 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors md:min-h-8 md:px-3",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Tabla desktop (>= 768px) y tarjetas operativas móvil (< 768px) */}
      {(() => {
        const pagedInventory = paginateItems(filteredItems, page, 20);
        if (loadError) {
          return (
            <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
              <EmptyState
                icon={<CubeIcon size={22} aria-hidden="true" />}
                title="Error al cargar el inventario"
                description="No se pudo obtener el listado de ítems. Intenta recargar."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 md:min-h-9"
                    onClick={loadInventory}
                  >
                    Reintentar
                  </Button>
                }
              />
            </div>
          );
        }
        if (filteredItems.length === 0) {
          return (
            <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
              <EmptyState
                icon={<CubeIcon size={22} aria-hidden="true" />}
                title={
                  items.length === 0
                    ? "Aún no hay ítems en inventario"
                    : "Sin coincidencias en el inventario"
                }
                description={
                  items.length === 0
                    ? "Registra repuestos o consumibles del taller para descontarlos en tus Órdenes de Servicio."
                    : "Ajusta el texto de búsqueda o los filtros de categoría."
                }
                action={
                  items.length === 0 ? (
                    <Button
                      size="sm"
                      className="min-h-11 md:min-h-9"
                      onClick={() => setItemDialog({ open: true, item: null })}
                    >
                      <PlusIcon size={15} weight="bold" aria-hidden="true" />
                      Nuevo Ítem
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11 md:min-h-9"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("ALL");
                        setShowInactive(false);
                        setPage(1);
                      }}
                    >
                      Limpiar filtros
                    </Button>
                  )
                }
              />
            </div>
          );
        }
        return (
          <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]">
            {/* Escritorio (>= 768px) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    <th scope="col" className="px-4 py-2.5">
                      SKU
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Ítem / Categoría
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Stock
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Costo unit.
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Precio ref.
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Movimientos y acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagedInventory.items.map((item) => (
                  <tr
                    key={item.id}
                    className={cn(
                      "min-h-11 transition-colors hover:bg-muted/35",
                      !item.isActive && "opacity-65"
                    )}
                  >
                    <td
                      title={item.sku ?? undefined}
                      className="max-w-[160px] truncate px-4 py-2.5 font-mono text-xs text-muted-foreground"
                    >
                      {item.sku ?? "—"}
                    </td>
                    <td className="max-w-xs px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-foreground break-anywhere">
                          {item.name}
                        </span>
                        {!item.isActive ? (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground whitespace-nowrap">
                            Inactivo
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground break-anywhere">
                        {item.category}
                        {item.description ? ` · ${item.description}` : ""}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap tabular-clp">
                      <span
                        className={
                          item.stockQuantity === 0
                            ? "text-muted-foreground"
                            : "text-foreground"
                        }
                      >
                        {item.stockQuantity} u.
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-muted-foreground whitespace-nowrap tabular-clp">
                      <ClpAmount amount={item.unitCostClp} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-foreground whitespace-nowrap tabular-clp">
                      <ClpAmount amount={item.referencePriceClp} />
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          onClick={() =>
                            setMovementDialog({
                              open: true,
                              itemId: item.id,
                              type: "IN",
                            })
                          }
                        >
                          <ArrowDownLeftIcon size={13} aria-hidden="true" />
                          Entrada
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          disabled={item.stockQuantity === 0}
                          onClick={() =>
                            setMovementDialog({
                              open: true,
                              itemId: item.id,
                              type: "OUT_WORKSHOP",
                            })
                          }
                        >
                          <WrenchIcon size={13} aria-hidden="true" />
                          Salida
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Ajustar stock de ${item.name}`}
                          title="Ajuste de stock"
                          onClick={() =>
                            setMovementDialog({
                              open: true,
                              itemId: item.id,
                              type: "ADJUSTMENT",
                            })
                          }
                        >
                          <SlidersHorizontalIcon size={15} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Ver historial de movimientos de ${item.name}`}
                          title="Historial de movimientos"
                          onClick={() => setHistoryItemId(item.id)}
                        >
                          <ClockCounterClockwiseIcon
                            size={15}
                            aria-hidden="true"
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Editar ${item.name}`}
                          title="Editar ítem"
                          onClick={() => setItemDialog({ open: true, item })}
                        >
                          <PencilSimpleIcon size={15} aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil (< 768px): Tarjetas operativas compactas con áreas táctiles >= 44×44px */}
          <ul className="divide-y divide-border md:hidden">
            {pagedInventory.items.map((item) => (
              <li
                key={item.id}
                className={cn("space-y-3 p-4", !item.isActive && "opacity-70")}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-foreground break-anywhere">
                        {item.name}
                      </p>
                      {!item.isActive ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground whitespace-nowrap">
                          Inactivo
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground break-anywhere">
                      {item.category}
                      {item.sku ? (
                        <>
                          {" · "}
                          <span className="font-mono break-anywhere">{item.sku}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-right">
                    <span className="block text-[10px] font-medium text-muted-foreground">
                      Stock
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground tabular-clp">
                      {item.stockQuantity} u.
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-muted-foreground tabular-clp">
                    Costo: <ClpAmount amount={item.unitCostClp} />
                  </span>
                  <span className="font-mono font-semibold text-foreground tabular-clp">
                    Ref. venta: <ClpAmount amount={item.referencePriceClp} />
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 text-xs font-medium"
                    onClick={() =>
                      setMovementDialog({
                        open: true,
                        itemId: item.id,
                        type: "IN",
                      })
                    }
                  >
                    <ArrowDownLeftIcon size={15} aria-hidden="true" />
                    Entrada
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 text-xs font-medium"
                    disabled={item.stockQuantity === 0}
                    onClick={() =>
                      setMovementDialog({
                        open: true,
                        itemId: item.id,
                        type: "OUT_WORKSHOP",
                      })
                    }
                  >
                    <WrenchIcon size={15} aria-hidden="true" />
                    Salida taller
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 border border-border text-xs"
                    onClick={() =>
                      setMovementDialog({
                        open: true,
                        itemId: item.id,
                        type: "ADJUSTMENT",
                      })
                    }
                  >
                    <SlidersHorizontalIcon size={15} aria-hidden="true" />
                    Ajuste
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 border border-border text-xs"
                    onClick={() => setHistoryItemId(item.id)}
                  >
                    <ClockCounterClockwiseIcon size={15} aria-hidden="true" />
                    Historial
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 border border-border text-xs"
                    onClick={() => setItemDialog({ open: true, item })}
                  >
                    <PencilSimpleIcon size={15} aria-hidden="true" />
                    Editar
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <ListPagination
            currentPage={pagedInventory.currentPage}
            totalPages={pagedInventory.totalPages}
            startIndex={pagedInventory.startIndex}
            endIndex={pagedInventory.endIndex}
            total={pagedInventory.total}
            singularLabel="ítem"
            pluralLabel="ítems"
            onPageChange={setPage}
          />
        </section>
        );
      })()}

      <InventoryItemDialog
        item={itemDialog.item}
        existingCategories={categories}
        open={itemDialog.open}
        onOpenChange={(open) => setItemDialog((prev) => ({ ...prev, open }))}
        onSaved={() => loadInventory()}
      />

      <InventoryMovementDialog
        item={activeMovementItem}
        initialType={movementDialog.type}
        open={movementDialog.open}
        onOpenChange={(open) => setMovementDialog((prev) => ({ ...prev, open }))}
        onApplied={() => loadInventory()}
      />

      <InventoryMovementsSheet
        item={activeHistoryItem}
        open={Boolean(historyItemId)}
        onOpenChange={(open) => {
          if (!open) setHistoryItemId(null);
        }}
        onRequestNewMovement={(target, type) => {
          setMovementDialog({ open: true, itemId: target.id, type });
        }}
      />
    </div>
  );
}
