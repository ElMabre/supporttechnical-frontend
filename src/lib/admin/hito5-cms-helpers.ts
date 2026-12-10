import { parseSignedClpInput } from "./hito4a-helpers.ts";
import type {
  GalleryStatus,
  ProcessStepItem,
  PublicServiceDto,
  SocialLinkItem,
} from "../api/types.ts";

export function slugifyServiceName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[°ºª]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function parseServiceHighlightsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const line of raw.split(/\r?\n/)) {
    const cleaned = line.replace(/^[-•*]\s*/, "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 6) break;
  }

  return result;
}

const DEFAULT_HIGHLIGHTS_BY_SLUG: Record<string, readonly string[]> = {
  "mantencion-completa-notebook": [
    "Limpieza interna de ventiladores y disipadores",
    "Cambio de pasta térmica de alto rendimiento",
    "Verificación de temperaturas bajo carga",
  ],
  "mantencion-pc-escritorio-gamer": [
    "Limpieza integral de gabinete, fuente y CPU/GPU",
    "Renovación de pasta térmica de procesador",
    "Ordenamiento de cables y prueba térmica",
  ],
  "mantencion-consolas-ps5-xbox": [
    "Limpieza de turbina y ductos de ventilación",
    "Revisión de pasta térmica o metal líquido",
    "Reducción de ruido excesivo y apagados",
  ],
  "upgrade-ssd-y-ram": [
    "Instalación de SSD NVMe y memoria RAM",
    "Validación de compatibilidad de placa",
    "Migración o instalación limpia del sistema",
  ],
  "diagnostico-y-reparacion-hardware": [
    "Detección de fallas de encendido o pantalla azul",
    "Revisión de fuente, conectores y componentes",
    "Informe técnico claro con opciones en CLP",
  ],
  "reparacion-perifericos-y-controles": [
    "Corrección de drift en joysticks",
    "Cambio de switches en mouse mecánico",
    "Limpieza y mantención de teclados",
  ],
};

export function resolveServiceHighlights(
  service: Pick<PublicServiceDto, "slug" | "shortDescription" | "highlights">
): string[] {
  if (Array.isArray(service.highlights) && service.highlights.length > 0) {
    const cleaned = service.highlights
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .slice(0, 6);
    if (cleaned.length > 0) return cleaned;
  }

  const curated = DEFAULT_HIGHLIGHTS_BY_SLUG[service.slug];
  if (curated) {
    return [...curated];
  }

  const parsed = service.shortDescription
    .replace(/\.$/, "")
    .split(/,\s*|\s+y\s+|\.\s+/i)
    .map((part) => part.trim())
    .filter((part) => part.length >= 6)
    .slice(0, 3)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));

  return parsed.length > 0 ? parsed : [service.shortDescription];
}

