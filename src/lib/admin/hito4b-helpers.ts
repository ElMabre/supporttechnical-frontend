import type {
  GalleryStatus,
  InventoryMovementType,
  PhotoStage,
} from "../domain/enums.ts";
import { parseSignedClpInput } from "./hito4a-helpers.ts";

export interface InventoryItemFormErrors {
  name?: string;
  category?: string;
  stockQuantity?: string;
  unitCostClp?: string;
  referencePriceClp?: string;
}

export function validateInventoryItemForm(input: {
  name: string;
  category: string;
  stockQuantityText: string;
  unitCostText: string;
  referencePriceText: string;
  isEditing: boolean;
}): InventoryItemFormErrors {
  const errors: InventoryItemFormErrors = {};

  if (!input.name.trim()) {
    errors.name = "El nombre del ítem es obligatorio.";
  }

  if (!input.category.trim()) {
    errors.category = "La categoría es obligatoria.";
  }

  if (!input.isEditing) {
    const parsedStock = parseSignedClpInput(input.stockQuantityText);
    if (parsedStock === null) {
      errors.stockQuantity = "Ingresa el stock inicial (puede ser 0).";
    } else if (parsedStock < 0) {
      errors.stockQuantity = "El stock inicial no puede ser negativo.";
    }
  }

  const parsedCost = parseSignedClpInput(input.unitCostText);
  if (parsedCost === null) {
    errors.unitCostClp = "Ingresa el costo unitario en CLP.";
  } else if (parsedCost < 0) {
    errors.unitCostClp = "El costo unitario no puede ser negativo.";
  }

  const parsedPrice = parseSignedClpInput(input.referencePriceText);
  if (parsedPrice === null) {
    errors.referencePriceClp = "Ingresa el precio referencial en CLP.";
  } else if (parsedPrice < 0) {
    errors.referencePriceClp = "El precio referencial no puede ser negativo.";
  }

  return errors;
}

export type ManualMovementType = Extract<
  InventoryMovementType,
  "IN" | "OUT_WORKSHOP" | "ADJUSTMENT"
>;

export interface MovementPreview {
  delta: number | null;
  resultingStock: number | null;
}

export function computeMovementPreview(input: {
  currentStock: number;
  movementType: ManualMovementType;
  rawQuantity: string;
}): MovementPreview {
  const parsed = parseSignedClpInput(input.rawQuantity);
  if (parsed === null) {
    return { delta: null, resultingStock: null };
  }

  const delta =
    input.movementType === "IN"
      ? Math.abs(parsed)
      : input.movementType === "OUT_WORKSHOP"
        ? -Math.abs(parsed)
        : parsed;

  return {
    delta,
    resultingStock: input.currentStock + delta,
  };
}

export interface InventoryMovementFormErrors {
  quantity?: string;
}

export function validateInventoryMovementForm(input: {
  currentStock: number;
  movementType: ManualMovementType;
  rawQuantity: string;
}): InventoryMovementFormErrors {
  const errors: InventoryMovementFormErrors = {};
  const trimmed = input.rawQuantity.trim();

  if (!trimmed) {
    errors.quantity = "Ingresa una cantidad entera distinta de cero.";
    return errors;
  }

  const parsed = parseSignedClpInput(trimmed);
  if (parsed === null || parsed === 0) {
    errors.quantity = "La cantidad debe ser un número entero distinto de cero.";
    return errors;
  }

  if (
    (input.movementType === "IN" || input.movementType === "OUT_WORKSHOP") &&
    parsed < 0
  ) {
    errors.quantity =
      "Ingresa una cantidad positiva; el sentido lo define el tipo de movimiento.";
    return errors;
  }

  const { resultingStock } = computeMovementPreview(input);
  if (resultingStock !== null && resultingStock < 0) {
    errors.quantity = `El stock no puede quedar negativo (quedaría en ${resultingStock}). Disponible: ${input.currentStock}.`;
  }

  return errors;
}

export function slugifyGalleryTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[°ºª]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export interface GalleryCaseFormErrors {
  publicTitle?: string;
  slug?: string;
  technicalSummary?: string;
  coverBeforePhotoId?: string;
  coverAfterPhotoId?: string;
  status?: string;
}

