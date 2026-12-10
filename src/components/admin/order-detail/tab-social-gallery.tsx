"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  CameraIcon,
  CheckIcon,
  CopyIcon,
  DownloadSimpleIcon,
  FileArchiveIcon,
  GlobeIcon,
  ImagesIcon,
  ShieldCheckIcon,
  SparkleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { BeforeAfterSlider } from "@/components/public/before-after-slider";
import { EmptyState } from "@/components/shared/empty-state";
import {
  GalleryStatusBadge,
  PhotoVisibilityBadge,
} from "@/components/shared/status-badge";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { copyTextWithFallback } from "@/lib/admin/hito4a-helpers";
import {
  slugifyGalleryTitle,
  validateGalleryCaseForm,
  type GalleryCaseFormErrors,
} from "@/lib/admin/hito4b-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { API_MODE, apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type GalleryStatus,
  type OrderPhoto,
  type ServiceOrderDetailDto,
} from "@/lib/api/types";
import { EQUIPMENT_CATEGORY_LABELS } from "@/lib/domain/labels";
import { buildSocialCaption } from "@/lib/formatters/whatsapp";
import {
  renderComparisonImageBlob,
  type SocialAspectRatio,
} from "@/lib/media/social-canvas";
import {
  buildPhotoFileName,
  buildSocialPackZipEntries,
  createZipArchive,
  fetchImageBytes,
  inferFileExtension,
  triggerBlobDownload,
} from "@/lib/media/zip-export";
import { cn } from "@/lib/utils";

type PreviewMode = "1:1" | "4:5" | "interactive";

function buildDefaultPublicTitle(order: ServiceOrderDetailDto): string {
  const categoryLabel =
    EQUIPMENT_CATEGORY_LABELS[order.equipment.category] ?? "Equipo";
  return `Mantención ${categoryLabel} ${order.equipment.brand} ${order.equipment.model}`.trim();
}

function buildDefaultSummary(order: ServiceOrderDetailDto): string {
  return (
    order.workPerformed?.trim() ||
    order.technicalDiagnosis?.trim() ||
    "Limpieza técnica profunda, cambio de pasta térmica y verificación de temperaturas bajo carga."
  );
}