function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return true;
  if (trimmed.startsWith("data:image/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidHttpUrl(value: string, requireHttps: boolean): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (requireHttps) return parsed.protocol === "https:";
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export interface ServiceFormInput {
  name: string;
  slug: string;
  shortDescription: string;
  referencePriceRaw: string;
  displayOrderRaw: string;
  imageUrl?: string;
}

export type ServiceFormErrors = Partial<
  Record<keyof ServiceFormInput, string>
>;

export function validateServiceForm(input: ServiceFormInput): ServiceFormErrors {
  const errors: ServiceFormErrors = {};

  const name = input.name.trim();
  if (!name) {
    errors.name = "Ingresa el nombre del servicio.";
  } else if (name.length > 140) {
    errors.name = "El nombre no puede superar los 140 caracteres.";
  }

  const effectiveSlug = slugifyServiceName(input.slug.trim() || name);
  if (!effectiveSlug) {
    errors.slug = "Ingresa un slug válido (letras, números y guiones).";
  } else if (effectiveSlug.length > 140) {
    errors.slug = "El slug no puede superar los 140 caracteres.";
  }

  const shortDesc = input.shortDescription.trim();
  if (!shortDesc) {
    errors.shortDescription = "Ingresa una descripción corta para la tarjeta.";
  } else if (shortDesc.length > 280) {
    errors.shortDescription =
      "La descripción corta no puede superar los 280 caracteres.";
  }

  const parsedPrice = parseSignedClpInput(input.referencePriceRaw);
  if (parsedPrice === null || parsedPrice < 0) {
    errors.referencePriceRaw =
      "Ingresa una tarifa referencial en CLP entero mayor o igual a 0.";
  }

  const parsedOrder = parseSignedClpInput(input.displayOrderRaw);
  if (parsedOrder === null || parsedOrder < 0) {
    errors.displayOrderRaw = "El orden debe ser un entero mayor o igual a 0.";
  }

  if (input.imageUrl && input.imageUrl.trim() && !isSafeImageUrl(input.imageUrl)) {
    errors.imageUrl =
      "La URL de imagen debe comenzar con /, https:// o http://.";
  }

  return errors;
}

export interface FaqItemFormInput {
  question: string;
  answer: string;
}

export type FaqItemFormErrors = Partial<Record<keyof FaqItemFormInput, string>>;

export function validateFaqItem(input: FaqItemFormInput): FaqItemFormErrors {
  const errors: FaqItemFormErrors = {};
  const question = input.question.trim();
  const answer = input.answer.trim();

  if (question.length < 5) {
    errors.question = "La pregunta debe tener al menos 5 caracteres.";
  } else if (question.length > 240) {
    errors.question = "La pregunta no puede superar los 240 caracteres.";
  }

  if (answer.length < 5) {
    errors.answer = "La respuesta debe tener al menos 5 caracteres.";
  } else if (answer.length > 1500) {
    errors.answer = "La respuesta no puede superar los 1.500 caracteres.";
  }

  return errors;
}

export function reorderListItem<T>(
  items: readonly T[],
  index: number,
  direction: "up" | "down"
): T[] {
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (
    index < 0 ||
    index >= items.length ||
    targetIndex < 0 ||
    targetIndex >= items.length
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy;
}

export interface SiteInfoFormInput {
  businessName: string;
  logoUrl: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  contactEmail: string;
  locationLabel: string;
  watermarkText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  aboutTitle: string;
  aboutBody: string;
  portfolioSectionEnabled: boolean;
  portfolioTitle: string;
  portfolioDescription: string;
  portfolioUrl: string;
  socialLinks: SocialLinkItem[];
  processSteps: ProcessStepItem[];
}

export type SiteInfoFormErrors = Partial<
  Record<keyof SiteInfoFormInput, string>
>;

export function validateSiteInfoForm(
  input: SiteInfoFormInput
): SiteInfoFormErrors {
  const errors: SiteInfoFormErrors = {};

  if (!input.businessName.trim()) {
    errors.businessName = "El nombre comercial es obligatorio.";
  } else if (input.businessName.trim().length > 120) {
    errors.businessName = "Máximo 120 caracteres.";
  }

  if (input.logoUrl.trim() && !isSafeImageUrl(input.logoUrl)) {
    errors.logoUrl = "Usa una ruta local (/brand/...) o URL https:// válida.";
  }

  const cleanWa = input.whatsappNumber.replace(/[^\d]/g, "");
  if (cleanWa.length < 8 || cleanWa.length > 15) {
    errors.whatsappNumber =
      "Ingresa un número de WhatsApp válido en formato internacional (ej. 56928334850).";
  }

  if (!input.whatsappDefaultMessage.trim()) {
    errors.whatsappDefaultMessage =
      "Ingresa el mensaje predeterminado para WhatsApp.";
  }

  const email = input.contactEmail.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.contactEmail = "Ingresa un correo electrónico público válido.";
  }

  if (input.locationLabel.trim().length > 160) {
    errors.locationLabel = "La ubicación no puede superar 160 caracteres.";
  }

  if (!input.watermarkText.trim()) {
    errors.watermarkText = "El texto de marca de agua es obligatorio.";
  } else if (input.watermarkText.trim().length > 80) {
    errors.watermarkText = "Máximo 80 caracteres.";
  }

  if (!input.heroTitle.trim()) {
    errors.heroTitle = "El título principal de portada es obligatorio.";
  }
  if (!input.heroSubtitle.trim()) {
    errors.heroSubtitle = "El subtítulo de portada es obligatorio.";
  }
  if (!input.heroCtaText.trim()) {
    errors.heroCtaText = "El texto del botón CTA es obligatorio.";
  }
  if (!input.aboutTitle.trim()) {
    errors.aboutTitle = "El título de respaldo técnico es obligatorio.";
  }
  if (!input.aboutBody.trim()) {
    errors.aboutBody = "La descripción del taller es obligatoria.";
  }

  const portfolioUrl = input.portfolioUrl.trim();
  if (input.portfolioSectionEnabled) {
    if (!portfolioUrl) {
      errors.portfolioUrl =
        "Ingresa la URL https:// de tu Portafolio de Desarrollo o desactiva el bloque.";
    } else if (!isValidHttpUrl(portfolioUrl, true)) {
      errors.portfolioUrl =
        "La URL del portafolio debe ser un enlace seguro https://.";
    }
  } else if (portfolioUrl && !isValidHttpUrl(portfolioUrl, true)) {
    errors.portfolioUrl =
      "La URL del portafolio debe comenzar con https://.";
  }

  const badSocial = input.socialLinks.find(
    (link) =>
      !link.label.trim() ||
      (link.isActive && !isValidHttpUrl(link.url, false)) ||
      (link.url.trim().length > 0 && !isValidHttpUrl(link.url, false))
  );
  if (badSocial) {
    errors.socialLinks =
      "Cada red social debe tener etiqueta y una URL válida (https://...).";
  }

  const badStep = input.processSteps.find(
    (step) => !step.title.trim() || !step.description.trim()
  );
  if (badStep) {
    errors.processSteps =
      "Todos los pasos de 'Cómo trabajamos' deben incluir título y descripción.";
  }

  return errors;
}

export interface GalleryCmsEditInput {
  publicTitle: string;
  slug: string;
  technicalSummary: string;
  displayOrderRaw: string;
  coverBeforePhotoId: string;
  coverAfterPhotoId: string;
  status: GalleryStatus;
  beforePhotoIsPublic: boolean;
  afterPhotoIsPublic: boolean;
}

export type GalleryCmsEditErrors = Partial<
  Record<
    | "publicTitle"
    | "slug"
    | "technicalSummary"
    | "displayOrderRaw"
    | "coverBeforePhotoId"
    | "coverAfterPhotoId"
    | "status",
    string
  >
>;

export function validateGalleryCmsEdit(
  input: GalleryCmsEditInput
): GalleryCmsEditErrors {
  const errors: GalleryCmsEditErrors = {};

  if (!input.publicTitle.trim()) {
    errors.publicTitle = "Ingresa un título público anonimizado.";
  } else if (input.publicTitle.trim().length > 160) {
    errors.publicTitle = "El título no puede superar 160 caracteres.";
  }

  const slug = slugifyServiceName(input.slug.trim() || input.publicTitle);
  if (!slug) {
    errors.slug = "Ingresa un slug válido.";
  } else if (slug.length > 160) {
    errors.slug = "El slug no puede superar 160 caracteres.";
  }

  if (!input.technicalSummary.trim()) {
    errors.technicalSummary = "Ingresa el resumen técnico del caso.";
  }

  const parsedOrder = parseSignedClpInput(input.displayOrderRaw);
  if (parsedOrder === null || parsedOrder < 0) {
    errors.displayOrderRaw = "El orden debe ser un entero mayor o igual a 0.";
  }

  if (!input.coverBeforePhotoId) {
    errors.coverBeforePhotoId = "Selecciona la foto de portada Antes.";
  }
  if (!input.coverAfterPhotoId) {
    errors.coverAfterPhotoId = "Selecciona la foto de portada Después.";
  }

  if (
    input.status === "PUBLISHED" &&
    (!input.beforePhotoIsPublic || !input.afterPhotoIsPublic)
  ) {
    errors.status =
      "Para publicar, ambas fotos de portada deben estar marcadas como Aptas para público en la orden origen.";
  }

  return errors;
}

export function formatCountEs(
  count: number,
  singular: string,
  plural: string
): string {
  const safe = Number.isFinite(count) ? Math.trunc(count) : 0;
  return `${safe} ${safe === 1 ? singular : plural}`;
}

export interface PaginatedResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  total: number;
}

export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number
): PaginatedResult<T> {
  const safeSize = Math.max(1, Math.trunc(pageSize));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);

  if (total === 0) {
    return {
      items: [],
      currentPage: 1,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
      total: 0,
    };
  }

  const offset = (currentPage - 1) * safeSize;
  const sliced = items.slice(offset, offset + safeSize);

  return {
    items: sliced,
    currentPage,
    totalPages,
    startIndex: offset + 1,
    endIndex: offset + sliced.length,
    total,
  };
}