export function validateGalleryCaseForm(input: {
  publicTitle: string;
  slug: string;
  technicalSummary: string;
  coverBeforePhotoId: string;
  coverAfterPhotoId: string;
  beforePhotoIsPublic: boolean;
  afterPhotoIsPublic: boolean;
  status: GalleryStatus;
}): GalleryCaseFormErrors {
  const errors: GalleryCaseFormErrors = {};

  if (!input.publicTitle.trim()) {
    errors.publicTitle =
      "Ingresa un título público anonimizado (sin datos del cliente).";
  }

  const cleanSlug = slugifyGalleryTitle(input.slug || input.publicTitle);
  if (!cleanSlug) {
    errors.slug = "Ingresa un slug válido (solo letras, números y guiones).";
  }

  if (!input.technicalSummary.trim()) {
    errors.technicalSummary = "Ingresa un resumen técnico breve del trabajo.";
  }

  if (!input.coverBeforePhotoId) {
    errors.coverBeforePhotoId = "Selecciona la foto Antes de portada.";
  }

  if (!input.coverAfterPhotoId) {
    errors.coverAfterPhotoId = "Selecciona la foto Después de portada.";
  }

  if (
    input.status === "PUBLISHED" &&
    (!input.beforePhotoIsPublic || !input.afterPhotoIsPublic)
  ) {
    errors.status =
      "Para publicar en la galería pública, ambas fotos de portada deben estar marcadas como Aptas para público.";
  }

  return errors;
}

const ACCEPTED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "image/avif",
  "image/heic",
  "image/heif",
]);

const MAX_PHOTO_BYTES = 12 * 1024 * 1024; // 12 MB

export function validatePhotoUploadFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  const mime = file.type.toLowerCase();
  const hasImageExtension = /\.(jpe?g|png|webp|svg|avif|heic|heif)$/i.test(
    file.name
  );
  if (!ACCEPTED_IMAGE_MIMES.has(mime) && !mime.startsWith("image/") && !hasImageExtension) {
    return `"${file.name}" no es una imagen válida (usa JPG, PNG, WebP o SVG).`;
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `"${file.name}" supera el límite de 12 MB.`;
  }
  return null;
}

export interface MockPhotoPreset {
  id: string;
  stage: PhotoStage;
  label: string;
  url: string;
  caption: string;
}

export const MOCK_PHOTO_PRESETS: MockPhotoPreset[] = [
  {
    id: "preset-before-notebook",
    stage: "BEFORE",
    label: "Notebook con disipador saturado (Mock)",
    url: "/mock-media/before-notebook.svg",
    caption: "Recepción: disipador y ventiladores con polvo acumulado",
  },
  {
    id: "preset-after-notebook",
    stage: "AFTER",
    label: "Notebook limpio y pasta nueva (Mock)",
    url: "/mock-media/after-notebook.svg",
    caption: "Resultado: limpieza interna completa y recambio de pasta térmica",
  },
  {
    id: "preset-before-pc",
    stage: "BEFORE",
    label: "PC de escritorio con polvo y cables (Mock)",
    url: "/mock-media/before-pc.svg",
    caption: "Recepción: acumulación de polvo en gabinete y radiador",
  },
  {
    id: "preset-after-pc",
    stage: "AFTER",
    label: "PC limpio y ordenado (Mock)",
    url: "/mock-media/after-pc.svg",
    caption: "Resultado: flujo de aire optimizado y cableado ordenado",
  },
  {
    id: "preset-before-console",
    stage: "BEFORE",
    label: "Consola con ventilador sucio (Mock)",
    url: "/mock-media/before-console.svg",
    caption: "Recepción: ventilador y rejillas de consola saturadas",
  },
  {
    id: "preset-after-console",
    stage: "AFTER",
    label: "Consola limpia y silenciosa (Mock)",
    url: "/mock-media/after-console.svg",
    caption: "Resultado: ventilador limpio y temperaturas estables",
  },
];

export const DEFAULT_INVENTORY_CATEGORIES = [
  "Consumibles",
  "Almacenamiento",
  "Memoria RAM",
  "Cables y Adaptadores",
  "Refrigeración",
  "Repuestos Generales",
] as const;
