import { strToU8, zipSync } from "fflate";
import type { PhotoStage } from "../domain/enums.ts";

export interface ZipEntryInput {
  orderCode: string;
  beforeBytes: Uint8Array;
  beforeExt: string;
  afterBytes: Uint8Array;
  afterExt: string;
  squareComparisonBytes: Uint8Array;
  squareExt?: string;
  portraitComparisonBytes: Uint8Array;
  portraitExt?: string;
  captionText: string;
}

export interface PhotoDownloadItem {
  id: string;
  stage: PhotoStage;
  secureUrl: string;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/gif": "gif",
};

function sanitizeSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeExtension(ext?: string | null): string {
  const clean = (ext ?? "")
    .trim()
    .replace(/^\.+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (clean === "jpeg") return "jpg";
  return clean || "jpg";
}

/**
 * Deduce extensión de archivo limpia desde MIME type, data URL o ruta/URL.
 */
export function inferFileExtension(
  urlOrPath: string,
  mimeType?: string | null
): string {
  const normalizedMime = mimeType?.split(";")[0]?.trim().toLowerCase();
  if (normalizedMime && MIME_TO_EXT[normalizedMime]) {
    return MIME_TO_EXT[normalizedMime];
  }

  const dataUrlMatch = /^data:([^;,]+)/i.exec(urlOrPath.trim());
  if (dataUrlMatch) {
    const dataMime = dataUrlMatch[1].toLowerCase();
    if (MIME_TO_EXT[dataMime]) {
      return MIME_TO_EXT[dataMime];
    }
  }

  const withoutQuery = urlOrPath.split(/[?#]/)[0] ?? "";
  const dotIdx = withoutQuery.lastIndexOf(".");
  if (dotIdx !== -1 && dotIdx > withoutQuery.lastIndexOf("/")) {
    const candidate = withoutQuery.slice(dotIdx + 1).toLowerCase();
    if (/^[a-z0-9]{2,5}$/.test(candidate)) {
      return sanitizeExtension(candidate);
    }
  }

  return "jpg";
}

/**
 * Construye nombre limpio y determinista para evidencias Antes/Después.
 * Ej: ST-2026-0014-antes-01.jpg
 */
export function buildPhotoFileName(
  orderCode: string,
  stage: PhotoStage,
  index: number,
  ext = "jpg"
): string {
  const safeCode = sanitizeSegment(orderCode) || "orden";
  const stageSlug = stage === "BEFORE" ? "antes" : "despues";
  const padded = String(Math.max(1, Math.trunc(index))).padStart(2, "0");
  const safeExt = sanitizeExtension(ext);
  return `${safeCode}-${stageSlug}-${padded}.${safeExt}`;
}

/**
 * Empaqueta múltiples entradas binarias en un archivo .zip válido directamente en memoria/navegador.
 * Usa level 0 (store) para imágenes ya comprimidas (JPG/PNG/WebP) y compresión rápida por defecto en texto.
 */
export function createZipArchive(
  entries: Record<string, Uint8Array>
): Uint8Array {
  return zipSync(entries, { level: 6 });
}

/**
 * Construye el mapa de entradas estándar del Paquete para Redes Sociales ({codigoOrden}-redes.zip).
 */
export function buildSocialPackZipEntries(
  input: ZipEntryInput
): Record<string, Uint8Array> {
  const safeCode = sanitizeSegment(input.orderCode) || "orden";
  const beforeExt = sanitizeExtension(input.beforeExt);
  const afterExt = sanitizeExtension(input.afterExt);
  const squareExt = sanitizeExtension(input.squareExt ?? "png");
  const portraitExt = sanitizeExtension(input.portraitExt ?? "png");

  return {
    [`${safeCode}-antes.${beforeExt}`]: input.beforeBytes,
    [`${safeCode}-despues.${afterExt}`]: input.afterBytes,
    [`${safeCode}-comparativo-1x1.${squareExt}`]: input.squareComparisonBytes,
    [`${safeCode}-comparativo-4x5.${portraitExt}`]: input.portraitComparisonBytes,
    "caption.txt": strToU8(input.captionText),
  };
}

/**
 * Dispara la descarga de un Blob en el navegador liberando el ObjectURL después del clic.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error("La descarga de archivos solo está disponible en el navegador.");
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Obtiene los bytes y tipo MIME de una URL de imagen (local, data URL, ObjectURL o Cloudinary CORS).
 */
export async function fetchImageBytes(
  url: string
): Promise<{ bytes: Uint8Array; mimeType: string | null }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`No se pudo descargar la imagen (${response.status}).`);
  }
  const blob = await response.blob();
  const buffer = await blob.arrayBuffer();
  return {
    bytes: new Uint8Array(buffer),
    mimeType: blob.type || response.headers.get("content-type"),
  };
}

/**
 * Descarga 1 fotografía directa (sin comprimir) o 2+ fotografías empaquetadas en un único .zip.
 */
export async function downloadOrderPhotos(
  orderCode: string,
  photos: PhotoDownloadItem[]
): Promise<{ mode: "single" | "zip"; filename: string }> {
  if (photos.length === 0) {
    throw new Error("Selecciona al menos una fotografía para descargar.");
  }

  if (photos.length === 1) {
    const single = photos[0];
    const { bytes, mimeType } = await fetchImageBytes(single.secureUrl);
    const ext = inferFileExtension(single.secureUrl, mimeType);
    const filename = buildPhotoFileName(orderCode, single.stage, 1, ext);
    const blob = new Blob([bytes as BlobPart], {
      type: mimeType || "application/octet-stream",
    });
    triggerBlobDownload(blob, filename);
    return { mode: "single", filename };
  }

  const stageCounters: Record<PhotoStage, number> = { BEFORE: 0, AFTER: 0 };
  const entries: Record<string, Uint8Array> = {};

  for (const photo of photos) {
    stageCounters[photo.stage] += 1;
    const { bytes, mimeType } = await fetchImageBytes(photo.secureUrl);
    const ext = inferFileExtension(photo.secureUrl, mimeType);
    const stageSlug = photo.stage === "BEFORE" ? "antes" : "despues";
    const padded = String(stageCounters[photo.stage]).padStart(2, "0");
    entries[`${stageSlug}-${padded}.${ext}`] = bytes;
  }

  const zipBytes = createZipArchive(entries);
  const safeCode = sanitizeSegment(orderCode) || "orden";
  const filename = `${safeCode}-fotos.zip`;
  const zipBlob = new Blob([zipBytes as BlobPart], { type: "application/zip" });
  triggerBlobDownload(zipBlob, filename);
  return { mode: "zip", filename };
}
