"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  CheckIcon,
  EyeIcon,
  EyeSlashIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
  WarningCircleIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ClpAmount } from "@/components/shared/clp-amount";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type AdminServiceDto,
  type EquipmentCategory,
} from "@/lib/api/types";
import {
  normalizeSearchText,
  parseSignedClpInput,
} from "@/lib/admin/hito4a-helpers";
import {
  formatCountEs,
  parseServiceHighlightsInput,
  resolveServiceHighlights,
  slugifyServiceName,
  validateServiceForm,
  type ServiceFormErrors,
} from "@/lib/admin/hito5-cms-helpers";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
} from "@/lib/domain/labels";
import { cn } from "@/lib/utils";

interface CmsServicesTabProps {
  services: AdminServiceDto[];
  onRefresh: () => Promise<void>;
}

interface ServiceEditorDialogProps {
  open: boolean;
  service: AdminServiceDto | null;
  nextOrder: number;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}

function ServiceEditorDialog({
  open,
  service,
  nextOrder,
  onOpenChange,
  onSaved,
}: ServiceEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ServiceEditorInner
          key={service ? `${service.id}-${service.updatedAt}` : "new-service"}
          service={service}
          nextOrder={nextOrder}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function ServiceEditorInner({
  service,
  nextOrder,
  onClose,
  onSaved,
}: {
  service: AdminServiceDto | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const isEditing = Boolean(service);
  const [name, setName] = React.useState(service?.name ?? "");
  const [slug, setSlug] = React.useState(service?.slug ?? "");
  const [slugTouched, setSlugTouched] = React.useState(Boolean(service));
  const [category, setCategory] = React.useState<EquipmentCategory>(
    service?.category ?? "NOTEBOOK"
  );
  const [shortDescription, setShortDescription] = React.useState(
    service?.shortDescription ?? ""
  );
  const [highlightsRaw, setHighlightsRaw] = React.useState(() =>
    service
      ? resolveServiceHighlights({
          slug: service.slug,
          shortDescription: service.shortDescription,
          highlights: service.highlights,
        }).join("\n")
      : ""
  );
  const [fullDescription, setFullDescription] = React.useState(
    service?.fullDescription ?? ""
  );
  const [referencePriceRaw, setReferencePriceRaw] = React.useState(
    service ? String(service.referencePriceClp) : "25000"
  );
  const [showPublicPrice, setShowPublicPrice] = React.useState(
    service?.showPublicPrice ?? false
  );
  const [displayOrderRaw, setDisplayOrderRaw] = React.useState(
    String(service?.displayOrder ?? nextOrder)
  );
  const [imageUrl, setImageUrl] = React.useState(service?.imageUrl ?? "");
  const [isActive, setIsActive] = React.useState(service?.isActive ?? true);
  const [isFeatured, setIsFeatured] = React.useState(
    service?.isFeatured ?? false
  );
  const [errors, setErrors] = React.useState<ServiceFormErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const previewHighlights = React.useMemo(
    () => parseServiceHighlightsInput(highlightsRaw),
    [highlightsRaw]
  );

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugifyServiceName(value));
    }
    setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validation = validateServiceForm({
      name,
      slug,
      shortDescription,
      referencePriceRaw,
      displayOrderRaw,
      imageUrl,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    const parsedPrice = parseSignedClpInput(referencePriceRaw) ?? 0;
    const parsedOrder = parseSignedClpInput(displayOrderRaw) ?? nextOrder;
    const finalSlug = slugifyServiceName(slug.trim() || name);
    const highlights = parseServiceHighlightsInput(highlightsRaw);

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: finalSlug,
        category,
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim() || null,
        highlights,
        referencePriceClp: parsedPrice,
        showPublicPrice,
        displayOrder: parsedOrder,
        imageUrl: imageUrl.trim() || null,
        isActive,
        isFeatured,
      };

      if (service) {
        await apiClient.admin.services.update(service.id, payload);
        toast.success(`Servicio "${name.trim()}" actualizado en el Sitio Público.`);
      } else {
        await apiClient.admin.services.create(payload);
        toast.success(`Servicio "${name.trim()}" creado correctamente.`);
      }
      await onSaved();
      onClose();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "No fue posible guardar el servicio."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Editar servicio público" : "Nuevo servicio del catálogo"}
        </DialogTitle>
        <DialogDescription>
          Los cambios se reflejan en vivo en la portada, /servicios y
          /servicios/[slug]. Por defecto la tarifa referencial es privada.
        </DialogDescription>
      </DialogHeader>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          <WarningCircleIcon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span className="break-anywhere">{serverError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="cms-srv-name" className="text-xs font-medium">
              Nombre del servicio <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-srv-name"
              value={name}
              maxLength={140}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder="Ej. Mantención Completa de Notebook"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "cms-srv-name-err" : undefined}
              disabled={saving}
              className="h-11 border-border-strong bg-card md:h-9 md:text-sm"
            />
            {errors.name ? (
              <p id="cms-srv-name-err" className="text-xs text-destructive">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-srv-slug" className="text-xs font-medium">
              Slug URL (/servicios/...)
            </Label>
            <Input
              id="cms-srv-slug"
              value={slug}
              maxLength={140}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value);
                setErrors((prev) => ({ ...prev, slug: undefined }));
              }}
              placeholder="mantencion-completa-notebook"
              aria-invalid={Boolean(errors.slug)}
              aria-describedby={errors.slug ? "cms-srv-slug-err" : undefined}
              disabled={saving}
              className="h-11 border-border-strong bg-card font-mono md:h-9 md:text-xs"
            />
            {errors.slug ? (
              <p id="cms-srv-slug-err" className="text-xs text-destructive">
                {errors.slug}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-srv-cat" className="text-xs font-medium">
              Categoría de equipo
            </Label>
            <select
              id="cms-srv-cat"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as EquipmentCategory)
              }
              disabled={saving}
              className="h-11 w-full rounded-md border border-border-strong bg-card px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 md:h-9 md:text-sm"
            >
              {EQUIPMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {EQUIPMENT_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="cms-srv-short" className="text-xs font-medium">
              Descripción corta <span className="text-destructive">*</span>
            </Label>
            <span className="font-mono text-[11px] text-muted-foreground tabular-clp">
              {shortDescription.length}/280
            </span>
          </div>
          <Textarea
            id="cms-srv-short"
            rows={2}
            maxLength={280}
            value={shortDescription}
            onChange={(event) => {
              setShortDescription(event.target.value);
              setErrors((prev) => ({ ...prev, shortDescription: undefined }));
            }}
            placeholder="Resumen breve visible en las tarjetas del catálogo."
            aria-invalid={Boolean(errors.shortDescription)}
            aria-describedby={
              errors.shortDescription ? "cms-srv-short-err" : undefined
            }
            disabled={saving}
            className="border-border-strong bg-card md:text-sm"
          />
          {errors.shortDescription ? (
            <p id="cms-srv-short-err" className="text-xs text-destructive">
              {errors.shortDescription}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="cms-srv-highlights" className="text-xs font-medium">
              Lista corta de puntos incluidos (1 punto por línea, máx. 6)
            </Label>
            <span className="font-mono text-[11px] text-muted-foreground tabular-clp">
              {previewHighlights.length}/6
            </span>
          </div>
          <Textarea
            id="cms-srv-highlights"
            rows={3}
            value={highlightsRaw}
            onChange={(event) => setHighlightsRaw(event.target.value)}
            placeholder={
              "Limpieza interna de ventiladores y disipadores\nCambio de pasta térmica de alto rendimiento\nVerificación de temperaturas bajo carga"
            }
            disabled={saving}
            className="border-border-strong bg-card md:text-sm"
          />
          {previewHighlights.length > 0 ? (
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                Vista previa en tarjeta de portada:
              </p>
              <ul className="space-y-1 text-xs text-foreground">
                {previewHighlights.map((point) => (
                  <li key={point} className="flex items-start gap-1.5">
                    <CheckIcon
                      size={13}
                      weight="bold"
                      className="mt-0.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-anywhere">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cms-srv-full" className="text-xs font-medium">
            Descripción técnica completa (detalle /servicios/[slug])
          </Label>
          <Textarea
            id="cms-srv-full"
            rows={3}
            value={fullDescription}
            onChange={(event) => setFullDescription(event.target.value)}
            placeholder="Detalle técnico del procedimiento, insumos utilizados y pruebas finales."
            disabled={saving}
            className="border-border-strong bg-card md:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="cms-srv-price" className="text-xs font-medium">
              Tarifa referencial (CLP) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-srv-price"
              type="text"
              inputMode="numeric"
              value={referencePriceRaw}
              onChange={(event) => {
                setReferencePriceRaw(event.target.value);
                setErrors((prev) => ({ ...prev, referencePriceRaw: undefined }));
              }}
              aria-invalid={Boolean(errors.referencePriceRaw)}
              aria-describedby={
                errors.referencePriceRaw ? "cms-srv-price-err" : undefined
              }
              disabled={saving}
              className="h-11 border-border-strong bg-card font-mono tabular-clp md:h-9 md:text-sm"
            />
            {errors.referencePriceRaw ? (
              <p id="cms-srv-price-err" className="text-xs text-destructive">
                {errors.referencePriceRaw}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-srv-order" className="text-xs font-medium">
              Orden en catálogo
            </Label>
            <Input
              id="cms-srv-order"
              type="text"
              inputMode="numeric"
              value={displayOrderRaw}
              onChange={(event) => {
                setDisplayOrderRaw(event.target.value);
                setErrors((prev) => ({ ...prev, displayOrderRaw: undefined }));
              }}
              aria-invalid={Boolean(errors.displayOrderRaw)}
              aria-describedby={
                errors.displayOrderRaw ? "cms-srv-order-err" : undefined
              }
              disabled={saving}
              className="h-11 border-border-strong bg-card font-mono tabular-clp md:h-9 md:text-sm"
            />
            {errors.displayOrderRaw ? (
              <p id="cms-srv-order-err" className="text-xs text-destructive">
                {errors.displayOrderRaw}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-srv-image" className="text-xs font-medium">
              URL imagen (opcional)
            </Label>
            <Input
              id="cms-srv-image"
              value={imageUrl}
              onChange={(event) => {
                setImageUrl(event.target.value);
                setErrors((prev) => ({ ...prev, imageUrl: undefined }));
              }}
              placeholder="/mock-media/after-notebook.svg"
              aria-invalid={Boolean(errors.imageUrl)}
              aria-describedby={errors.imageUrl ? "cms-srv-img-err" : undefined}
              disabled={saving}
              className="h-11 border-border-strong bg-card md:h-9 md:text-xs"
            />
            {errors.imageUrl ? (
              <p id="cms-srv-img-err" className="text-xs text-destructive">
                {errors.imageUrl}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-border bg-muted/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                Mostrar precio en Sitio Público (mostrarPrecioPublico)
              </p>
              <p className="text-[11px] text-muted-foreground">
                Desactivado por defecto para cotizar según diagnóstico real del
                equipo.
              </p>
            </div>
            <Switch
              checked={showPublicPrice}
              onCheckedChange={setShowPublicPrice}
              aria-label="Mostrar precio referencial en el Sitio Público"
              disabled={saving}
            />
          </div>

          {showPublicPrice ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <WarningCircleIcon
                size={15}
                weight="fill"
                className="mt-0.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>
                Al guardar, la tarifa referencial (
                <ClpAmount
                  amount={parseSignedClpInput(referencePriceRaw) ?? 0}
                  withCurrency
                  className="font-semibold"
                />
                ) será visible en el Sitio Público para este servicio.
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 border-t border-border pt-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Servicio activo en catálogo público
              </span>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                aria-label="Servicio activo"
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Destacado en portada (/)
              </span>
              <Switch
                checked={isFeatured}
                onCheckedChange={setIsFeatured}
                aria-label="Destacado en portada"
                disabled={saving}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="pt-1">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 md:min-h-9"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 min-w-[148px] md:min-h-9"
            disabled={saving}
          >
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Crear servicio"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function CmsServicesTab({ services, onRefresh }: CmsServicesTabProps) {
  const [query, setQuery] = React.useState("");
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingService, setEditingService] =
    React.useState<AdminServiceDto | null>(null);
  const [deletingService, setDeletingService] =
    React.useState<AdminServiceDto | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const sortedServices = React.useMemo(
    () => [...services].sort((a, b) => a.displayOrder - b.displayOrder),
    [services]
  );

  const filteredServices = React.useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return sortedServices;
    return sortedServices.filter((s) =>
      normalizeSearchText(
        `${s.name} ${s.slug} ${EQUIPMENT_CATEGORY_LABELS[s.category]} ${s.shortDescription}`
      ).includes(q)
    );
  }, [sortedServices, query]);

  const activeCount = React.useMemo(
    () => services.filter((s) => s.isActive).length,
    [services]
  );
  const nextOrder = React.useMemo(
    () =>
      services.reduce((max, s) => Math.max(max, s.displayOrder), 0) + 1,
    [services]
  );

  const handleQuickToggle = async (
    service: AdminServiceDto,
    field: "isActive" | "isFeatured" | "showPublicPrice",
    nextValue: boolean
  ) => {
    setBusyId(service.id);
    try {
      await apiClient.admin.services.update(service.id, { [field]: nextValue });
      await onRefresh();
      if (field === "showPublicPrice") {
        toast.success(
          nextValue
            ? `Tarifa referencial visible públicamente para "${service.name}".`
            : `Precio oculto en el Sitio Público para "${service.name}".`
        );
      } else if (field === "isActive") {
        toast.success(
          nextValue
            ? `"${service.name}" activado en el catálogo público.`
            : `"${service.name}" desactivado del catálogo público.`
        );
      } else {
        toast.success(
          nextValue
            ? `"${service.name}" destacado en portada.`
            : `"${service.name}" quitado de destacados.`
        );
      }
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible actualizar el servicio."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReorder = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedServices.length) return;

    const current = sortedServices[index];
    const sibling = sortedServices[targetIndex];
    setBusyId(current.id);
    try {
      const currentOrder = current.displayOrder;
      const siblingOrder =
        sibling.displayOrder === currentOrder
          ? direction === "up"
            ? Math.max(0, currentOrder - 1)
            : currentOrder + 1
          : sibling.displayOrder;

      await Promise.all([
        apiClient.admin.services.update(current.id, {
          displayOrder: siblingOrder,
        }),
        apiClient.admin.services.update(sibling.id, {
          displayOrder: currentOrder,
        }),
      ]);
      await onRefresh();
      toast.success("Orden del catálogo actualizado.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible reordenar los servicios."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingService) return;
    setBusyId(deletingService.id);
    try {
      await apiClient.admin.services.remove(deletingService.id);
      toast.success(`Servicio "${deletingService.name}" eliminado.`);
      setDeletingService(null);
      await onRefresh();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible eliminar el servicio."
      );
    } finally {
      setBusyId(null);
    }
  };

  const canReorder = query.trim().length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <MagnifyingGlassIcon
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar servicio por nombre, categoría o slug..."
            aria-label="Buscar servicios en el CMS"
            className="h-11 border-border-strong bg-background pl-8 md:h-9 md:text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
          <p className="font-mono text-xs text-muted-foreground tabular-clp">
            {formatCountEs(activeCount, "activo", "activos")} ·{" "}
            {formatCountEs(services.length, "servicio", "servicios")}
          </p>
          <Button
            type="button"
            variant="default"
            className="min-h-11 shrink-0 md:min-h-9"
            onClick={() => {
              setEditingService(null);
              setEditorOpen(true);
            }}
          >
            <PlusIcon size={15} weight="bold" aria-hidden="true" />
            Nuevo Servicio
          </Button>
        </div>
      </div>

      {filteredServices.length === 0 ? (
        <EmptyState
          icon={<WrenchIcon size={22} aria-hidden="true" />}
          title={
            services.length === 0
              ? "Aún no hay servicios en el catálogo"
              : "Sin resultados para tu búsqueda"
          }
          description={
            services.length === 0
              ? "Crea el primer servicio público con sus puntos incluidos y tarifa referencial privada."
              : "Prueba con otro término o limpia el filtro de búsqueda."
          }
          action={
            services.length === 0 ? (
              <Button
                type="button"
                variant="default"
                className="min-h-11 md:min-h-9"
                onClick={() => {
                  setEditingService(null);
                  setEditorOpen(true);
                }}
              >
                <PlusIcon size={15} weight="bold" aria-hidden="true" />
                Crear primer servicio
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 md:min-h-9"
                onClick={() => setQuery("")}
              >
                Limpiar búsqueda
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Tabla Desktop (>= 768px) */}
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    <th className="w-20 px-3 py-2.5">Orden</th>
                    <th className="px-3 py-2.5">Servicio y puntos incluidos</th>
                    <th className="w-32 px-3 py-2.5 text-right">
                      Tarifa ref. (priv.)
                    </th>
                    <th className="w-28 px-3 py-2.5 text-center">
                      Precio púb.
                    </th>
                    <th className="w-24 px-3 py-2.5 text-center">Destacado</th>
                    <th className="w-24 px-3 py-2.5 text-center">Activo</th>
                    <th className="w-28 px-3 py-2.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredServices.map((service, index) => {
                    const points = resolveServiceHighlights(service);
                    const isBusy = busyId === service.id;
                    return (
                      <tr
                        key={service.id}
                        className={cn(
                          "transition-colors hover:bg-muted/40",
                          !service.isActive && "bg-muted/20 opacity-80"
                        )}
                      >
                        <td className="px-3 py-2.5 align-top">
                          <div className="flex items-center gap-1">
                            <span className="w-6 font-mono text-xs font-semibold text-muted-foreground tabular-clp">
                              #{service.displayOrder}
                            </span>
                            {canReorder ? (
                              <div className="flex flex-col gap-0.5">
                                <button
                                  type="button"
                                  disabled={index === 0 || isBusy}
                                  onClick={() => void handleReorder(index, "up")}
                                  aria-label={`Subir orden de ${service.name}`}
                                  className="inline-flex size-5 items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground disabled:opacity-35"
                                >
                                  <ArrowUpIcon size={11} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    index === filteredServices.length - 1 ||
                                    isBusy
                                  }
                                  onClick={() =>
                                    void handleReorder(index, "down")
                                  }
                                  aria-label={`Bajar orden de ${service.name}`}
                                  className="inline-flex size-5 items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground disabled:opacity-35"
                                >
                                  <ArrowDownIcon size={11} aria-hidden="true" />
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </td>

                        <td className="max-w-md px-3 py-2.5 align-top">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <EquipmentCategoryIcon
                                category={service.category}
                                className="size-4 shrink-0 text-primary"
                              />
                              <span className="font-semibold text-foreground break-anywhere">
                                {service.name}
                              </span>
                            </div>
                            <p className="font-mono text-[11px] text-muted-foreground break-anywhere">
                              /servicios/{service.slug} ·{" "}
                              {EQUIPMENT_CATEGORY_LABELS[service.category]}
                            </p>
                            <p className="line-clamp-2 text-xs text-muted-foreground break-anywhere">
                              {service.shortDescription}
                            </p>
                            {points.length > 0 ? (
                              <p className="text-[11px] text-primary/90">
                                {formatCountEs(
                                  points.length,
                                  "punto incluido",
                                  "puntos incluidos"
                                )}
                              </p>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-right align-top font-mono text-xs font-semibold text-foreground">
                          <ClpAmount amount={service.referencePriceClp} />
                        </td>

                        <td className="px-3 py-2.5 text-center align-top">
                          <div className="inline-flex flex-col items-center gap-1">
                            <Switch
                              size="sm"
                              checked={service.showPublicPrice}
                              disabled={isBusy}
                              onCheckedChange={(checked) =>
                                void handleQuickToggle(
                                  service,
                                  "showPublicPrice",
                                  checked
                                )
                              }
                              aria-label={`Mostrar precio público de ${service.name}`}
                            />
                            <span
                              className={cn(
                                "inline-flex items-center gap-0.5 text-[10px] font-medium whitespace-nowrap",
                                service.showPublicPrice
                                  ? "text-amber-700"
                                  : "text-muted-foreground"
                              )}
                            >
                              {service.showPublicPrice ? (
                                <>
                                  <EyeIcon size={11} aria-hidden="true" />
                                  Visible
                                </>
                              ) : (
                                <>
                                  <EyeSlashIcon size={11} aria-hidden="true" />
                                  Oculto
                                </>
                              )}
                            </span>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-center align-top">
                          <Switch
                            size="sm"
                            checked={service.isFeatured}
                            disabled={isBusy}
                            onCheckedChange={(checked) =>
                              void handleQuickToggle(
                                service,
                                "isFeatured",
                                checked
                              )
                            }
                            aria-label={`Destacar ${service.name} en portada`}
                          />
                        </td>

                        <td className="px-3 py-2.5 text-center align-top">
                          <Switch
                            size="sm"
                            checked={service.isActive}
                            disabled={isBusy}
                            onCheckedChange={(checked) =>
                              void handleQuickToggle(service, "isActive", checked)
                            }
                            aria-label={`Activar o desactivar ${service.name}`}
                          />
                        </td>

                        <td className="px-3 py-2.5 text-right align-top">
                          <div className="inline-flex items-center justify-end gap-1">
                            {service.isActive ? (
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="size-8"
                                nativeButton={false}
                                render={
                                  <Link
                                    href={`/servicios/${service.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Ver ${service.name} en Sitio Público`}
                                  />
                                }
                              >
                                <ArrowSquareOutIcon
                                  size={15}
                                  aria-hidden="true"
                                />
                              </Button>
                            ) : null}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="size-8"
                              disabled={isBusy}
                              aria-label={`Editar ${service.name}`}
                              onClick={() => {
                                setEditingService(service);
                                setEditorOpen(true);
                              }}
                            >
                              <PencilSimpleIcon size={15} aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              disabled={isBusy}
                              aria-label={`Eliminar ${service.name}`}
                              onClick={() => setDeletingService(service)}
                            >
                              <TrashIcon size={15} aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjetas Móvil (< 768px) */}
          <div className="space-y-3 md:hidden">
            {filteredServices.map((service, index) => {
              const isBusy = busyId === service.id;
              return (
                <article
                  key={service.id}
                  className={cn(
                    "space-y-3 rounded-xl border border-border bg-card p-4",
                    !service.isActive && "opacity-80"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-muted-foreground tabular-clp">
                          #{service.displayOrder}
                        </span>
                        <EquipmentCategoryIcon
                          category={service.category}
                          className="size-4 shrink-0 text-primary"
                        />
                        <span className="truncate text-xs text-muted-foreground">
                          {EQUIPMENT_CATEGORY_LABELS[service.category]}
                        </span>
                      </div>
                      <h3 className="font-heading text-sm font-semibold text-foreground break-anywhere">
                        {service.name}
                      </h3>
                      <p className="font-mono text-[11px] text-muted-foreground break-anywhere">
                        /servicios/{service.slug}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[10px] text-muted-foreground">
                        Tarifa ref.
                      </p>
                      <ClpAmount
                        amount={service.referencePriceClp}
                        className="text-sm font-semibold text-foreground"
                      />
                    </div>
                  </div>

                  <p className="line-clamp-2 text-xs text-muted-foreground break-anywhere">
                    {service.shortDescription}
                  </p>

                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-2.5 text-[11px]">
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="font-medium text-muted-foreground">
                        Activo
                      </span>
                      <Switch
                        size="sm"
                        checked={service.isActive}
                        disabled={isBusy}
                        onCheckedChange={(checked) =>
                          void handleQuickToggle(service, "isActive", checked)
                        }
                        aria-label={`Activar ${service.name}`}
                      />
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="inline-flex items-center gap-0.5 font-medium text-muted-foreground">
                        <StarIcon size={11} aria-hidden="true" />
                        Portada
                      </span>
                      <Switch
                        size="sm"
                        checked={service.isFeatured}
                        disabled={isBusy}
                        onCheckedChange={(checked) =>
                          void handleQuickToggle(service, "isFeatured", checked)
                        }
                        aria-label={`Destacar ${service.name}`}
                      />
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="font-medium text-muted-foreground">
                        Precio púb.
                      </span>
                      <Switch
                        size="sm"
                        checked={service.showPublicPrice}
                        disabled={isBusy}
                        onCheckedChange={(checked) =>
                          void handleQuickToggle(
                            service,
                            "showPublicPrice",
                            checked
                          )
                        }
                        aria-label={`Precio público ${service.name}`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {canReorder ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-11"
                          disabled={index === 0 || isBusy}
                          aria-label={`Subir orden de ${service.name}`}
                          onClick={() => void handleReorder(index, "up")}
                        >
                          <ArrowUpIcon size={16} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-11"
                          disabled={
                            index === filteredServices.length - 1 || isBusy
                          }
                          aria-label={`Bajar orden de ${service.name}`}
                          onClick={() => void handleReorder(index, "down")}
                        >
                          <ArrowDownIcon size={16} aria-hidden="true" />
                        </Button>
                      </div>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingService(service);
                          setEditorOpen(true);
                        }}
                      >
                        <PencilSimpleIcon size={15} aria-hidden="true" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-11 border-destructive/30 text-destructive hover:bg-destructive/10"
                        disabled={isBusy}
                        aria-label={`Eliminar ${service.name}`}
                        onClick={() => setDeletingService(service)}
                      >
                        <TrashIcon size={16} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <ServiceEditorDialog
        open={editorOpen}
        service={editingService}
        nextOrder={nextOrder}
        onOpenChange={setEditorOpen}
        onSaved={onRefresh}
      />

      <AlertDialog
        open={Boolean(deletingService)}
        onOpenChange={(open) => {
          if (!open) setDeletingService(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar servicio del catálogo?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará{" "}
              <strong className="text-foreground">
                {deletingService?.name}
              </strong>{" "}
              del catálogo público. Las Órdenes de Servicio históricas conservan
              su propio snapshot y no se verán afectadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 md:min-h-9">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11 md:min-h-9"
              onClick={() => void handleConfirmDelete()}
            >
              Eliminar servicio
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
