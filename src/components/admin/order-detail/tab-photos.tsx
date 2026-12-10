"use client";

import * as React from "react";
import {
  CameraIcon,
  CheckSquareIcon,
  DownloadSimpleIcon,
  FileArchiveIcon,
  ImageIcon,
  MagnifyingGlassPlusIcon,
  ShieldWarningIcon,
  SparkleIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import {
  PhotoStageBadge,
  PhotoVisibilityBadge,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  MOCK_PHOTO_PRESETS,
  validatePhotoUploadFile,
  type MockPhotoPreset,
} from "@/lib/admin/hito4b-helpers";
import { API_MODE, apiClient } from "@/lib/api/client";
import {
  ApiError,
  type OrderPhoto,
  type PhotoStage,
  type ServiceOrderDetailDto,
} from "@/lib/api/types";
import { readBrowserImageFile } from "@/lib/media/social-canvas";
import { downloadOrderPhotos } from "@/lib/media/zip-export";
import { cn } from "@/lib/utils";

function createUniqueMockSuffix(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function PhotoCaptionLightbox({
  photo,
  orderCode,
  open,
  onOpenChange,
  onSaveCaption,
}: {
  photo: OrderPhoto | null;
  orderCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveCaption: (photoId: string, caption: string) => Promise<void>;
}) {
  return (
    <Dialog open={open && Boolean(photo)} onOpenChange={onOpenChange}>
      {open && photo ? (
        <PhotoCaptionLightboxInner
          key={photo.id}
          photo={photo}
          orderCode={orderCode}
          onOpenChange={onOpenChange}
          onSaveCaption={onSaveCaption}
        />
      ) : null}
    </Dialog>
  );
}

function PhotoCaptionLightboxInner({
  photo,
  orderCode,
  onOpenChange,
  onSaveCaption,
}: {
  photo: OrderPhoto;
  orderCode: string;
  onOpenChange: (open: boolean) => void;
  onSaveCaption: (photoId: string, caption: string) => Promise<void>;
}) {
  const [caption, setCaption] = React.useState(photo.caption ?? "");
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSaveCaption(photo.id, caption.trim());
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2">
          <PhotoStageBadge stage={photo.stage} />
          <PhotoVisibilityBadge isPublic={photo.isPublic} />
          <span className="font-mono text-xs text-muted-foreground">
            {orderCode} · {photo.width}×{photo.height}px
          </span>
        </DialogTitle>
        <DialogDescription>
          Vista ampliada de evidencia fotográfica. Puedes editar la nota técnica
          descriptiva sin exponer datos del cliente.
        </DialogDescription>
      </DialogHeader>

      <div className="overflow-hidden rounded-lg border border-border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.secureUrl}
          alt={photo.caption ?? `Evidencia ${photo.stage} de orden ${orderCode}`}
          className="max-h-[52dvh] w-full object-contain"
        />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="photo-caption-input" className="text-xs font-medium">
            Descripción / nota técnica (opcional)
          </Label>
          <Input
            id="photo-caption-input"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={240}
            placeholder="Ej. Disipador con pelusa bloqueando salida de aire"
            className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
            disabled={saving}
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-9"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cerrar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 sm:min-h-9"
            disabled={saving}
          >
            {saving ? "Guardando..." : "Guardar nota"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function TabPhotos({
  order,
  onOrderUpdated,
  onGoToSocialTab,
}: {
  order: ServiceOrderDetailDto;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
  onGoToSocialTab?: () => void;
}) {
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [uploadingStage, setUploadingStage] = React.useState<PhotoStage | null>(
    null
  );
  const [togglingPhotoId, setTogglingPhotoId] = React.useState<string | null>(
    null
  );
  const [downloadingKey, setDownloadingKey] = React.useState<string | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<OrderPhoto | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);
  const [conflictNotice, setConflictNotice] = React.useState<string | null>(
    null
  );
  const [cloudinaryNotice, setCloudinaryNotice] = React.useState<string | null>(
    null
  );
  const [lightboxPhoto, setLightboxPhoto] = React.useState<OrderPhoto | null>(
    null
  );
  const [dragOverStage, setDragOverStage] = React.useState<PhotoStage | null>(
    null
  );

  const beforeInputRef = React.useRef<HTMLInputElement | null>(null);
  const afterInputRef = React.useRef<HTMLInputElement | null>(null);

  const beforePhotos = React.useMemo(
    () => order.photos.filter((p) => p.stage === "BEFORE"),
    [order.photos]
  );
  const afterPhotos = React.useMemo(
    () => order.photos.filter((p) => p.stage === "AFTER"),
    [order.photos]
  );
  const publicCount = React.useMemo(
    () => order.photos.filter((p) => p.isPublic).length,
    [order.photos]
  );

  const publishedCoverIds = React.useMemo(() => {
    const ids = new Set<string>();
    if (order.galleryCase && order.galleryCase.status === "PUBLISHED") {
      ids.add(order.galleryCase.coverBeforePhotoId);
      ids.add(order.galleryCase.coverAfterPhotoId);
    }
    return ids;
  }, [order.galleryCase]);

  // Limpia IDs seleccionados que ya no existan tras recargas/borrados
  const activeSelectedPhotos = React.useMemo(
    () => order.photos.filter((p) => selectedIds.has(p.id)),
    [order.photos, selectedIds]
  );

  const refreshOrder = React.useCallback(async () => {
    const fresh = await apiClient.admin.orders.getById(order.id);
    onOrderUpdated(fresh);
  }, [order.id, onOrderUpdated]);

  const toggleSelection = (photoId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (activeSelectedPhotos.length === order.photos.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(order.photos.map((p) => p.id)));
    }
  };

  const handleUploadFiles = async (stage: PhotoStage, fileList: FileList | File[]) => {
    if (uploadingStage !== null) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const validFiles: File[] = [];
    for (const file of files) {
      const error = validatePhotoUploadFile(file);
      if (error) {
        toast.error(error);
      } else {
        validFiles.push(file);
      }
    }
    if (validFiles.length === 0) return;

    setUploadingStage(stage);
    setCloudinaryNotice(null);
    let uploadedCount = 0;

    try {
      const sign = await apiClient.admin.media.sign(order.id, stage);

      for (const file of validFiles) {
        if (API_MODE === "http") {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("api_key", sign.apiKey);
          formData.append("timestamp", String(sign.timestamp));
          formData.append("signature", sign.signature);
          formData.append("folder", sign.folder);

          const uploadRes = await fetch(
            `https://api.cloudinary.com/v1_1/${encodeURIComponent(sign.cloudName)}/image/upload`,
            { method: "POST", body: formData }
          );
          if (!uploadRes.ok) {
            let detail = "";
            try {
              const errBody = (await uploadRes.json()) as {
                error?: { message?: string };
              };
              if (errBody.error?.message) {
                detail = ` (${errBody.error.message})`;
              }
            } catch {
              // Ignorar respuesta no JSON de Cloudinary
            }
            throw new Error(
              `Error al subir "${file.name}" a Cloudinary${detail}.`
            );
          }
          const cld = (await uploadRes.json()) as {
            public_id: string;
            secure_url: string;
            width: number;
            height: number;
          };

          await apiClient.admin.orders.addPhoto(order.id, {
            stage,
            cloudinaryPublicId: cld.public_id,
            secureUrl: cld.secure_url,
            width: Math.max(1, Math.trunc(cld.width || 1200)),
            height: Math.max(1, Math.trunc(cld.height || 900)),
            caption: file.name.replace(/\.[^.]+$/, "").slice(0, 240) || null,
            isPublic: false,
          });
        } else {
          const { dataUrl, width, height } = await readBrowserImageFile(file);
          const uniqueSuffix = createUniqueMockSuffix();
          await apiClient.admin.orders.addPhoto(order.id, {
            stage,
            cloudinaryPublicId: `${sign.folder}/${stage.toLowerCase()}-${uniqueSuffix}`,
            secureUrl: dataUrl,
            width,
            height,
            caption: file.name.replace(/\.[^.]+$/, "").slice(0, 240) || null,
            isPublic: false,
          });
        }
        uploadedCount += 1;
      }

      await refreshOrder();
      toast.success(
        uploadedCount === 1
          ? `1 foto "${stage === "BEFORE" ? "Antes" : "Después"}" agregada como Privada.`
          : `${uploadedCount} fotos "${stage === "BEFORE" ? "Antes" : "Después"}" agregadas como Privadas.`
      );
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 503 || err.code === "CLOUDINARY_NOT_CONFIGURED")
      ) {
        const message =
          err.message ||
          "Cloudinary no está configurado en el backend. Agrega CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en supporttechnical-backend/.env para subir fotos reales.";
        setCloudinaryNotice(message);
        toast.error(message);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "No se pudieron subir las fotografías."
        );
      }
    } finally {
      setUploadingStage(null);
      if (beforeInputRef.current) beforeInputRef.current.value = "";
      if (afterInputRef.current) afterInputRef.current.value = "";
    }
  };

  const handleAddMockPreset = async (preset: MockPhotoPreset) => {
    setUploadingStage(preset.stage);
    try {
      const sign = await apiClient.admin.media.sign(order.id, preset.stage);
      const uniqueSuffix = createUniqueMockSuffix();
      await apiClient.admin.orders.addPhoto(order.id, {
        stage: preset.stage,
        cloudinaryPublicId: `${sign.folder}/${preset.id}-${uniqueSuffix}`,
        secureUrl: preset.url,
        width: 1200,
        height: 900,
        caption: preset.caption,
        isPublic: false,
      });
      await refreshOrder();
      toast.success(
        `Foto de muestra "${preset.stage === "BEFORE" ? "Antes" : "Después"}" agregada (Privada por defecto).`
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No se pudo agregar la foto de muestra."
      );
    } finally {
      setUploadingStage(null);
    }
  };

  const handleTogglePublic = async (photo: OrderPhoto, nextIsPublic: boolean) => {
    setTogglingPhotoId(photo.id);
    try {
      await apiClient.admin.orders.updatePhoto(order.id, photo.id, {
        isPublic: nextIsPublic,
      });
      await refreshOrder();
      toast.success(
        nextIsPublic
          ? "Foto marcada como Apta para público."
          : "Foto marcada como Privada."
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflictNotice(err.message);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "No fue posible cambiar la visibilidad de la foto."
        );
      }
    } finally {
      setTogglingPhotoId(null);
    }
  };

  const handleSaveCaption = async (photoId: string, caption: string) => {
    try {
      await apiClient.admin.orders.updatePhoto(order.id, photoId, {
        caption: caption || null,
      });
      await refreshOrder();
      toast.success("Nota técnica de la foto actualizada.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No se pudo actualizar la nota de la foto."
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.admin.orders.removePhoto(order.id, deleteTarget.id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setDeleteTarget(null);
      await refreshOrder();
      toast.success("Fotografía eliminada correctamente.");
    } catch (err) {
      setDeleteTarget(null);
      if (err instanceof ApiError && err.status === 409) {
        setConflictNotice(err.message);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "No se pudo eliminar la fotografía."
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleDownload = async (photosToDownload: OrderPhoto[], key: string) => {
    if (photosToDownload.length === 0) return;
    setDownloadingKey(key);
    try {
      const result = await downloadOrderPhotos(order.code, photosToDownload);
      toast.success(
        result.mode === "zip"
          ? `Archivo ${result.filename} generado con ${photosToDownload.length} fotos.`
          : `Descargando ${result.filename}.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "No fue posible descargar las fotografías."
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const renderStageLane = (stage: PhotoStage, stagePhotos: OrderPhoto[]) => {
    const isBefore = stage === "BEFORE";
    const inputRef = isBefore ? beforeInputRef : afterInputRef;
    const isUploadingThis = uploadingStage === stage;
    const presets = MOCK_PHOTO_PRESETS.filter((p) => p.stage === stage);

    return (
      <section className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <PhotoStageBadge stage={stage} />
            <span className="font-mono text-xs font-semibold text-muted-foreground tabular-clp">
              {stagePhotos.length}{" "}
              {stagePhotos.length === 1 ? "foto" : "fotos"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label={`Subir fotos ${isBefore ? "Antes" : "Después"}`}
              onChange={(e) => {
                if (e.target.files) {
                  void handleUploadFiles(stage, e.target.files);
                }
              }}
            />
            <Button
              type="button"
              variant="default"
              size="sm"
              className="min-h-11 font-semibold sm:min-h-8"
              disabled={uploadingStage !== null}
              onClick={() => inputRef.current?.click()}
            >
              <UploadSimpleIcon size={15} weight="bold" aria-hidden="true" />
              {isUploadingThis
                ? "Subiendo..."
                : `Subir ${isBefore ? "Antes" : "Después"}`}
            </Button>

            {API_MODE !== "http" ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={uploadingStage !== null}
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 text-xs sm:min-h-8"
                    />
                  }
                >
                  <ImageIcon size={14} aria-hidden="true" />
                  Muestra mock
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  {presets.map((preset) => (
                    <DropdownMenuItem
                      key={preset.id}
                      onClick={() => void handleAddMockPreset(preset)}
                    >
                      {preset.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>

        {/* Zona Drop / Subida táctil */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (uploadingStage !== null) return;
            setDragOverStage(stage);
          }}
          onDragLeave={() => setDragOverStage(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverStage(null);
            if (uploadingStage !== null) return;
            if (e.dataTransfer.files?.length) {
              void handleUploadFiles(stage, e.dataTransfer.files);
            }
          }}
          className={cn(
            "rounded-lg border border-dashed p-3 text-center text-xs transition-colors",
            uploadingStage !== null
              ? "border-border bg-muted/40 text-muted-foreground opacity-70"
              : dragOverStage === stage
                ? "border-primary bg-primary/5 text-primary"
                : "border-border-strong bg-muted/25 text-muted-foreground"
          )}
        >
          <p>
            Arrastra imágenes aquí o usa{" "}
            <button
              type="button"
              className="font-semibold text-primary underline-offset-2 hover:underline"
              onClick={() => inputRef.current?.click()}
            >
              Subir {isBefore ? "Antes" : "Después"}
            </button>{" "}
            (en móvil abre cámara o galería). Todas las fotos ingresan como{" "}
            <strong className="text-foreground">Privadas</strong> por defecto.
          </p>
        </div>

        {stagePhotos.length === 0 ? (
          <EmptyState
            icon={
              isBefore ? (
                <CameraIcon size={20} aria-hidden="true" />
              ) : (
                <SparkleIcon size={20} aria-hidden="true" />
              )
            }
            title={`Sin fotos "${isBefore ? "Antes" : "Después"}" todavía`}
            description={
              isBefore
                ? "Sube evidencia de cómo ingresó el equipo al taller (suciedad, estado físico, pasta seca)."
                : "Sube evidencia del resultado final tras la mantención o reparación."
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {stagePhotos.map((photo) => {
              const isSelected = selectedIds.has(photo.id);
              const isPublishedCover = publishedCoverIds.has(photo.id);
              const isToggling = togglingPhotoId === photo.id;
              const isDownloadingThis = downloadingKey === photo.id;

              return (
                <article
                  key={photo.id}
                  className={cn(
                    "flex flex-col overflow-hidden rounded-lg border bg-background transition-colors",
                    isSelected
                      ? "border-primary ring-1 ring-primary/40"
                      : "border-border"
                  )}
                >
                  <div className="relative aspect-[4/3] bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.secureUrl}
                      alt={
                        photo.caption ??
                        `Evidencia ${isBefore ? "Antes" : "Después"} de ${order.code}`
                      }
                      className="size-full object-cover"
                    />

                    {/* Checkbox de selección múltiple (área táctil 44x44 en móvil < 768px) */}
                    <label
                      className="absolute top-2 left-2 flex size-11 cursor-pointer items-center justify-center rounded-md bg-white/90 shadow-xs backdrop-blur-xs md:size-8"
                      title="Seleccionar foto para descarga"
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelection(photo.id)}
                        aria-label={`Seleccionar foto ${photo.caption ?? photo.id}`}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      aria-label="Ampliar y editar nota de fotografía"
                      className="absolute top-2 right-2 flex size-11 items-center justify-center rounded-md bg-[#0F172A]/80 text-white backdrop-blur-xs transition-colors hover:bg-[#0F172A] md:size-8"
                    >
                      <MagnifyingGlassPlusIcon size={16} aria-hidden="true" />
                    </button>

                    {isPublishedCover ? (
                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-[#065F46]/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                        Portada publicada
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                    <div className="space-y-1.5">
                      <p className="line-clamp-2 text-xs text-foreground break-anywhere">
                        {photo.caption || (
                          <span className="text-muted-foreground italic">
                            Sin descripción técnica
                          </span>
                        )}
                      </p>
                      <div className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-border bg-muted/35 px-2.5 py-2 md:min-h-9">
                        <PhotoVisibilityBadge isPublic={photo.isPublic} />
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-foreground md:min-h-0">
                          <span>Apta público</span>
                          <Switch
                            checked={photo.isPublic}
                            disabled={isToggling}
                            aria-label={`Marcar foto como apta para público (${photo.caption ?? photo.id})`}
                            onCheckedChange={(checked) =>
                              void handleTogglePublic(photo, checked)
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11 flex-1 text-xs md:min-h-8"
                        disabled={downloadingKey !== null}
                        onClick={() => void handleDownload([photo], photo.id)}
                      >
                        <DownloadSimpleIcon size={14} aria-hidden="true" />
                        {isDownloadingThis ? "Bajando..." : "Descargar"}
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive md:size-8"
                        aria-label={`Eliminar fotografía ${photo.caption ?? photo.id}`}
                        onClick={() => setDeleteTarget(photo)}
                      >
                        <TrashIcon size={16} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {/* Cabecera de resumen y descarga masiva */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-sm font-semibold text-brand-slate">
            Evidencia Fotográfica Antes / Después
          </h2>
          <p className="text-xs text-muted-foreground tabular-clp">
            <strong className="text-foreground">{beforePhotos.length}</strong>{" "}
            Antes ·{" "}
            <strong className="text-foreground">{afterPhotos.length}</strong>{" "}
            Después ·{" "}
            <strong className="text-foreground">{publicCount}</strong>{" "}
            {publicCount === 1 ? "apta para público" : "aptas para público"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {order.photos.length > 0 ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 text-xs sm:min-h-9"
                onClick={handleSelectAll}
              >
                <CheckSquareIcon size={15} aria-hidden="true" />
                {activeSelectedPhotos.length === order.photos.length
                  ? "Deseleccionar todas"
                  : "Seleccionar todas"}
              </Button>

              <Button
                type="button"
                variant="default"
                size="sm"
                className="min-h-11 font-semibold sm:min-h-9"
                disabled={downloadingKey !== null}
                onClick={() => void handleDownload(order.photos, "all")}
              >
                {order.photos.length === 1 ? (
                  <DownloadSimpleIcon size={15} aria-hidden="true" />
                ) : (
                  <FileArchiveIcon size={15} aria-hidden="true" />
                )}
                {downloadingKey === "all"
                  ? "Empaquetando..."
                  : order.photos.length === 1
                    ? "Descargar foto"
                    : `Descargar todas (.zip)`}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Aviso claro si Cloudinary no está configurado en el servidor (503 CLOUDINARY_NOT_CONFIGURED) */}
      {cloudinaryNotice ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-[#FCD34D] bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E]"
        >
          <div className="flex items-start gap-2.5">
            <ShieldWarningIcon
              size={18}
              weight="fill"
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Subida a Cloudinary no configurada en el backend
              </p>
              <p className="leading-relaxed">{cloudinaryNotice}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCloudinaryNotice(null)}
            aria-label="Cerrar aviso de Cloudinary"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-[#92400E] hover:bg-[#92400E]/10"
          >
            <XIcon size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Dos carriles explícitos: Antes y Después (sin etapa Durante) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {renderStageLane("BEFORE", beforePhotos)}
        {renderStageLane("AFTER", afterPhotos)}
      </div>

      {/* Barra flotante de selección múltiple */}
      {activeSelectedPhotos.length > 0 ? (
        <div
          role="region"
          aria-label="Acciones de fotografías seleccionadas"
          className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-slate/20 bg-brand-slate px-4 py-3 text-white shadow-[var(--shadow-lg)] lg:bottom-4"
        >
          <span className="text-xs font-medium sm:text-sm tabular-clp">
            <strong>{activeSelectedPhotos.length}</strong>{" "}
            {activeSelectedPhotos.length === 1
              ? "foto seleccionada"
              : "fotos seleccionadas"}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 text-xs text-slate-200 hover:bg-white/10 hover:text-white md:min-h-8"
              onClick={() => setSelectedIds(new Set())}
            >
              <XIcon size={14} aria-hidden="true" />
              Limpiar
            </Button>
            <Button
              type="button"
              variant="cta"
              size="sm"
              className="min-h-11 font-semibold md:min-h-8"
              disabled={downloadingKey !== null}
              onClick={() =>
                void handleDownload(activeSelectedPhotos, "selected")
              }
            >
              {activeSelectedPhotos.length === 1 ? (
                <DownloadSimpleIcon size={15} aria-hidden="true" />
              ) : (
                <FileArchiveIcon size={15} aria-hidden="true" />
              )}
              {downloadingKey === "selected"
                ? "Generando..."
                : activeSelectedPhotos.length === 1
                  ? "Descargar seleccionada"
                  : `Descargar .zip (${activeSelectedPhotos.length} fotos)`}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Lightbox de vista ampliada + nota */}
      <PhotoCaptionLightbox
        photo={lightboxPhoto}
        orderCode={order.code}
        open={Boolean(lightboxPhoto)}
        onOpenChange={(open) => {
          if (!open) setLightboxPhoto(null);
        }}
        onSaveCaption={handleSaveCaption}
      />

      {/* Confirmación de borrado sincronizado */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar fotografía de evidencia?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la fotografía de la orden{" "}
              <strong className="font-mono">{order.code}</strong> y de forma
              sincronizada en almacenamiento multimedia (Cloudinary). No se puede
              deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deleteTarget && publishedCoverIds.has(deleteTarget.id) ? (
            <div className="flex items-start gap-2 rounded-md border border-[#FCD34D] bg-[#FEF3C7] p-3 text-xs text-[#92400E]">
              <ShieldWarningIcon
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Esta fotografía es actualmente portada del{" "}
                <strong>Caso de Galería publicado</strong>. El sistema bloqueará
                su eliminación hasta que cambies la portada o pases el caso a
                Borrador.
              </span>
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel
              className="min-h-11 sm:min-h-9"
              disabled={deleting}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11 sm:min-h-9"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? "Eliminando..." : "Eliminar foto"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Aviso de conflicto 409 cuando se protege portada de Caso Publicado */}
      <AlertDialog
        open={Boolean(conflictNotice)}
        onOpenChange={(open) => {
          if (!open) setConflictNotice(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Foto protegida por Caso de Galería publicado
            </AlertDialogTitle>
            <AlertDialogDescription>{conflictNotice}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 sm:min-h-9">
              Entendido
            </AlertDialogCancel>
            {onGoToSocialTab ? (
              <AlertDialogAction
                className="min-h-11 sm:min-h-9"
                onClick={() => {
                  setConflictNotice(null);
                  onGoToSocialTab();
                }}
              >
                Ir a Redes y Galería
              </AlertDialogAction>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
