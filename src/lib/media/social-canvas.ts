"use client";

export type SocialAspectRatio = "1:1" | "4:5";

export interface ComparisonRenderOptions {
  beforeUrl: string;
  afterUrl: string;
  ratio: SocialAspectRatio;
  watermarkText?: string | null;
}

const DIMENSIONS: Record<SocialAspectRatio, { width: number; height: number }> = {
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
};

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:") && !src.startsWith("/")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("No se pudo cargar la imagen para el comparativo."));
    img.src = src;
  });
}

/**
 * Dibuja una imagen con comportamiento object-fit: cover dentro del rectángulo destino.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const sw = img.naturalWidth || img.width || 1200;
  const sh = img.naturalHeight || img.height || 900;
  const sourceRatio = sw / sh;
  const targetRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (sourceRatio > targetRatio) {
    cropW = sh * targetRatio;
    sx = (sw - cropW) / 2;
  } else {
    cropH = sw / targetRatio;
    sy = (sh - cropH) / 2;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStagePill(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  bgColor: string
): void {
  ctx.save();
  ctx.font = "700 28px Inter, system-ui, -apple-system, sans-serif";
  const metrics = ctx.measureText(label);
  const padX = 22;
  const pillW = Math.ceil(metrics.width + padX * 2);
  const pillH = 52;

  ctx.fillStyle = bgColor;
  drawRoundedRect(ctx, x, y, pillW, pillH, 10);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + padX, y + pillH / 2 + 1);
  ctx.restore();
}

function drawWatermarkBadge(
  ctx: CanvasRenderingContext2D,
  watermarkText: string,
  canvasWidth: number,
  canvasHeight: number
): void {
  const clean = watermarkText.trim();
  if (!clean) return;

  ctx.save();
  ctx.font = "600 26px 'Space Grotesk', Inter, system-ui, sans-serif";
  const textWidth = ctx.measureText(clean).width;
  const dotSize = 10;
  const padX = 24;
  const pillW = Math.ceil(textWidth + padX * 2 + dotSize + 14);
  const pillH = 52;
  const x = (canvasWidth - pillW) / 2;
  const y = canvasHeight - pillH - 28;

  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  drawRoundedRect(ctx, x, y, pillW, pillH, 999);
  ctx.fill();

  ctx.strokeStyle = "rgba(15, 128, 247, 0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Punto azul eléctrico de marca (#0F80F7)
  ctx.fillStyle = "#0F80F7";
  ctx.beginPath();
  ctx.arc(x + padX + dotSize / 2, y + pillH / 2, dotSize / 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#F8FAFC";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, x + padX + dotSize + 12, y + pillH / 2 + 1);
  ctx.restore();
}

/**
 * Renderiza en cliente (HTML5 Canvas) el comparativo Antes/Después listo para redes sociales:
 * - 1:1 (1080×1080): lado a lado (2 paneles de 540×1080)
 * - 4:5 (1080×1350): arriba/abajo (2 paneles de 1080×675)
 * Mantiene la misma geometría especificada para las transformaciones de Cloudinary en 03-arquitectura-y-api.md §4.3.
 */
export async function renderComparisonImageBlob(
  options: ComparisonRenderOptions
): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("El compositor Canvas solo está disponible en el navegador.");
  }

  const { width, height } = DIMENSIONS[options.ratio];
  const [beforeImg, afterImg] = await Promise.all([
    loadImageElement(options.beforeUrl),
    loadImageElement(options.afterUrl),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("No se pudo inicializar el contexto gráfico 2D.");
  }

  ctx.fillStyle = "#0F172A";
  ctx.fillRect(0, 0, width, height);

  if (options.ratio === "1:1") {
    const halfW = width / 2;
    drawImageCover(ctx, beforeImg, 0, 0, halfW, height);
    drawImageCover(ctx, afterImg, halfW, 0, halfW, height);

    // Separador vertical central limpio
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(halfW - 3, 0, 6, height);

    drawStagePill(ctx, "ANTES", 28, 28, "rgba(15, 23, 42, 0.94)");
    drawStagePill(ctx, "DESPUÉS", halfW + 28, 28, "rgba(6, 95, 70, 0.94)");
  } else {
    const halfH = height / 2;
    drawImageCover(ctx, beforeImg, 0, 0, width, halfH);
    drawImageCover(ctx, afterImg, 0, halfH, width, halfH);

    // Separador horizontal central limpio
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, halfH - 3, width, 6);

    drawStagePill(ctx, "ANTES", 28, 28, "rgba(15, 23, 42, 0.94)");
    drawStagePill(ctx, "DESPUÉS", 28, halfH + 28, "rgba(6, 95, 70, 0.94)");
  }

  if (options.watermarkText) {
    drawWatermarkBadge(ctx, options.watermarkText, width, height);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("No se pudo exportar la imagen PNG desde Canvas."));
          return;
        }
        resolve(blob);
      },
      "image/png",
      0.95
    );
  });
}

/**
 * Redimensiona/comprime una foto local del navegador a Data URL (máx. 1600px, JPEG/WebP)
 * para persistir en localStorage durante modo mock sin saturar la cuota y reportar dimensiones reales.
 */
export async function readBrowserImageFile(
  file: File,
  maxDimension = 1600
): Promise<{ dataUrl: string; width: number; height: number }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("No se pudo leer el archivo seleccionado."));
      }
    };
    reader.onerror = () =>
      reject(new Error("Error al leer el archivo local de imagen."));
    reader.readAsDataURL(file);
  });

  // Si es SVG o pequeño, devolver directamente tras leer dimensiones
  const img = await loadImageElement(rawDataUrl);
  const naturalWidth = img.naturalWidth || 1200;
  const naturalHeight = img.naturalHeight || 900;

  if (file.type === "image/svg+xml") {
    return { dataUrl: rawDataUrl, width: naturalWidth, height: naturalHeight };
  }

  const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
  const targetW = Math.max(1, Math.round(naturalWidth * scale));
  const targetH = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: rawDataUrl, width: naturalWidth, height: naturalHeight };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const compressed = canvas.toDataURL("image/jpeg", 0.84);
  return { dataUrl: compressed, width: targetW, height: targetH };
}
