"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  CameraIcon,
  ClipboardTextIcon,
  GlobeIcon,
  LockSimpleIcon,
  PencilSimpleIcon,
  ShieldCheckIcon,
  StarIcon,
  TrashIcon,
  WarningCircleIcon,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BeforeAfterSlider } from "@/components/public/before-after-slider";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { GalleryStatusBadge } from "@/components/shared/status-badge";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type AdminGalleryCaseDto,
  type EquipmentCategory,
  type GalleryStatus,
  type OrderPhoto,
} from "@/lib/api/types";
import { parseSignedClpInput } from "@/lib/admin/hito4a-helpers";
import {
  formatCountEs,
  slugifyServiceName,
  validateGalleryCmsEdit,
  type GalleryCmsEditErrors,
} from "@/lib/admin/hito5-cms-helpers";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
} from "@/lib/domain/labels";
import { cn } from "@/lib/utils";

interface CmsGalleryTabProps {
  cases: AdminGalleryCaseDto[];
  onRefresh: () => Promise<void>;
}

function GalleryEditorDialog({
  open,
  galleryCase,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  galleryCase: AdminGalleryCaseDto | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && galleryCase ? (
        <GalleryEditorInner
          key={`${galleryCase.id}-${galleryCase.updatedAt}`}
          galleryCase={galleryCase}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function GalleryEditorInner({
  galleryCase,
  onClose,
  onSaved,
}: {
  galleryCase: AdminGalleryCaseDto;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [publicTitle, setPublicTitle] = React.useState(galleryCase.publicTitle);
  const [slug, setSlug] = React.useState(galleryCase.slug);
  const [equipmentCategory, setEquipmentCategory] =
    React.useState<EquipmentCategory>(galleryCase.equipmentCategory);
  const [technicalSummary, setTechnicalSummary] = React.useState(
    galleryCase.technicalSummary
  );
  const [coverBeforePhotoId, setCoverBeforePhotoId] = React.useState(
    galleryCase.coverBeforePhotoId
  );
  const [coverAfterPhotoId, setCoverAfterPhotoId] = React.useState(
    galleryCase.coverAfterPhotoId
  );
  const [displayOrderRaw, setDisplayOrderRaw] = React.useState(
    String(galleryCase.displayOrder)
  );
  const [isFeatured, setIsFeatured] = React.useState(galleryCase.isFeatured);
  const [status, setStatus] = React.useState<GalleryStatus>(galleryCase.status);

  const [orderPhotos, setOrderPhotos] = React.useState<OrderPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = React.useState(true);
  const [errors, setErrors] = React.useState<GalleryCmsEditErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    void apiClient.admin.orders
      .getById(galleryCase.serviceOrderId)
      .then((order) => {
        if (!active) return;
        setOrderPhotos(order.photos);
      })
      .catch(() => {
        if (!active) return;
        const fallback: OrderPhoto[] = [];
        if (galleryCase.coverBeforePhoto) {
          fallback.push(galleryCase.coverBeforePhoto);
        }
        if (galleryCase.coverAfterPhoto) {
          fallback.push(galleryCase.coverAfterPhoto);
        }
        setOrderPhotos(fallback);
      })
      .finally(() => {
        if (active) setLoadingPhotos(false);
      });
    return () => {
      active = false;
    };
  }, [
    galleryCase.serviceOrderId,
    galleryCase.coverBeforePhoto,
    galleryCase.coverAfterPhoto,
  ]);

  const beforePhotos = React.useMemo(
    () => orderPhotos.filter((p) => p.stage === "BEFORE"),
    [orderPhotos]
  );
  const afterPhotos = React.useMemo(
    () => orderPhotos.filter((p) => p.stage === "AFTER"),
    [orderPhotos]
  );

  const selectedBefore =
    beforePhotos.find((p) => p.id === coverBeforePhotoId) ??
    galleryCase.coverBeforePhoto;
  const selectedAfter =
    afterPhotos.find((p) => p.id === coverAfterPhotoId) ??
    galleryCase.coverAfterPhoto;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validation = validateGalleryCmsEdit({
      publicTitle,
      slug,
      technicalSummary,
      displayOrderRaw,
      coverBeforePhotoId,
      coverAfterPhotoId,
      status,
      beforePhotoIsPublic: Boolean(selectedBefore?.isPublic),
      afterPhotoIsPublic: Boolean(selectedAfter?.isPublic),
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      await apiClient.admin.gallery.update(galleryCase.id, {
        publicTitle: publicTitle.trim(),
        slug: slugifyServiceName(slug.trim() || publicTitle),
        equipmentCategory,
        technicalSummary: technicalSummary.trim(),
        coverBeforePhotoId,
        coverAfterPhotoId,
        displayOrder: parseSignedClpInput(displayOrderRaw) ?? galleryCase.displayOrder,
        isFeatured,
        status,
      });
      toast.success("Caso de Galería actualizado y sincronizado con el Sitio Público.");
      await onSaved();
      onClose();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "No fue posible guardar el Caso de Galería."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Editar Caso de Galería ({galleryCase.orderCode})</DialogTitle>
        <DialogDescription>
          Usa únicamente textos técnicos anonimizados (sin nombre de cliente,
          dirección ni número de serie). Para estado Publicado ambas portadas
          deben estar marcadas como Aptas para público.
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
            <Label htmlFor="cms-gal-title" className="text-xs font-medium">
              Título público anonimizado <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-gal-title"
              value={publicTitle}
              maxLength={160}
              onChange={(event) => {
                setPublicTitle(event.target.value);
                setErrors((prev) => ({ ...prev, publicTitle: undefined }));
              }}
              aria-invalid={Boolean(errors.publicTitle)}
              disabled={saving}
              className="h-11 border-border-strong bg-card md:h-9 md:text-sm"
            />
            {errors.publicTitle ? (
              <p className="text-xs text-destructive">{errors.publicTitle}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-gal-slug" className="text-xs font-medium">
              Slug (/galeria/...)
            </Label>
            <Input
              id="cms-gal-slug"
              value={slug}
              maxLength={160}
              onChange={(event) => {
                setSlug(event.target.value);
                setErrors((prev) => ({ ...prev, slug: undefined }));
              }}
              aria-invalid={Boolean(errors.slug)}
              disabled={saving}
              className="h-11 border-border-strong bg-card font-mono md:h-9 md:text-xs"
            />
            {errors.slug ? (
              <p className="text-xs text-destructive">{errors.slug}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Label htmlFor="cms-gal-cat" className="text-xs font-medium">
                Categoría
              </Label>
              <select
                id="cms-gal-cat"
                value={equipmentCategory}
                onChange={(event) =>
                  setEquipmentCategory(event.target.value as EquipmentCategory)
                }
                disabled={saving}
                className="h-11 w-full rounded-md border border-border-strong bg-card px-2.5 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 md:h-9 md:text-xs"
              >
                {EQUIPMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {EQUIPMENT_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cms-gal-order" className="text-xs font-medium">
                Orden
              </Label>
              <Input
                id="cms-gal-order"
                type="text"
                inputMode="numeric"
                value={displayOrderRaw}
                onChange={(event) => {
                  setDisplayOrderRaw(event.target.value);
                  setErrors((prev) => ({ ...prev, displayOrderRaw: undefined }));
                }}
                disabled={saving}
                className="h-11 border-border-strong bg-card font-mono tabular-clp md:h-9 md:text-sm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cms-gal-summary" className="text-xs font-medium">
            Resumen técnico público <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="cms-gal-summary"
            rows={3}
            value={technicalSummary}
            onChange={(event) => {
              setTechnicalSummary(event.target.value);
              setErrors((prev) => ({ ...prev, technicalSummary: undefined }));
            }}
            aria-invalid={Boolean(errors.technicalSummary)}
            disabled={saving}
            className="border-border-strong bg-card md:text-sm"
          />
          {errors.technicalSummary ? (
            <p className="text-xs text-destructive">{errors.technicalSummary}</p>
          ) : null}
        </div>

        {/* Selector de par principal Antes / Después */}
        <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">
              Par principal de portada (Antes / Después)
            </p>
            <Link
              href={`/admin/ordenes/${galleryCase.serviceOrderId}?tab=fotos`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Administrar fotos en orden {galleryCase.orderCode}
              <ArrowSquareOutIcon size={13} aria-hidden="true" />
            </Link>
          </div>

          {loadingPhotos ? (
            <Skeleton className="h-44 w-full rounded-lg" />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cms-gal-before" className="text-xs font-medium">
                  Foto portada ANTES
                </Label>
                <select
                  id="cms-gal-before"
                  value={coverBeforePhotoId}
                  onChange={(event) => {
                    setCoverBeforePhotoId(event.target.value);
                    setErrors((prev) => ({ ...prev, status: undefined }));
                  }}
                  disabled={saving}
                  className="h-11 w-full rounded-md border border-border-strong bg-card px-2.5 text-base text-foreground outline-none md:h-9 md:text-xs"
                >
                  {beforePhotos.map((photo, idx) => (
                    <option key={photo.id} value={photo.id}>
                      Antes #{idx + 1} ({photo.isPublic ? "Apta público" : "Privada"})
                      {photo.caption ? ` — ${photo.caption.slice(0, 32)}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-gal-after" className="text-xs font-medium">
                  Foto portada DESPUÉS
                </Label>
                <select
                  id="cms-gal-after"
                  value={coverAfterPhotoId}
                  onChange={(event) => {
                    setCoverAfterPhotoId(event.target.value);
                    setErrors((prev) => ({ ...prev, status: undefined }));
                  }}
                  disabled={saving}
                  className="h-11 w-full rounded-md border border-border-strong bg-card px-2.5 text-base text-foreground outline-none md:h-9 md:text-xs"
                >
                  {afterPhotos.map((photo, idx) => (
                    <option key={photo.id} value={photo.id}>
                      Después #{idx + 1} ({photo.isPublic ? "Apta público" : "Privada"})
                      {photo.caption ? ` — ${photo.caption.slice(0, 32)}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {selectedBefore && selectedAfter ? (
            <div className="mx-auto max-w-md pt-1">
              <BeforeAfterSlider
                beforeUrl={selectedBefore.secureUrl}
                afterUrl={selectedAfter.secureUrl}
                beforeAlt={`Vista previa Antes: ${publicTitle}`}
                afterAlt={`Vista previa Después: ${publicTitle}`}
                aspect="4/3"
              />
            </div>
          ) : null}
        </div>

        {/* Estado y Destacado */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cms-gal-status" className="text-xs font-medium">
              Estado de publicación
            </Label>
            <select
              id="cms-gal-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as GalleryStatus);
                setErrors((prev) => ({ ...prev, status: undefined }));
              }}
              disabled={saving}
              className="h-11 w-full rounded-md border border-border-strong bg-card px-2.5 text-base text-foreground outline-none md:h-9 md:text-xs"
            >
              <option value="DRAFT">Borrador (oculto al público)</option>
              <option value="PUBLISHED">Publicado (visible en /galeria)</option>
            </select>
            {errors.status ? (
              <p className="text-xs text-destructive">{errors.status}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                Destacado en portada (/)
              </p>
              <p className="text-[11px] text-muted-foreground">
                Prioriza este caso en el Hero y la vitrina inicial.
              </p>
            </div>
            <Switch
              checked={isFeatured}
              onCheckedChange={setIsFeatured}
              aria-label="Destacar caso en portada"
              disabled={saving}
            />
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
            {saving ? "Guardando..." : "Guardar caso"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function CmsGalleryTab({ cases, onRefresh }: CmsGalleryTabProps) {
  const [editingCase, setEditingCase] =
    React.useState<AdminGalleryCaseDto | null>(null);
  const [deletingCase, setDeletingCase] =
    React.useState<AdminGalleryCaseDto | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const sortedCases = React.useMemo(
    () => [...cases].sort((a, b) => a.displayOrder - b.displayOrder),
    [cases]
  );

  const publishedCount = React.useMemo(
    () => cases.filter((c) => c.status === "PUBLISHED").length,
    [cases]
  );

  const handleToggleStatus = async (item: AdminGalleryCaseDto) => {
    const nextStatus: GalleryStatus =
      item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setBusyId(item.id);
    try {
      await apiClient.admin.gallery.update(item.id, { status: nextStatus });
      await onRefresh();
      toast.success(
        nextStatus === "PUBLISHED"
          ? `Caso "${item.publicTitle}" publicado en /galeria.`
          : `Caso "${item.publicTitle}" pasado a Borrador.`
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible cambiar el estado del caso."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (
    item: AdminGalleryCaseDto,
    nextFeatured: boolean
  ) => {
    setBusyId(item.id);
    try {
      await apiClient.admin.gallery.update(item.id, {
        isFeatured: nextFeatured,
      });
      await onRefresh();
      toast.success(
        nextFeatured
          ? `"${item.publicTitle}" destacado en portada.`
          : `"${item.publicTitle}" quitado de destacados.`
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible actualizar el destacado."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReorder = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedCases.length) return;
    const current = sortedCases[index];
    const sibling = sortedCases[targetIndex];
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
        apiClient.admin.gallery.update(current.id, {
          displayOrder: siblingOrder,
        }),
        apiClient.admin.gallery.update(sibling.id, {
          displayOrder: currentOrder,
        }),
      ]);
      await onRefresh();
      toast.success("Orden de la galería actualizado.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible reordenar los casos."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCase) return;
    setBusyId(deletingCase.id);
    try {
      await apiClient.admin.gallery.remove(deletingCase.id);
      toast.success(`Caso "${deletingCase.publicTitle}" eliminado de la galería.`);
      setDeletingCase(null);
      await onRefresh();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible eliminar el Caso de Galería."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <ShieldCheckIcon
            size={18}
            weight="fill"
            className="mt-0.5 shrink-0 text-success"
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              Curación anonimizada y protección de portada activa
            </p>
            <p className="text-xs text-muted-foreground">
              Los nuevos casos se crean desde la pestaña{" "}
              <strong className="text-foreground">Redes y Galería</strong> de
              cada Orden de Servicio. Aquí puedes editar, reordenar, destacar o
              publicar/despublicar.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground tabular-clp">
            {formatCountEs(publishedCount, "publicado", "publicados")} ·{" "}
            {formatCountEs(cases.length, "caso", "casos")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 md:min-h-8"
            nativeButton={false}
            render={<Link href="/admin/ordenes" />}
          >
            <ClipboardTextIcon size={15} aria-hidden="true" />
            Ir a Órdenes
          </Button>
        </div>
      </div>

      {sortedCases.length === 0 ? (
        <EmptyState
          icon={<CameraIcon size={22} aria-hidden="true" />}
          title="Aún no hay Casos de Galería"
          description="Abre una Orden de Servicio con fotos Antes/Después marcadas como Aptas para público y crea el caso desde la pestaña Redes y Galería."
          action={
            <Button
              variant="default"
              className="min-h-11 md:min-h-9"
              nativeButton={false}
              render={<Link href="/admin/ordenes" />}
            >
              Ver Órdenes de Servicio
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sortedCases.map((item, index) => {
            const isBusy = busyId === item.id;
            const coversArePublic = Boolean(
              item.coverBeforePhoto?.isPublic && item.coverAfterPhoto?.isPublic
            );
            return (
              <article
                key={item.id}
                className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-muted-foreground tabular-clp">
                      #{item.displayOrder}
                    </span>
                    <GalleryStatusBadge status={item.status} />
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground whitespace-nowrap">
                      <EquipmentCategoryIcon
                        category={item.equipmentCategory}
                        className="size-3.5 text-primary"
                      />
                      {EQUIPMENT_CATEGORY_LABELS[item.equipmentCategory]}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 md:size-8"
                      disabled={index === 0 || isBusy}
                      aria-label={`Subir orden de ${item.publicTitle}`}
                      onClick={() => void handleReorder(index, "up")}
                    >
                      <ArrowUpIcon size={14} aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 md:size-8"
                      disabled={index === sortedCases.length - 1 || isBusy}
                      aria-label={`Bajar orden de ${item.publicTitle}`}
                      onClick={() => void handleReorder(index, "down")}
                    >
                      <ArrowDownIcon size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {/* Miniaturas par principal Antes / Después */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted">
                    {item.coverBeforePhoto ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.coverBeforePhoto.secureUrl}
                          alt={`Antes: ${item.publicTitle}`}
                          width={600}
                          height={450}
                          className="size-full object-cover"
                        />
                      </>
                    ) : null}
                    <span className="absolute top-2 left-2 rounded bg-[#0F172A]/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      ANTES
                    </span>
                    <span
                      className={cn(
                        "absolute right-2 bottom-2 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium",
                        item.coverBeforePhoto?.isPublic
                          ? "bg-emerald-950/85 text-emerald-100"
                          : "bg-slate-900/85 text-slate-200"
                      )}
                    >
                      {item.coverBeforePhoto?.isPublic ? (
                        <GlobeIcon size={11} aria-hidden="true" />
                      ) : (
                        <LockSimpleIcon size={11} aria-hidden="true" />
                      )}
                      {item.coverBeforePhoto?.isPublic ? "Pública" : "Privada"}
                    </span>
                  </div>

                  <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted">
                    {item.coverAfterPhoto ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.coverAfterPhoto.secureUrl}
                          alt={`Después: ${item.publicTitle}`}
                          width={600}
                          height={450}
                          className="size-full object-cover"
                        />
                      </>
                    ) : null}
                    <span className="absolute top-2 left-2 rounded bg-[#065F46]/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      DESPUÉS
                    </span>
                    <span
                      className={cn(
                        "absolute right-2 bottom-2 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium",
                        item.coverAfterPhoto?.isPublic
                          ? "bg-emerald-950/85 text-emerald-100"
                          : "bg-slate-900/85 text-slate-200"
                      )}
                    >
                      {item.coverAfterPhoto?.isPublic ? (
                        <GlobeIcon size={11} aria-hidden="true" />
                      ) : (
                        <LockSimpleIcon size={11} aria-hidden="true" />
                      )}
                      {item.coverAfterPhoto?.isPublic ? "Pública" : "Privada"}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-heading text-sm font-semibold text-foreground break-anywhere">
                    {item.publicTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted-foreground">
                    <span className="break-anywhere">/galeria/{item.slug}</span>
                    <span>·</span>
                    <Link
                      href={`/admin/ordenes/${item.serviceOrderId}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      Orden {item.orderCode}
                    </Link>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground break-anywhere">
                    {item.technicalSummary}
                  </p>
                </div>

                {!coversArePublic && item.status === "DRAFT" ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                    Para publicar este caso, marca ambas fotos de portada como{" "}
                    <strong>Apta para público</strong> en la orden{" "}
                    {item.orderCode}.
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-1.5">
                      <Switch
                        size="sm"
                        checked={item.isFeatured}
                        disabled={isBusy}
                        onCheckedChange={(checked) =>
                          void handleToggleFeatured(item, checked)
                        }
                        aria-label={`Destacar ${item.publicTitle} en portada`}
                      />
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <StarIcon size={13} aria-hidden="true" />
                        Destacado
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant={
                        item.status === "PUBLISHED" ? "outline" : "default"
                      }
                      size="sm"
                      className="min-h-11 md:min-h-8"
                      disabled={isBusy}
                      onClick={() => void handleToggleStatus(item)}
                    >
                      {item.status === "PUBLISHED"
                        ? "Pasar a Borrador"
                        : "Publicar"}
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.status === "PUBLISHED" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 md:size-8"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/galeria/${item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Ver ${item.publicTitle} en Galería Pública`}
                          />
                        }
                      >
                        <ArrowSquareOutIcon size={15} aria-hidden="true" />
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 md:min-h-8"
                      disabled={isBusy}
                      onClick={() => setEditingCase(item)}
                    >
                      <PencilSimpleIcon size={14} aria-hidden="true" />
                      Editar
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 border-destructive/30 text-destructive hover:bg-destructive/10 md:size-8"
                      disabled={isBusy}
                      aria-label={`Eliminar caso ${item.publicTitle}`}
                      onClick={() => setDeletingCase(item)}
                    >
                      <TrashIcon size={15} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <GalleryEditorDialog
        open={Boolean(editingCase)}
        galleryCase={editingCase}
        onOpenChange={(open) => {
          if (!open) setEditingCase(null);
        }}
        onSaved={onRefresh}
      />

      <AlertDialog
        open={Boolean(deletingCase)}
        onOpenChange={(open) => {
          if (!open) setDeletingCase(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar Caso de Galería?</AlertDialogTitle>
            <AlertDialogDescription>
              Se retirará{" "}
              <strong className="text-foreground">
                {deletingCase?.publicTitle}
              </strong>{" "}
              de la galería pública. Las fotografías originales permanecerán
              guardadas en la orden {deletingCase?.orderCode}.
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
              Eliminar caso
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