export function TabSocialGallery({
  order,
  onOrderUpdated,
  onGoToPhotosTab,
}: {
  order: ServiceOrderDetailDto;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
  onGoToPhotosTab: () => void;
}) {
  const beforePhotos = React.useMemo(
    () => order.photos.filter((p) => p.stage === "BEFORE"),
    [order.photos]
  );
  const afterPhotos = React.useMemo(
    () => order.photos.filter((p) => p.stage === "AFTER"),
    [order.photos]
  );

  if (beforePhotos.length === 0 || afterPhotos.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
        <EmptyState
          icon={<ImagesIcon size={22} aria-hidden="true" />}
          title="Faltan fotos Antes y Después para generar el paquete"
          description={
            beforePhotos.length === 0 && afterPhotos.length === 0
              ? "Sube al menos 1 foto Antes y 1 foto Después en la pestaña de Fotos para armar comparativos 1:1 / 4:5 y publicar en la Galería."
              : beforePhotos.length === 0
                ? "Sube al menos 1 foto Antes en la pestaña de Fotos para completar el par comparativo."
                : "Sube al menos 1 foto Después en la pestaña de Fotos para completar el par comparativo."
          }
          action={
            <Button
              type="button"
              variant="default"
              size="sm"
              className="min-h-11 sm:min-h-9"
              onClick={onGoToPhotosTab}
            >
              <CameraIcon size={15} aria-hidden="true" />
              Ir a Fotos Antes/Después
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <TabSocialGalleryInner
      key={order.id}
      order={order}
      beforePhotos={beforePhotos}
      afterPhotos={afterPhotos}
      onOrderUpdated={onOrderUpdated}
    />
  );
}

function TabSocialGalleryInner({
  order,
  beforePhotos,
  afterPhotos,
  onOrderUpdated,
}: {
  order: ServiceOrderDetailDto;
  beforePhotos: OrderPhoto[];
  afterPhotos: OrderPhoto[];
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const initialBeforeId =
    order.galleryCase &&
    beforePhotos.some((p) => p.id === order.galleryCase?.coverBeforePhotoId)
      ? order.galleryCase.coverBeforePhotoId
      : beforePhotos[0].id;
  const initialAfterId =
    order.galleryCase &&
    afterPhotos.some((p) => p.id === order.galleryCase?.coverAfterPhotoId)
      ? order.galleryCase.coverAfterPhotoId
      : afterPhotos[0].id;

  // Estado Paquete Redes Sociales (estable aunque se cree o actualice el Caso de Galería)
  const [selectedBeforeId, setSelectedBeforeId] =
    React.useState<string>(initialBeforeId);
  const [selectedAfterId, setSelectedAfterId] =
    React.useState<string>(initialAfterId);
  const [includeWatermark, setIncludeWatermark] = React.useState(true);
  const [watermarkText, setWatermarkText] = React.useState("supporttechnical.cl");
  const [previewMode, setPreviewMode] = React.useState<PreviewMode>("1:1");
  const [previewObjectUrl, setPreviewObjectUrl] = React.useState<string | null>(
    null
  );
  const [renderingPreview, setRenderingPreview] = React.useState(false);
  const activeObjectUrlRef = React.useRef<string | null>(null);

  const defaultCaption = React.useMemo(
    () =>
      buildSocialCaption({
        equipmentCategory: order.equipment.category,
        equipmentBrand: order.equipment.brand,
        equipmentModel: order.equipment.model,
        workSummary:
          order.workPerformed ||
          order.technicalDiagnosis ||
          order.reportedIssue,
      }),
    [
      order.equipment.category,
      order.equipment.brand,
      order.equipment.model,
      order.workPerformed,
      order.technicalDiagnosis,
      order.reportedIssue,
    ]
  );

  const [captionText, setCaptionText] = React.useState(defaultCaption);
  const [copiedCaption, setCopiedCaption] = React.useState(false);
  const [exportingKey, setExportingKey] = React.useState<string | null>(null);
  const [cloudinaryNotice, setCloudinaryNotice] = React.useState<string | null>(
    null
  );

  // Resolver fotos activas con fallback seguro si alguna foto fue eliminada
  const activeBeforePhoto =
    beforePhotos.find((p) => p.id === selectedBeforeId) ?? beforePhotos[0];
  const activeAfterPhoto =
    afterPhotos.find((p) => p.id === selectedAfterId) ?? afterPhotos[0];

  // Cargar texto de marca de agua desde SiteSettings y mantenerlo sincronizado
  React.useEffect(() => {
    let active = true;
    const loadSettings = () => {
      void apiClient.admin.siteSettings
        .get()
        .then((settings) => {
          if (!active) return;
          if (settings.watermarkText?.trim()) {
            setWatermarkText(settings.watermarkText.trim());
          }
        })
        .catch(() => {
          // Mantiene fallback "supporttechnical.cl"
        });
    };

    loadSettings();
    const unsubscribe = subscribeMockStore(() => {
      loadSettings();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Liberar ObjectURL únicamente al desmontar el componente
  React.useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  // Render en vivo del comparativo Canvas para 1:1 y 4:5 sin revocación prematura
  React.useEffect(() => {
    let cancelled = false;

    if (previewMode === "interactive") {
      void Promise.resolve().then(() => {
        if (cancelled) return;
        setRenderingPreview(false);
      });
      return () => {
        cancelled = true;
      };
    }

    const ratio: SocialAspectRatio = previewMode;

    void Promise.resolve()
      .then(() => {
        if (!cancelled) setRenderingPreview(true);
        return renderComparisonImageBlob({
          beforeUrl: activeBeforePhoto.secureUrl,
          afterUrl: activeAfterPhoto.secureUrl,
          ratio,
          watermarkText: includeWatermark ? watermarkText : null,
        });
      })
      .then((blob) => {
        if (cancelled) return;
        const nextUrl = URL.createObjectURL(blob);
        const previousUrl = activeObjectUrlRef.current;
        activeObjectUrlRef.current = nextUrl;
        setPreviewObjectUrl(nextUrl);
        if (previousUrl) {
          URL.revokeObjectURL(previousUrl);
        }
      })
      .catch(() => {
        if (cancelled) return;
        const previousUrl = activeObjectUrlRef.current;
        activeObjectUrlRef.current = null;
        setPreviewObjectUrl(null);
        if (previousUrl) {
          URL.revokeObjectURL(previousUrl);
        }
      })
      .finally(() => {
        if (!cancelled) setRenderingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeBeforePhoto.secureUrl,
    activeAfterPhoto.secureUrl,
    previewMode,
    includeWatermark,
    watermarkText,
  ]);

  const handleCopyCaption = async () => {
    try {
      await copyTextWithFallback(captionText);
      setCopiedCaption(true);
      toast.success("Caption copiado al portapapeles.");
      window.setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      toast.error("No se pudo copiar el texto automáticamente.");
    }
  };

  const handleDownloadSingleOriginal = async (photo: OrderPhoto) => {
    const key = `single-${photo.stage}`;
    setExportingKey(key);
    try {
      const { bytes, mimeType } = await fetchImageBytes(photo.secureUrl);
      const ext = inferFileExtension(photo.secureUrl, mimeType);
      const filename = buildPhotoFileName(order.code, photo.stage, 1, ext);
      triggerBlobDownload(
        new Blob([bytes as BlobPart], {
          type: mimeType || "application/octet-stream",
        }),
        filename
      );
      toast.success(`Descargando ${filename}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo descargar la foto."
      );
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadComparison = async (ratio: SocialAspectRatio) => {
    const key = `comp-${ratio}`;
    setExportingKey(key);
    setCloudinaryNotice(null);
    try {
      const suffix = ratio === "1:1" ? "1x1" : "4x5";

      if (API_MODE === "http") {
        const packMeta = await apiClient.admin.orders.generateSocialPack(
          order.id,
          {
            beforePhotoId: activeBeforePhoto.id,
            afterPhotoId: activeAfterPhoto.id,
            includeWatermark,
          }
        );
        const comparisonUrl =
          ratio === "1:1"
            ? packMeta.squareComparisonUrl
            : packMeta.portraitComparisonUrl;

        try {
          const { bytes, mimeType } = await fetchImageBytes(comparisonUrl);
          const ext = inferFileExtension(comparisonUrl, mimeType);
          const filename = `${packMeta.orderCode || order.code}-comparativo-${suffix}.${ext}`;
          triggerBlobDownload(
            new Blob([bytes as BlobPart], {
              type: mimeType || "image/jpeg",
            }),
            filename
          );
          toast.success(`Comparativo ${ratio} descargado (${filename}).`);
          return;
        } catch {
          // Si la foto pertenece al seed local (/mock-media/*.svg) y no existe en Cloudinary,
          // renderiza la composición localmente como fallback sin romper la descarga.
        }
      }

      const blob = await renderComparisonImageBlob({
        beforeUrl: activeBeforePhoto.secureUrl,
        afterUrl: activeAfterPhoto.secureUrl,
        ratio,
        watermarkText: includeWatermark ? watermarkText : null,
      });
      const filename = `${order.code}-comparativo-${suffix}.png`;
      triggerBlobDownload(blob, filename);
      toast.success(`Comparativo ${ratio} descargado (${filename}).`);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 503 || err.code === "CLOUDINARY_NOT_CONFIGURED")
      ) {
        setCloudinaryNotice(err.message);
        toast.error(err.message);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "No se pudo generar la composición comparativa."
        );
      }
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadFullZip = async () => {
    setExportingKey("full-zip");
    setCloudinaryNotice(null);
    try {
      // Respeta el contrato REST POST /api/v1/admin/orders/:id/social-pack
      const packMeta = await apiClient.admin.orders.generateSocialPack(
        order.id,
        {
          beforePhotoId: activeBeforePhoto.id,
          afterPhotoId: activeAfterPhoto.id,
          includeWatermark,
        }
      );

      const resolvedWatermark = includeWatermark
        ? packMeta.watermarkText ?? watermarkText
        : null;

      let beforeBytes: Uint8Array;
      let beforeExt: string;
      let afterBytes: Uint8Array;
      let afterExt: string;
      let squareComparisonBytes: Uint8Array;
      let squareExt = "png";
      let portraitComparisonBytes: Uint8Array;
      let portraitExt = "png";

      if (API_MODE === "http") {
        try {
          const [beforeData, afterData, squareData, portraitData] =
            await Promise.all([
              fetchImageBytes(packMeta.beforeUrl),
              fetchImageBytes(packMeta.afterUrl),
              fetchImageBytes(packMeta.squareComparisonUrl),
              fetchImageBytes(packMeta.portraitComparisonUrl),
            ]);
          beforeBytes = beforeData.bytes;
          beforeExt = inferFileExtension(
            packMeta.beforeUrl,
            beforeData.mimeType
          );
          afterBytes = afterData.bytes;
          afterExt = inferFileExtension(packMeta.afterUrl, afterData.mimeType);
          squareComparisonBytes = squareData.bytes;
          squareExt = inferFileExtension(
            packMeta.squareComparisonUrl,
            squareData.mimeType
          );
          portraitComparisonBytes = portraitData.bytes;
          portraitExt = inferFileExtension(
            packMeta.portraitComparisonUrl,
            portraitData.mimeType
          );
        } catch {
          // Fallback local para fotos de ejemplo locales (/mock-media/*.svg) sin asset remoto en Cloudinary
          const [beforeData, afterData, squareBlob, portraitBlob] =
            await Promise.all([
              fetchImageBytes(activeBeforePhoto.secureUrl),
              fetchImageBytes(activeAfterPhoto.secureUrl),
              renderComparisonImageBlob({
                beforeUrl: activeBeforePhoto.secureUrl,
                afterUrl: activeAfterPhoto.secureUrl,
                ratio: "1:1",
                watermarkText: resolvedWatermark,
              }),
              renderComparisonImageBlob({
                beforeUrl: activeBeforePhoto.secureUrl,
                afterUrl: activeAfterPhoto.secureUrl,
                ratio: "4:5",
                watermarkText: resolvedWatermark,
              }),
            ]);
          const [squareBuf, portraitBuf] = await Promise.all([
            squareBlob.arrayBuffer(),
            portraitBlob.arrayBuffer(),
          ]);
          beforeBytes = beforeData.bytes;
          beforeExt = inferFileExtension(
            activeBeforePhoto.secureUrl,
            beforeData.mimeType
          );
          afterBytes = afterData.bytes;
          afterExt = inferFileExtension(
            activeAfterPhoto.secureUrl,
            afterData.mimeType
          );
          squareComparisonBytes = new Uint8Array(squareBuf);
          portraitComparisonBytes = new Uint8Array(portraitBuf);
        }
      } else {
        const [beforeData, afterData, squareBlob, portraitBlob] =
          await Promise.all([
            fetchImageBytes(activeBeforePhoto.secureUrl),
            fetchImageBytes(activeAfterPhoto.secureUrl),
            renderComparisonImageBlob({
              beforeUrl: activeBeforePhoto.secureUrl,
              afterUrl: activeAfterPhoto.secureUrl,
              ratio: "1:1",
              watermarkText: resolvedWatermark,
            }),
            renderComparisonImageBlob({
              beforeUrl: activeBeforePhoto.secureUrl,
              afterUrl: activeAfterPhoto.secureUrl,
              ratio: "4:5",
              watermarkText: resolvedWatermark,
            }),
          ]);
        const [squareBuf, portraitBuf] = await Promise.all([
          squareBlob.arrayBuffer(),
          portraitBlob.arrayBuffer(),
        ]);
        beforeBytes = beforeData.bytes;
        beforeExt = inferFileExtension(
          activeBeforePhoto.secureUrl,
          beforeData.mimeType
        );
        afterBytes = afterData.bytes;
        afterExt = inferFileExtension(
          activeAfterPhoto.secureUrl,
          afterData.mimeType
        );
        squareComparisonBytes = new Uint8Array(squareBuf);
        portraitComparisonBytes = new Uint8Array(portraitBuf);
      }

      const entries = buildSocialPackZipEntries({
        orderCode: packMeta.orderCode || order.code,
        beforeBytes,
        beforeExt,
        afterBytes,
        afterExt,
        squareComparisonBytes,
        squareExt,
        portraitComparisonBytes,
        portraitExt,
        captionText: captionText.trim() || packMeta.suggestedCaption,
      });

      const zipBytes = createZipArchive(entries);
      const filename = `${packMeta.orderCode || order.code}-redes.zip`;
      triggerBlobDownload(
        new Blob([zipBytes as BlobPart], { type: "application/zip" }),
        filename
      );
      toast.success(`Paquete para redes descargado (${filename}).`);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 503 || err.code === "CLOUDINARY_NOT_CONFIGURED")
      ) {
        setCloudinaryNotice(err.message);
        toast.error(err.message);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "No fue posible generar el paquete .zip para redes."
        );
      }
    } finally {
      setExportingKey(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Columna izquierda (7 cols): Paquete para Redes Sociales */}
      <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] xl:col-span-7">
        <div className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-sm font-semibold text-brand-slate">
              Paquete para Redes Sociales
            </h2>
            <p className="text-xs text-muted-foreground">
              Elige 1 foto Antes + 1 foto Después, previsualiza 1:1 y 4:5 y
              descarga el paquete completo con <span className="font-mono">caption.txt</span>.
            </p>
          </div>
          <Button
            type="button"
            variant="cta"
            size="sm"
            className="min-h-11 shrink-0 font-semibold sm:min-h-9"
            disabled={exportingKey !== null}
            onClick={() => void handleDownloadFullZip()}
          >
            <FileArchiveIcon size={15} weight="bold" aria-hidden="true" />
            {exportingKey === "full-zip"
              ? "Generando .zip..."
              : "Descargar paquete (.zip)"}
          </Button>
        </div>

        {/* Aviso si Cloudinary no está configurado (503 CLOUDINARY_NOT_CONFIGURED) */}
        {cloudinaryNotice ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#FCD34D] bg-[#FEF3C7] px-3.5 py-2.5 text-xs text-[#92400E]"
          >
            <WarningCircleIcon
              size={16}
              weight="fill"
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Cloudinary no configurado en el backend
              </p>
              <p className="leading-relaxed">{cloudinaryNotice}</p>
            </div>
          </div>
        ) : null}

        {/* Selectores de par Antes y Después */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Foto Antes ({beforePhotos.length})
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {beforePhotos.map((photo, idx) => {
                const selected = photo.id === activeBeforePhoto.id;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Seleccionar foto Antes ${idx + 1}`}
                    onClick={() => setSelectedBeforeId(photo.id)}
                    className={cn(
                      "group relative aspect-[4/3] overflow-hidden rounded-md border-2 bg-muted transition-colors",
                      selected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border hover:border-border-strong"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.secureUrl}
                      alt={photo.caption ?? `Antes ${idx + 1}`}
                      className="size-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-[#0F172A]/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      A{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Foto Después ({afterPhotos.length})
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {afterPhotos.map((photo, idx) => {
                const selected = photo.id === activeAfterPhoto.id;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Seleccionar foto Después ${idx + 1}`}
                    onClick={() => setSelectedAfterId(photo.id)}
                    className={cn(
                      "group relative aspect-[4/3] overflow-hidden rounded-md border-2 bg-muted transition-colors",
                      selected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border hover:border-border-strong"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.secureUrl}
                      alt={photo.caption ?? `Después ${idx + 1}`}
                      className="size-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-[#065F46]/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      D{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Controles de vista previa y marca de agua */}
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/35 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Formato de vista previa comparativa"
            className="grid grid-cols-3 gap-1 rounded-md border border-border bg-card p-1"
          >
            {(
              [
                { id: "1:1", label: "1:1 Feed" },
                { id: "4:5", label: "4:5 Vertical" },
                { id: "interactive", label: "Deslizador" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={previewMode === opt.id}
                onClick={() => setPreviewMode(opt.id)}
                className={cn(
                  "min-h-11 rounded px-2.5 text-xs font-medium whitespace-nowrap transition-colors md:min-h-8",
                  previewMode === opt.id
                    ? "bg-brand-slate font-semibold text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center justify-between gap-2.5 text-xs font-medium text-foreground">
            <span>
              Marca de agua{" "}
              <span className="font-mono text-muted-foreground">
                ({watermarkText})
              </span>
            </span>
            <Switch
              checked={includeWatermark}
              onCheckedChange={setIncludeWatermark}
              aria-label="Incluir marca de agua supporttechnical.cl"
            />
          </label>
        </div>

        {/* Lienzo de vista previa estable */}
        <div className="flex justify-center rounded-xl border border-border bg-[#0F172A]/5 p-3">
          {previewMode === "interactive" ? (
            <div className="w-full max-w-lg">
              <BeforeAfterSlider
                beforeUrl={activeBeforePhoto.secureUrl}
                afterUrl={activeAfterPhoto.secureUrl}
                beforeAlt={activeBeforePhoto.caption ?? "Foto Antes"}
                afterAlt={activeAfterPhoto.caption ?? "Foto Después"}
                aspect="4/3"
              />
            </div>
          ) : (
            <div
              className={cn(
                "relative w-full overflow-hidden rounded-lg border border-border bg-[#0F172A] shadow-xs",
                previewMode === "1:1"
                  ? "aspect-square max-w-[380px]"
                  : "aspect-[4/5] max-w-[340px]"
              )}
            >
              {previewObjectUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewObjectUrl}
                  alt={`Vista previa comparativo ${previewMode} de orden ${order.code}`}
                  className={cn(
                    "size-full object-contain transition-opacity duration-150",
                    renderingPreview ? "opacity-60" : "opacity-100"
                  )}
                />
              ) : (
                <div className="flex size-full items-center justify-center text-xs text-slate-300">
                  Renderizando comparativo {previewMode}...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Descargas individuales rápidas */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 text-xs sm:min-h-9"
            disabled={exportingKey !== null}
            onClick={() => void handleDownloadSingleOriginal(activeBeforePhoto)}
          >
            <DownloadSimpleIcon size={14} aria-hidden="true" />
            Antes
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 text-xs sm:min-h-9"
            disabled={exportingKey !== null}
            onClick={() => void handleDownloadSingleOriginal(activeAfterPhoto)}
          >
            <DownloadSimpleIcon size={14} aria-hidden="true" />
            Después
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 text-xs sm:min-h-9"
            disabled={exportingKey !== null}
            onClick={() => void handleDownloadComparison("1:1")}
          >
            <DownloadSimpleIcon size={14} aria-hidden="true" />
            {exportingKey === "comp-1:1" ? "..." : "Comp. 1:1"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 text-xs sm:min-h-9"
            disabled={exportingKey !== null}
            onClick={() => void handleDownloadComparison("4:5")}
          >
            <DownloadSimpleIcon size={14} aria-hidden="true" />
            {exportingKey === "comp-4:5" ? "..." : "Comp. 4:5"}
          </Button>
        </div>

        {/* Caption editable y copiable */}
        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="social-caption-text" className="text-xs font-semibold">
              Texto sugerido para redes (<span className="font-mono">caption.txt</span>)
            </Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 px-2.5 text-xs text-muted-foreground md:min-h-8 md:px-2"
                onClick={() => setCaptionText(defaultCaption)}
              >
                <ArrowCounterClockwiseIcon size={13} aria-hidden="true" />
                Restablecer
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 min-w-[116px] text-xs font-medium md:min-h-8"
                onClick={() => void handleCopyCaption()}
              >
                {copiedCaption ? (
                  <>
                    <CheckIcon size={14} aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <CopyIcon size={14} aria-hidden="true" />
                    Copiar texto
                  </>
                )}
              </Button>
            </div>
          </div>
          <Textarea
            id="social-caption-text"
            rows={6}
            value={captionText}
            onChange={(e) => setCaptionText(e.target.value)}
            className="border-border-strong bg-background font-sans text-xs leading-relaxed md:text-[13px]"
          />
        </div>
      </section>

      {/* Columna derecha (5 cols): Curación y Publicación a Galería Pública */}
      <GalleryCaseFormCard
        key={`${order.galleryCase?.id ?? "new"}-${order.galleryCase?.updatedAt ?? "init"}`}
        order={order}
        beforePhotos={beforePhotos}
        afterPhotos={afterPhotos}
        selectedSocialBeforeId={activeBeforePhoto.id}
        selectedSocialAfterId={activeAfterPhoto.id}
        onOrderUpdated={onOrderUpdated}
      />
    </div>
  );
}

function GalleryCaseFormCard({
  order,
  beforePhotos,
  afterPhotos,
  selectedSocialBeforeId,
  selectedSocialAfterId,
  onOrderUpdated,
}: {
  order: ServiceOrderDetailDto;
  beforePhotos: OrderPhoto[];
  afterPhotos: OrderPhoto[];
  selectedSocialBeforeId: string;
  selectedSocialAfterId: string;
  onOrderUpdated: (updated: ServiceOrderDetailDto) => void;
}) {
  const existingCase = order.galleryCase;
  const initialBeforeId =
    existingCase &&
    beforePhotos.some((p) => p.id === existingCase.coverBeforePhotoId)
      ? existingCase.coverBeforePhotoId
      : selectedSocialBeforeId;
  const initialAfterId =
    existingCase &&
    afterPhotos.some((p) => p.id === existingCase.coverAfterPhotoId)
      ? existingCase.coverAfterPhotoId
      : selectedSocialAfterId;

  const [publicTitle, setPublicTitle] = React.useState(
    existingCase?.publicTitle ?? buildDefaultPublicTitle(order)
  );
  const [slug, setSlug] = React.useState(
    existingCase?.slug ?? slugifyGalleryTitle(buildDefaultPublicTitle(order))
  );
  const [slugTouched, setSlugTouched] = React.useState(Boolean(existingCase));
  const [technicalSummary, setTechnicalSummary] = React.useState(
    existingCase?.technicalSummary ?? buildDefaultSummary(order)
  );
  const [coverBeforePhotoId, setCoverBeforePhotoId] =
    React.useState<string>(initialBeforeId);
  const [coverAfterPhotoId, setCoverAfterPhotoId] =
    React.useState<string>(initialAfterId);
  const [status, setStatus] = React.useState<GalleryStatus>(
    existingCase?.status ?? "DRAFT"
  );
  const [isFeatured, setIsFeatured] = React.useState<boolean>(
    existingCase?.isFeatured ?? false
  );
  const [galleryErrors, setGalleryErrors] =
    React.useState<GalleryCaseFormErrors>({});
  const [savingGallery, setSavingGallery] = React.useState(false);
  const [authorizingCovers, setAuthorizingCovers] = React.useState(false);

  const activeCoverBefore =
    beforePhotos.find((p) => p.id === coverBeforePhotoId) ?? beforePhotos[0];
  const activeCoverAfter =
    afterPhotos.find((p) => p.id === coverAfterPhotoId) ?? afterPhotos[0];

  const coversArePublic =
    activeCoverBefore.isPublic && activeCoverAfter.isPublic;

  const handleAuthorizeBothCovers = async () => {
    setAuthorizingCovers(true);
    try {
      if (!activeCoverBefore.isPublic) {
        await apiClient.admin.orders.updatePhoto(order.id, activeCoverBefore.id, {
          isPublic: true,
        });
      }
      if (!activeCoverAfter.isPublic) {
        await apiClient.admin.orders.updatePhoto(order.id, activeCoverAfter.id, {
          isPublic: true,
        });
      }
      const fresh = await apiClient.admin.orders.getById(order.id);
      onOrderUpdated(fresh);
      setGalleryErrors((prev) => ({ ...prev, status: undefined }));
      toast.success(
        "Ambas fotos de portada fueron marcadas como Aptas para público."
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No se pudo actualizar la visibilidad de las fotos."
      );
    } finally {
      setAuthorizingCovers(false);
    }
  };

  const handleSaveGalleryCase = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    const validationErrors = validateGalleryCaseForm({
      publicTitle,
      slug,
      technicalSummary,
      coverBeforePhotoId: activeCoverBefore.id,
      coverAfterPhotoId: activeCoverAfter.id,
      beforePhotoIsPublic: activeCoverBefore.isPublic,
      afterPhotoIsPublic: activeCoverAfter.isPublic,
      status,
    });
    setGalleryErrors(validationErrors);

    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["publicTitle", "gal-title"],
      ["slug", "gal-slug"],
      ["technicalSummary", "gal-summary"],
      ["status", "gal-status-published"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    const cleanSlug = slugifyGalleryTitle(slug || publicTitle);
    setSavingGallery(true);
    try {
      if (existingCase) {
        await apiClient.admin.gallery.update(existingCase.id, {
          publicTitle: publicTitle.trim(),
          slug: cleanSlug,
          technicalSummary: technicalSummary.trim(),
          equipmentCategory: order.equipment.category,
          coverBeforePhotoId: activeCoverBefore.id,
          coverAfterPhotoId: activeCoverAfter.id,
          status,
          isFeatured,
        });
      } else {
        await apiClient.admin.gallery.create({
          serviceOrderId: order.id,
          publicTitle: publicTitle.trim(),
          slug: cleanSlug,
          technicalSummary: technicalSummary.trim(),
          equipmentCategory: order.equipment.category,
          coverBeforePhotoId: activeCoverBefore.id,
          coverAfterPhotoId: activeCoverAfter.id,
          status,
          isFeatured,
        });
      }

      const fresh = await apiClient.admin.orders.getById(order.id);
      onOrderUpdated(fresh);
      setSlug(cleanSlug);
      toast.success(
        status === "PUBLISHED"
          ? "Caso de Galería publicado y visible en supporttechnical.cl/galeria."
          : "Caso de Galería guardado como Borrador."
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible guardar el Caso de Galería."
      );
    } finally {
      setSavingGallery(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-[var(--shadow-xs)] xl:col-span-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="font-heading text-sm font-semibold text-brand-slate">
            Caso de Galería Pública
          </h2>
          <p className="text-xs text-muted-foreground">
            Publica este trabajo anonimizado en{" "}
            <span className="font-mono">supporttechnical.cl/galeria</span>.
          </p>
        </div>
        {existingCase ? (
          <GalleryStatusBadge status={existingCase.status} />
        ) : (
          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
            Sin crear
          </span>
        )}
      </div>

      {existingCase?.status === "PUBLISHED" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#6EE7B7] bg-[#D1FAE5]/55 px-3 py-2 text-xs text-[#065F46]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <GlobeIcon size={15} aria-hidden="true" />
            Visible ahora en el Sitio Público
          </span>
          <Link
            href={`/galeria/${existingCase.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-2 hover:underline md:min-h-0"
          >
            <span>Ver en Galería</span>
            <ArrowSquareOutIcon size={13} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <form noValidate onSubmit={handleSaveGalleryCase} className="space-y-3.5">
        {/* Aviso de anonimización */}
        <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
          <ShieldCheckIcon
            size={16}
            className="mt-0.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            Privacidad por diseño: el Caso de Galería jamás expone nombre del
            cliente, teléfono, dirección ni número de serie.
          </span>
        </div>

        <div className="space-y-1">
          <Label htmlFor="gal-title" className="text-xs font-medium">
            Título público anonimizado *
          </Label>
          <Input
            id="gal-title"
            value={publicTitle}
            onChange={(e) => {
              const nextTitle = e.target.value;
              setPublicTitle(nextTitle);
              if (!slugTouched) {
                setSlug(slugifyGalleryTitle(nextTitle));
              }
              setGalleryErrors((prev) => ({
                ...prev,
                publicTitle: undefined,
              }));
            }}
            placeholder="Ej. Limpieza interna y cambio de pasta térmica en Notebook Gamer"
            aria-invalid={Boolean(galleryErrors.publicTitle)}
            aria-describedby={
              galleryErrors.publicTitle ? "gal-title-error" : undefined
            }
            className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            disabled={savingGallery}
          />
          {galleryErrors.publicTitle ? (
            <p id="gal-title-error" className="text-xs text-destructive">
              {galleryErrors.publicTitle}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="gal-slug" className="text-xs font-medium">
            Slug URL público *
          </Label>
          <Input
            id="gal-slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
              setGalleryErrors((prev) => ({ ...prev, slug: undefined }));
            }}
            placeholder="limpieza-notebook-gamer"
            aria-invalid={Boolean(galleryErrors.slug)}
            aria-describedby={
              galleryErrors.slug ? "gal-slug-error" : "gal-slug-hint"
            }
            className="h-11 border-border-strong bg-background font-mono md:h-9 md:text-xs"
            disabled={savingGallery}
          />
          {galleryErrors.slug ? (
            <p id="gal-slug-error" className="text-xs text-destructive">
              {galleryErrors.slug}
            </p>
          ) : (
            <p
              id="gal-slug-hint"
              className="font-mono text-[11px] text-muted-foreground break-anywhere"
            >
              /galeria/
              {slugifyGalleryTitle(slug || publicTitle) || "slug-del-caso"}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="gal-summary" className="text-xs font-medium">
            Resumen técnico corto *
          </Label>
          <Textarea
            id="gal-summary"
            rows={3}
            value={technicalSummary}
            onChange={(e) => {
              setTechnicalSummary(e.target.value);
              setGalleryErrors((prev) => ({
                ...prev,
                technicalSummary: undefined,
              }));
            }}
            placeholder="Ej. Limpieza profunda de ventiladores, aplicación de pasta térmica de alto rendimiento y baja de 18°C en carga."
            aria-invalid={Boolean(galleryErrors.technicalSummary)}
            aria-describedby={
              galleryErrors.technicalSummary ? "gal-summary-error" : undefined
            }
            className="border-border-strong bg-background md:text-sm"
            disabled={savingGallery}
          />
          {galleryErrors.technicalSummary ? (
            <p id="gal-summary-error" className="text-xs text-destructive">
              {galleryErrors.technicalSummary}
            </p>
          ) : null}
        </div>

        {/* Par principal de portada */}
        <div className="space-y-2 rounded-lg border border-border bg-muted/25 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Par principal de portada (Antes / Después)
            </span>
            {activeCoverBefore.id !== selectedSocialBeforeId ||
            activeCoverAfter.id !== selectedSocialAfterId ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline md:min-h-0 md:text-[11px]"
                onClick={() => {
                  setCoverBeforePhotoId(selectedSocialBeforeId);
                  setCoverAfterPhotoId(selectedSocialAfterId);
                  setGalleryErrors((prev) => ({ ...prev, status: undefined }));
                }}
              >
                Usar par seleccionado en redes
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label
                htmlFor="gal-cover-before"
                className="text-[11px] font-medium"
              >
                Portada Antes
              </Label>
              <Select
                value={activeCoverBefore.id}
                onValueChange={(val) => {
                  if (val) setCoverBeforePhotoId(val);
                  setGalleryErrors((prev) => ({ ...prev, status: undefined }));
                }}
                disabled={savingGallery}
              >
                <SelectTrigger
                  id="gal-cover-before"
                  className="h-11 w-full border-border-strong bg-card text-xs md:h-9"
                >
                  <SelectValue>
                    {`Antes #${beforePhotos.findIndex((p) => p.id === activeCoverBefore.id) + 1} (${activeCoverBefore.isPublic ? "Pública" : "Privada"})`}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {beforePhotos.map((photo, idx) => (
                    <SelectItem key={photo.id} value={photo.id}>
                      Antes #{idx + 1} —{" "}
                      {photo.isPublic ? "Apta público" : "Privada"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <PhotoVisibilityBadge isPublic={activeCoverBefore.isPublic} />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="gal-cover-after"
                className="text-[11px] font-medium"
              >
                Portada Después
              </Label>
              <Select
                value={activeCoverAfter.id}
                onValueChange={(val) => {
                  if (val) setCoverAfterPhotoId(val);
                  setGalleryErrors((prev) => ({ ...prev, status: undefined }));
                }}
                disabled={savingGallery}
              >
                <SelectTrigger
                  id="gal-cover-after"
                  className="h-11 w-full border-border-strong bg-card text-xs md:h-9"
                >
                  <SelectValue>
                    {`Después #${afterPhotos.findIndex((p) => p.id === activeCoverAfter.id) + 1} (${activeCoverAfter.isPublic ? "Pública" : "Privada"})`}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {afterPhotos.map((photo, idx) => (
                    <SelectItem key={photo.id} value={photo.id}>
                      Después #{idx + 1} —{" "}
                      {photo.isPublic ? "Apta público" : "Privada"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <PhotoVisibilityBadge isPublic={activeCoverAfter.isPublic} />
            </div>
          </div>

          {!coversArePublic ? (
            <div className="space-y-2 rounded-md border border-[#FCD34D] bg-[#FEF3C7] p-2.5 text-xs text-[#92400E]">
              <div className="flex items-start gap-2">
                <WarningCircleIcon
                  size={16}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Al menos una foto de portada sigue <strong>Privada</strong>.
                  Puedes guardar como <strong>Borrador</strong> o autorizar
                  ambas fotos para publicar.
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 w-full border-[#D97706]/40 bg-white text-xs font-semibold text-[#92400E] hover:bg-[#FFFBEB] md:min-h-8"
                disabled={authorizingCovers}
                onClick={() => void handleAuthorizeBothCovers()}
              >
                <SparkleIcon size={14} aria-hidden="true" />
                {authorizingCovers
                  ? "Autorizando fotos..."
                  : "Marcar ambas portadas como Aptas para público"}
              </Button>
            </div>
          ) : null}
        </div>

        {/* Estado Borrador / Publicado */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Estado de publicación</Label>
          <div
            role="group"
            aria-label="Estado del Caso de Galería"
            className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-muted/60 p-1"
          >
            <button
              id="gal-status-draft"
              type="button"
              aria-pressed={status === "DRAFT"}
              disabled={savingGallery}
              onClick={() => {
                setStatus("DRAFT");
                setGalleryErrors((prev) => ({ ...prev, status: undefined }));
              }}
              className={cn(
                "min-h-11 rounded-md px-3 text-xs font-medium transition-colors md:min-h-9",
                status === "DRAFT"
                  ? "bg-card font-semibold text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Borrador
            </button>
            <button
              id="gal-status-published"
              type="button"
              aria-pressed={status === "PUBLISHED"}
              disabled={savingGallery}
              onClick={() => {
                setStatus("PUBLISHED");
                setGalleryErrors((prev) => ({ ...prev, status: undefined }));
              }}
              className={cn(
                "min-h-11 rounded-md px-3 text-xs font-medium transition-colors md:min-h-9",
                status === "PUBLISHED"
                  ? "bg-[#047857] font-semibold text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Publicado
            </button>
          </div>
          {galleryErrors.status ? (
            <p className="text-xs text-destructive">{galleryErrors.status}</p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border bg-muted/30 px-3 py-2.5 text-xs">
          <span>
            <span className="font-semibold text-foreground">
              Destacar en portada del Sitio Público
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              Muestra este caso en la vitrina principal de{" "}
              <span className="font-mono">supporttechnical.cl</span>.
            </span>
          </span>
          <Switch
            checked={isFeatured}
            onCheckedChange={setIsFeatured}
            disabled={savingGallery}
            aria-label="Destacar caso en portada"
          />
        </label>

        <Button
          type="submit"
          variant="default"
          className="min-h-11 w-full font-semibold md:min-h-9"
          disabled={savingGallery}
        >
          {savingGallery
            ? "Guardando..."
            : existingCase
              ? "Guardar Caso de Galería"
              : status === "PUBLISHED"
                ? "Publicar en Galería Pública"
                : "Crear borrador de Galería"}
        </Button>
      </form>
    </section>
  );
}
