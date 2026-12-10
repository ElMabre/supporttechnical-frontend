import { calculateOrderFinancials } from "../formatters/clp.ts";
import {
  buildOrderWhatsappSummary,
  buildSocialCaption,
} from "../formatters/whatsapp.ts";
import { ACTIVE_ORDER_STATUSES } from "../domain/labels.ts";
import { createInitialMockDatabase } from "./mock-seed.ts";
import {
  ApiError,
  type AddOrderPartItemPayload,
  type AddOrderPhotoPayload,
  type AddOrderServiceItemPayload,
  type AdminGalleryCaseDto,
  type AdminServiceDto,
  type AdminUser,
  type Client,
  type ClientDetailDto,
  type ConvertReviewRequestPayload,
  type CreateClientPayload,
  type CreateEquipmentPayload,
  type CreateGalleryCasePayload,
  type CreateInventoryItemPayload,
  type CreateInventoryMovementPayload,
  type CreateOrderPayload,
  type CreateReviewRequestPayload,
  type CreateServicePayload,
  type DashboardSummaryDto,
  type Equipment,
  type EquipmentCategory,
  type GalleryCase,
  type GenerateSocialPackPayload,
  type InventoryItem,
  type InventoryMovement,
  type MediaSignResponse,
  type MockDatabaseState,
  type OrderListFilters,
  type OrderPhoto,
  type OrderStatus,
  type PhotoStage,
  type PublicGalleryCaseDto,
  type PublicGalleryPhotoDto,
  type PublicServiceDto,
  type PublicSiteSettingsDto,
  type ReviewRequest,
  type ReviewRequestFilters,
  type ServiceOrder,
  type ServiceOrderDetailDto,
  type ServiceOrderSummaryDto,
  type SiteSettings,
  type SocialPackResponse,
  type UpdateClientPayload,
  type UpdateEquipmentPayload,
  type UpdateGalleryCasePayload,
  type UpdateInventoryItemPayload,
  type UpdateOrderPayload,
  type UpdateOrderPhotoPayload,
  type UpdateOrderServiceItemPayload,
  type UpdateReviewRequestPayload,
  type UpdateServicePayload,
  type UpdateSiteSettingsPayload,
} from "./types.ts";

export const MOCK_STORAGE_KEY = "st_mock_db_v1";
export const MOCK_SYNC_EVENT = "st-mock-db-updated";

type StoreListener = () => void;

const listeners = new Set<StoreListener>();
let windowSyncBound = false;
let memoryDb: MockDatabaseState | null = null;
let idCounter = 1000;
let activeOverrideState: MockDatabaseState | null = null;

function emitToSubscribers(): void {
  for (const listener of [...listeners]) {
    listener();
  }
}

const handleGlobalCustomSync = () => {
  emitToSubscribers();
};

const handleGlobalStorageSync = (event: StorageEvent) => {
  if (event.key === MOCK_STORAGE_KEY) {
    memoryDb = null;
    emitToSubscribers();
  }
};

function bindGlobalWindowSync(): void {
  if (windowSyncBound || typeof window === "undefined") return;
  window.addEventListener(MOCK_SYNC_EVENT, handleGlobalCustomSync);
  window.addEventListener("storage", handleGlobalStorageSync);
  windowSyncBound = true;
}

function unbindGlobalWindowSync(): void {
  if (!windowSyncBound || typeof window === "undefined") return;
  window.removeEventListener(MOCK_SYNC_EVENT, handleGlobalCustomSync);
  window.removeEventListener("storage", handleGlobalStorageSync);
  windowSyncBound = false;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function nowIso(): string {
  return new Date().toISOString();
}

function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[°ºª]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function canUseBrowserStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readDb(): MockDatabaseState {
  if (activeOverrideState) {
    return activeOverrideState;
  }

  // En SSR siempre usamos datos deterministas del seed para evitar hydration mismatch.
  if (!canUseBrowserStorage()) {
    if (!memoryDb) {
      memoryDb = createInitialMockDatabase();
    }
    return memoryDb;
  }

  if (memoryDb) {
    return memoryDb;
  }

  try {
    const raw = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabaseState;
      if (parsed && parsed.siteSettings && Array.isArray(parsed.orders)) {
        if (
          parsed.siteSettings.locationLabel ===
          "Providencia, Santiago (Presencial y retiro a domicilio)"
        ) {
          parsed.siteSettings.locationLabel =
            "Santiago, Región Metropolitana (Presencial y retiro a domicilio)";
        }
        if (parsed.adminUser?.name === "Diego Morales") {
          parsed.adminUser.name = "Matías Guzmán";
        }
        memoryDb = parsed;
        return memoryDb;
      }
    }
  } catch {
    // Si localStorage está corrupto o bloqueado, caemos al seed inicial.
  }

  memoryDb = createInitialMockDatabase();
  return memoryDb;
}

function notifyListeners(): void {
  if (typeof window !== "undefined") {
    // Dispara el CustomEvent una única vez; el listener singleton de ventana notifica
    // exactamente una vez a todos los suscriptores registrados y a oyentes externos.
    window.dispatchEvent(new CustomEvent(MOCK_SYNC_EVENT));
    if (!windowSyncBound && listeners.size > 0) {
      emitToSubscribers();
    }
    return;
  }
  emitToSubscribers();
}

function persistDb(db: MockDatabaseState): void {
  if (activeOverrideState) {
    activeOverrideState = db;
    notifyListeners();
    return;
  }

  memoryDb = db;
  if (canUseBrowserStorage()) {
    try {
      window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignora quota exceeded en entornos privados restringidos.
    }
  }
  notifyListeners();
}

/**
 * Permite suscribirse a cambios del store mock (CMS ↔ Sitio Público en misma pestaña y entre pestañas)
 * usando un único par de listeners globales deduplicados (client-event-listeners).
 */
export function subscribeMockStore(listener: StoreListener): () => void {
  listeners.add(listener);
  bindGlobalWindowSync();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      unbindGlobalWindowSync();
    }
  };
}

/**
 * Reinicia el store en memoria y localStorage (usado en tests y botón dev).
 */
export function resetMockStore(): void {
  activeOverrideState = null;
  memoryDb = createInitialMockDatabase();
  idCounter = 1000;
  if (canUseBrowserStorage()) {
    try {
      window.localStorage.removeItem(MOCK_STORAGE_KEY);
    } catch {
      // noop
    }
  }
  notifyListeners();
}

/**
 * Inyecta un dataset alternativo en memoria (usado en Hito 5 break-ui solo en desarrollo).
 */
export function setMockDatasetOverride(state: MockDatabaseState | null): void {
  activeOverrideState = state ? clone(state) : null;
  notifyListeners();
}

/* ===========================
   Helpers internos de dominio
   =========================== */

function recalculateOrder(db: MockDatabaseState, order: ServiceOrder): void {
  const serviceItems = db.orderServiceItems.filter(
    (s) => s.serviceOrderId === order.id
  );
  const partItems = db.orderPartItems.filter(
    (p) => p.serviceOrderId === order.id
  );

  // Si al quitar líneas el abono supera el nuevo total, lo acotamos con seguridad.
  const tentativeTotal =
    serviceItems.reduce((acc, s) => acc + s.chargedPriceClp, 0) +
    partItems.reduce((acc, p) => acc + p.quantity * p.unitChargedClp, 0) +
    order.deliveryFeeClp;

  const safeDeposit = Math.min(order.depositPaidClp, tentativeTotal);

  const financials = calculateOrderFinancials({
    serviceItems,
    partItems,
    deliveryFeeClp: order.deliveryFeeClp,
    deliveryCostClp: order.deliveryCostClp,
    depositPaidClp: safeDeposit,
  });

  order.servicesTotalClp = financials.servicesTotalClp;
  order.partsChargedClp = financials.partsChargedClp;
  order.partsCostClp = financials.partsCostClp;
  order.totalChargedClp = financials.totalChargedClp;
  order.netProfitClp = financials.netProfitClp;
  order.depositPaidClp = financials.depositPaidClp;
  order.balanceDueClp = financials.balanceDueClp;
  order.paymentStatus = financials.paymentStatus;
  order.updatedAt = nowIso();
}

function toPublicService(service: AdminServiceDto): PublicServiceDto {
  return {
    id: service.id,
    slug: service.slug,
    name: service.name,
    category: service.category,
    shortDescription: service.shortDescription,
    fullDescription: service.fullDescription,
    highlights: service.highlights ? [...service.highlights] : undefined,
    showPublicPrice: service.showPublicPrice,
    publicPriceClp: service.showPublicPrice ? service.referencePriceClp : null,
    imageUrl: service.imageUrl,
    displayOrder: service.displayOrder,
    isFeatured: service.isFeatured,
  };
}

function toPublicPhoto(photo: OrderPhoto): PublicGalleryPhotoDto {
  return {
    id: photo.id,
    stage: photo.stage,
    secureUrl: photo.secureUrl,
    width: photo.width,
    height: photo.height,
    caption: photo.caption,
    isPublic: true,
    displayOrder: photo.displayOrder,
  };
}

function buildPublicGalleryCase(
  db: MockDatabaseState,
  galleryCase: GalleryCase
): PublicGalleryCaseDto | null {
  if (galleryCase.status !== "PUBLISHED") return null;

  const orderPhotos = db.orderPhotos
    .filter((p) => p.serviceOrderId === galleryCase.serviceOrderId && p.isPublic)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const coverBefore = orderPhotos.find(
    (p) => p.id === galleryCase.coverBeforePhotoId && p.stage === "BEFORE"
  );
  const coverAfter = orderPhotos.find(
    (p) => p.id === galleryCase.coverAfterPhotoId && p.stage === "AFTER"
  );

  if (!coverBefore || !coverAfter) return null;

  return {
    id: galleryCase.id,
    slug: galleryCase.slug,
    publicTitle: galleryCase.publicTitle,
    technicalSummary: galleryCase.technicalSummary,
    equipmentCategory: galleryCase.equipmentCategory,
    isFeatured: galleryCase.isFeatured,
    displayOrder: galleryCase.displayOrder,
    publishedAt: galleryCase.publishedAt,
    coverBeforePhoto: toPublicPhoto(coverBefore),
    coverAfterPhoto: toPublicPhoto(coverAfter),
    photos: orderPhotos.map(toPublicPhoto),
  };
}

function buildOrderSummary(
  db: MockDatabaseState,
  order: ServiceOrder
): ServiceOrderSummaryDto {
  const client = db.clients.find((c) => c.id === order.clientId);
  const equipment = db.equipments.find((e) => e.id === order.equipmentId);
  if (!client || !equipment) {
    throw new ApiError(500, "Inconsistencia interna: cliente o equipo no encontrado.");
  }
  const hasPublishedGalleryCase = db.galleryCases.some(
    (g) => g.serviceOrderId === order.id && g.status === "PUBLISHED"
  );
  return clone({
    ...order,
    client,
    equipment,
    hasPublishedGalleryCase,
  });
}

function buildOrderDetail(
  db: MockDatabaseState,
  order: ServiceOrder
): ServiceOrderDetailDto {
  const summary = buildOrderSummary(db, order);
  const serviceItems = db.orderServiceItems.filter(
    (s) => s.serviceOrderId === order.id
  );
  const partItems = db.orderPartItems.filter(
    (p) => p.serviceOrderId === order.id
  );
  const photos = db.orderPhotos
    .filter((p) => p.serviceOrderId === order.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const galleryCase =
    db.galleryCases.find((g) => g.serviceOrderId === order.id) ?? null;

  return clone({
    ...summary,
    serviceItems,
    partItems,
    photos,
    galleryCase,
  });
}

function assertPhotoNotPublishedCover(
  db: MockDatabaseState,
  photoId: string
): void {
  const blockingCase = db.galleryCases.find(
    (g) =>
      g.status === "PUBLISHED" &&
      (g.coverBeforePhotoId === photoId || g.coverAfterPhotoId === photoId)
  );
  if (blockingCase) {
    throw new ApiError(
      409,
      `Esta foto es portada del Caso de Galería publicado "${blockingCase.publicTitle}". Cambia la portada o pasa el caso a Borrador primero.`,
      "PHOTO_USED_IN_PUBLISHED_GALLERY"
    );
  }
}

/* ===========================
   API Mock Implementada (1:1 REST)
   =========================== */

export const mockApi = {
  public: {
    async getSiteSettings(): Promise<PublicSiteSettingsDto> {
      const { logoPublicId: _omit, ...publicSettings } = readDb().siteSettings;
      void _omit;
      return clone(publicSettings);
    },

    async getServices(
      category?: EquipmentCategory | "ALL"
    ): Promise<PublicServiceDto[]> {
      const db = readDb();
      return db.services
        .filter((s) => s.isActive && (!category || category === "ALL" || s.category === category))
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(toPublicService);
    },

    async getServiceBySlug(slug: string): Promise<PublicServiceDto> {
      const db = readDb();
      const service = db.services.find((s) => s.slug === slug && s.isActive);
      if (!service) {
        throw new ApiError(404, "Servicio no encontrado.");
      }
      return toPublicService(service);
    },

    async getGallery(
      category?: EquipmentCategory | "ALL"
    ): Promise<PublicGalleryCaseDto[]> {
      const db = readDb();
      return db.galleryCases
        .filter(
          (g) =>
            g.status === "PUBLISHED" &&
            (!category || category === "ALL" || g.equipmentCategory === category)
        )
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((g) => buildPublicGalleryCase(db, g))
        .filter((g): g is PublicGalleryCaseDto => g !== null);
    },

    async getGalleryBySlug(slug: string): Promise<PublicGalleryCaseDto> {
      const db = readDb();
      const found = db.galleryCases.find(
        (g) => g.slug === slug && g.status === "PUBLISHED"
      );
      if (!found) {
        throw new ApiError(404, "Caso de Galería no encontrado.");
      }
      const dto = buildPublicGalleryCase(db, found);
      if (!dto) {
        throw new ApiError(404, "Caso de Galería no disponible.");
      }
      return dto;
    },

    async createReviewRequest(
      payload: CreateReviewRequestPayload
    ): Promise<ReviewRequest> {
      if (payload.website && payload.website.trim().length > 0) {
        throw new ApiError(400, "Solicitud rechazada por verificación anti-spam.");
      }
      if (!payload.clientName.trim() || !payload.clientPhone.trim()) {
        throw new ApiError(400, "Nombre y teléfono de contacto son obligatorios.");
      }

      const db = readDb();
      const now = nowIso();
      const linkedService = payload.serviceId
        ? db.services.find((s) => s.id === payload.serviceId)
        : null;

      const created: ReviewRequest = {
        id: nextId("req"),
        clientName: payload.clientName.trim(),
        clientEmail: payload.clientEmail.trim(),
        clientPhone: payload.clientPhone.trim(),
        equipmentCategory: payload.equipmentCategory,
        deliveryMode: payload.deliveryMode,
        serviceAddress:
          payload.deliveryMode === "IN_PERSON"
            ? null
            : payload.serviceAddress?.trim() || null,
        serviceId: linkedService?.id ?? null,
        serviceName: linkedService?.name ?? null,
        problemDescription: payload.problemDescription.trim(),
        status: "NEW",
        emailNotificationSent: true,
        internalNotes: null,
        convertedOrderId: null,
        createdAt: now,
        updatedAt: now,
      };

      db.reviewRequests.unshift(created);
      persistDb(db);
      return clone(created);
    },
  },

  auth: {
    async login(email: string, password: string): Promise<AdminUser> {
      const db = readDb();
      if (
        email.trim().toLowerCase() !== db.adminUser.email.toLowerCase() ||
        password !== db.adminPassword
      ) {
        throw new ApiError(401, "Credenciales inválidas. Verifica tu correo y contraseña.");
      }
      return clone(db.adminUser);
    },

    async refresh(): Promise<AdminUser> {
      return clone(readDb().adminUser);
    },

    async logout(): Promise<{ ok: true }> {
      return { ok: true };
    },

    async me(): Promise<AdminUser> {
      return clone(readDb().adminUser);
    },

    async changePassword(
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: true }> {
      const db = readDb();
      if (currentPassword !== db.adminPassword) {
        throw new ApiError(400, "La contraseña actual no coincide.");
      }
      if (newPassword.length < 8) {
        throw new ApiError(
          400,
          "La nueva contraseña debe tener al menos 8 caracteres."
        );
      }
      db.adminPassword = newPassword;
      db.adminUser.updatedAt = nowIso();
      persistDb(db);
      return { ok: true };
    },
  },

  admin: {
    dashboard: {
      async getSummary(): Promise<DashboardSummaryDto> {
        const db = readDb();
        const activeOrders = db.orders.filter(
          (o) => !o.archivedAt && ACTIVE_ORDER_STATUSES.includes(o.status)
        );
        const activeOrdersByStatus: Partial<Record<OrderStatus, number>> = {};
        for (const order of activeOrders) {
          activeOrdersByStatus[order.status] =
            (activeOrdersByStatus[order.status] ?? 0) + 1;
        }

        const newRequests = db.reviewRequests.filter((r) => r.status === "NEW");
        const readyForPickupCount = activeOrders.filter(
          (o) => o.status === "READY_FOR_PICKUP"
        ).length;

        const nonCancelledOrders = db.orders.filter(
          (o) => !o.archivedAt && o.status !== "CANCELLED"
        );
        const currentMonthBilledClp = nonCancelledOrders.reduce(
          (acc, o) => acc + o.totalChargedClp,
          0
        );
        const currentMonthRevenueClp = nonCancelledOrders.reduce(
          (acc, o) => acc + o.depositPaidClp,
          0
        );
        const currentMonthPendingClp = nonCancelledOrders.reduce(
          (acc, o) => acc + o.balanceDueClp,
          0
        );
        const currentMonthNetProfitClp = nonCancelledOrders.reduce(
          (acc, o) => acc + o.netProfitClp,
          0
        );

        return clone({
          newReviewRequestsCount: newRequests.length,
          activeOrdersCount: activeOrders.length,
          activeOrdersByStatus,
          readyForPickupCount,
          currentMonthBilledClp,
          currentMonthRevenueClp,
          currentMonthPendingClp,
          currentMonthNetProfitClp,
          recentReviewRequests: newRequests.slice(0, 5),
          priorityActiveOrders: activeOrders
            .slice(0, 6)
            .map((o) => buildOrderSummary(db, o)),
        });
      },
    },

    siteSettings: {
      async get(): Promise<SiteSettings> {
        return clone(readDb().siteSettings);
      },

      async update(payload: UpdateSiteSettingsPayload): Promise<SiteSettings> {
        const db = readDb();
        db.siteSettings = {
          ...db.siteSettings,
          ...payload,
          updatedAt: nowIso(),
        };
        persistDb(db);
        return clone(db.siteSettings);
      },
    },

    services: {
      async list(): Promise<AdminServiceDto[]> {
        return clone(
          [...readDb().services].sort((a, b) => a.displayOrder - b.displayOrder)
        );
      },

      async create(payload: CreateServicePayload): Promise<AdminServiceDto> {
        const db = readDb();
        const now = nowIso();
        const slug = slugify(payload.slug?.trim() || payload.name);
        if (!slug) {
          throw new ApiError(400, "El slug del servicio es obligatorio.");
        }
        if (db.services.some((s) => s.slug === slug)) {
          throw new ApiError(409, `Ya existe un servicio con el slug "${slug}".`);
        }

        const sanitizedHighlights = Array.isArray(payload.highlights)
          ? payload.highlights
              .map((item) => item.trim())
              .filter((item) => item.length > 0)
              .slice(0, 6)
          : undefined;

        const created: AdminServiceDto = {
          id: nextId("srv"),
          slug,
          name: payload.name.trim(),
          category: payload.category,
          shortDescription: payload.shortDescription.trim(),
          fullDescription: payload.fullDescription?.trim() || null,
          highlights:
            sanitizedHighlights && sanitizedHighlights.length > 0
              ? sanitizedHighlights
              : undefined,
          referencePriceClp: Math.max(0, Math.trunc(payload.referencePriceClp)),
          showPublicPrice: payload.showPublicPrice ?? false,
          imageUrl: payload.imageUrl?.trim() || null,
          imagePublicId: null,
          displayOrder: payload.displayOrder ?? db.services.length + 1,
          isActive: payload.isActive ?? true,
          isFeatured: payload.isFeatured ?? false,
          createdAt: now,
          updatedAt: now,
        };
        db.services.push(created);
        persistDb(db);
        return clone(created);
      },

      async update(
        id: string,
        payload: UpdateServicePayload
      ): Promise<AdminServiceDto> {
        const db = readDb();
        const service = db.services.find((s) => s.id === id);
        if (!service) {
          throw new ApiError(404, "Servicio no encontrado.");
        }
        const nextSlug =
          payload.slug !== undefined ? slugify(payload.slug) : service.slug;
        if (!nextSlug) {
          throw new ApiError(400, "El slug del servicio es obligatorio.");
        }
        if (
          nextSlug !== service.slug &&
          db.services.some((s) => s.id !== id && s.slug === nextSlug)
        ) {
          throw new ApiError(409, "Ese slug ya está siendo utilizado.");
        }

        const nextHighlights =
          payload.highlights !== undefined
            ? payload.highlights
                .map((item) => item.trim())
                .filter((item) => item.length > 0)
                .slice(0, 6)
            : service.highlights;

        Object.assign(service, {
          ...payload,
          slug: nextSlug,
          name: payload.name !== undefined ? payload.name.trim() : service.name,
          shortDescription:
            payload.shortDescription !== undefined
              ? payload.shortDescription.trim()
              : service.shortDescription,
          fullDescription:
            payload.fullDescription !== undefined
              ? payload.fullDescription?.trim() || null
              : service.fullDescription,
          highlights:
            nextHighlights && nextHighlights.length > 0
              ? nextHighlights
              : undefined,
          imageUrl:
            payload.imageUrl !== undefined
              ? payload.imageUrl?.trim() || null
              : service.imageUrl,
          referencePriceClp:
            payload.referencePriceClp !== undefined
              ? Math.max(0, Math.trunc(payload.referencePriceClp))
              : service.referencePriceClp,
          updatedAt: nowIso(),
        });
        persistDb(db);
        return clone(service);
      },

      async remove(id: string): Promise<{ ok: true }> {
        const db = readDb();
        const idx = db.services.findIndex((s) => s.id === id);
        if (idx === -1) {
          throw new ApiError(404, "Servicio no encontrado.");
        }
        db.services.splice(idx, 1);
        persistDb(db);
        return { ok: true };
      },
    },

    reviewRequests: {
      async list(filters: ReviewRequestFilters = {}): Promise<ReviewRequest[]> {
        const db = readDb();
        const q = filters.query?.trim().toLowerCase();
        return clone(
          db.reviewRequests
            .map((req) => ({
              ...req,
              serviceName: req.serviceId
                ? db.services.find((s) => s.id === req.serviceId)?.name ?? null
                : null,
            }))
            .filter((req) => {
              if (
                filters.status &&
                filters.status !== "ALL" &&
                req.status !== filters.status
              ) {
                return false;
              }
              if (q) {
                const haystack = `${req.clientName} ${req.clientPhone} ${req.clientEmail} ${req.problemDescription}`.toLowerCase();
                return haystack.includes(q);
              }
              return true;
            })
        );
      },

      async update(
        id: string,
        payload: UpdateReviewRequestPayload
      ): Promise<ReviewRequest> {
        const db = readDb();
        const req = db.reviewRequests.find((r) => r.id === id);
        if (!req) {
          throw new ApiError(404, "Solicitud de Revisión no encontrada.");
        }
        if (payload.status !== undefined) req.status = payload.status;
        if (payload.internalNotes !== undefined) {
          req.internalNotes = payload.internalNotes;
        }
        req.updatedAt = nowIso();
        persistDb(db);
        return clone(req);
      },

      async convert(
        id: string,
        payload: ConvertReviewRequestPayload
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const req = db.reviewRequests.find((r) => r.id === id);
        if (!req) {
          throw new ApiError(404, "Solicitud de Revisión no encontrada.");
        }
        if (req.convertedOrderId || req.status === "CONVERTED") {
          throw new ApiError(
            409,
            "Esta solicitud ya fue convertida en una Orden de Servicio.",
            "REQUEST_ALREADY_CONVERTED"
          );
        }

        const now = nowIso();

        // Reutiliza cliente existente o crea uno nuevo
        let client = payload.existingClientId
          ? db.clients.find((c) => c.id === payload.existingClientId)
          : db.clients.find(
              (c) =>
                c.phone.replace(/[^\d]/g, "") ===
                  req.clientPhone.replace(/[^\d]/g, "") ||
                (c.email &&
                  c.email.toLowerCase() === req.clientEmail.toLowerCase())
            );

        if (!client) {
          client = {
            id: nextId("cli"),
            fullName: req.clientName,
            phone: req.clientPhone,
            email: req.clientEmail || null,
            notes: null,
            createdAt: now,
            updatedAt: now,
          };
          db.clients.push(client);
        }

        // Reutiliza equipo o crea uno nuevo
        let equipment = payload.existingEquipmentId
          ? db.equipments.find((e) => e.id === payload.existingEquipmentId)
          : undefined;

        if (!equipment) {
          equipment = {
            id: nextId("eq"),
            clientId: client.id,
            category: req.equipmentCategory,
            brand: payload.equipmentBrand.trim(),
            model: payload.equipmentModel.trim(),
            serialNumber: payload.equipmentSerialNumber?.trim() || null,
            notes: null,
            createdAt: now,
            updatedAt: now,
          };
          db.equipments.push(equipment);
        }

        const sequence = String(db.nextOrderSequence).padStart(4, "0");
        db.nextOrderSequence += 1;

        const order: ServiceOrder = {
          id: nextId("ord"),
          code: `ST-2026-${sequence}`,
          clientId: client.id,
          equipmentId: equipment.id,
          orderType: payload.orderType,
          deliveryMode: req.deliveryMode,
          serviceAddress: req.serviceAddress,
          status: "RECEIVED",
          reportedIssue: req.problemDescription,
          technicalDiagnosis: null,
          workPerformed: null,
          physicalCondition: null,
          receivedAccessories: null,
          warrantyDays: 30,
          estimatedDeliveryDate: null,
          deliveredAt: null,
          servicesTotalClp: 0,
          partsChargedClp: 0,
          partsCostClp: 0,
          deliveryFeeClp: 0,
          deliveryCostClp: 0,
          totalChargedClp: 0,
          netProfitClp: 0,
          depositPaidClp: 0,
          balanceDueClp: 0,
          paymentStatus: "PENDING",
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(order);

        if (req.serviceId) {
          const catalogService = db.services.find((s) => s.id === req.serviceId);
          if (catalogService) {
            db.orderServiceItems.push({
              id: nextId("osi"),
              serviceOrderId: order.id,
              serviceId: catalogService.id,
              serviceNameSnapshot: catalogService.name,
              referencePriceClp: catalogService.referencePriceClp,
              chargedPriceClp: catalogService.referencePriceClp,
              notes: null,
              createdAt: now,
            });
            recalculateOrder(db, order);
          }
        }

        req.status = "CONVERTED";
        req.convertedOrderId = order.id;
        req.updatedAt = now;

        persistDb(db);
        return buildOrderDetail(db, order);
      },
    },

    clients: {
      async list(query?: string): Promise<Client[]> {
        const db = readDb();
        const q = query?.trim().toLowerCase();
        return clone(
          db.clients.filter((c) => {
            if (!q) return true;
            const clientHaystack = `${c.fullName} ${c.phone} ${c.email ?? ""}`.toLowerCase();
            if (clientHaystack.includes(q)) return true;
            const eqHaystack = db.equipments
              .filter((e) => e.clientId === c.id)
              .map((e) => `${e.brand} ${e.model} ${e.serialNumber ?? ""}`)
              .join(" ")
              .toLowerCase();
            return eqHaystack.includes(q);
          })
        );
      },

      async getById(id: string): Promise<ClientDetailDto> {
        const db = readDb();
        const client = db.clients.find((c) => c.id === id);
        if (!client) {
          throw new ApiError(404, "Cliente no encontrado.");
        }
        const equipments = db.equipments.filter((e) => e.clientId === id);
        const orders = db.orders
          .filter((o) => o.clientId === id)
          .map((o) => buildOrderSummary(db, o));
        return clone({ ...client, equipments, orders });
      },

      async create(payload: CreateClientPayload): Promise<Client> {
        const db = readDb();
        const now = nowIso();
        const created: Client = {
          id: nextId("cli"),
          fullName: payload.fullName.trim(),
          phone: payload.phone.trim(),
          email: payload.email?.trim() || null,
          notes: payload.notes?.trim() || null,
          createdAt: now,
          updatedAt: now,
        };
        db.clients.unshift(created);
        persistDb(db);
        return clone(created);
      },

      async update(id: string, payload: UpdateClientPayload): Promise<Client> {
        const db = readDb();
        const client = db.clients.find((c) => c.id === id);
        if (!client) {
          throw new ApiError(404, "Cliente no encontrado.");
        }
        Object.assign(client, {
          ...payload,
          updatedAt: nowIso(),
        });
        persistDb(db);
        return clone(client);
      },
    },

    equipments: {
      async create(payload: CreateEquipmentPayload): Promise<Equipment> {
        const db = readDb();
        const now = nowIso();
        const created: Equipment = {
          id: nextId("eq"),
          clientId: payload.clientId,
          category: payload.category,
          brand: payload.brand.trim(),
          model: payload.model.trim(),
          serialNumber: payload.serialNumber?.trim() || null,
          notes: payload.notes?.trim() || null,
          createdAt: now,
          updatedAt: now,
        };
        db.equipments.push(created);
        persistDb(db);
        return clone(created);
      },

      async update(
        id: string,
        payload: UpdateEquipmentPayload
      ): Promise<Equipment> {
        const db = readDb();
        const eq = db.equipments.find((e) => e.id === id);
        if (!eq) {
          throw new ApiError(404, "Equipo no encontrado.");
        }
        Object.assign(eq, { ...payload, updatedAt: nowIso() });
        persistDb(db);
        return clone(eq);
      },
    },

    orders: {
      async list(
        filters: OrderListFilters = {}
      ): Promise<ServiceOrderSummaryDto[]> {
        const db = readDb();
        const q = filters.query?.trim().toLowerCase();
        return db.orders
          .filter((order) => {
            if (!filters.includeArchived && order.archivedAt) return false;
            if (
              filters.status &&
              filters.status !== "ALL" &&
              order.status !== filters.status
            ) {
              return false;
            }
            if (
              filters.orderType &&
              filters.orderType !== "ALL" &&
              order.orderType !== filters.orderType
            ) {
              return false;
            }
            if (q) {
              const client = db.clients.find((c) => c.id === order.clientId);
              const eq = db.equipments.find((e) => e.id === order.equipmentId);
              const hay = `${order.code} ${client?.fullName ?? ""} ${client?.phone ?? ""} ${eq?.brand ?? ""} ${eq?.model ?? ""}`.toLowerCase();
              return hay.includes(q);
            }
            return true;
          })
          .map((o) => buildOrderSummary(db, o));
      },

      async getById(id: string): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === id);
        if (!order) {
          throw new ApiError(404, "Orden de Servicio no encontrada.");
        }
        return buildOrderDetail(db, order);
      },

      async create(payload: CreateOrderPayload): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const now = nowIso();
        const sequence = String(db.nextOrderSequence).padStart(4, "0");
        db.nextOrderSequence += 1;

        const order: ServiceOrder = {
          id: nextId("ord"),
          code: `ST-2026-${sequence}`,
          clientId: payload.clientId,
          equipmentId: payload.equipmentId,
          orderType: payload.orderType,
          deliveryMode: payload.deliveryMode ?? "IN_PERSON",
          serviceAddress: payload.serviceAddress?.trim() || null,
          status: "RECEIVED",
          reportedIssue: payload.reportedIssue.trim(),
          technicalDiagnosis: null,
          workPerformed: null,
          physicalCondition: payload.physicalCondition?.trim() || null,
          receivedAccessories: payload.receivedAccessories?.trim() || null,
          warrantyDays: payload.warrantyDays ?? 30,
          estimatedDeliveryDate: payload.estimatedDeliveryDate ?? null,
          deliveredAt: null,
          servicesTotalClp: 0,
          partsChargedClp: 0,
          partsCostClp: 0,
          deliveryFeeClp: 0,
          deliveryCostClp: 0,
          totalChargedClp: 0,
          netProfitClp: 0,
          depositPaidClp: 0,
          balanceDueClp: 0,
          paymentStatus: "PENDING",
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async update(
        id: string,
        payload: UpdateOrderPayload
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === id);
        if (!order) {
          throw new ApiError(404, "Orden de Servicio no encontrada.");
        }

        const previousStatus = order.status;
        const { nonRecoverablePartIds = [], ...rest } = payload;

        if (
          previousStatus === "CANCELLED" &&
          rest.status !== undefined &&
          rest.status !== "CANCELLED"
        ) {
          throw new ApiError(
            409,
            "Una orden Cancelada / No Reparada es terminal y no puede reabrirse para proteger la integridad del inventario.",
            "ORDER_CANCELLED_TERMINAL"
          );
        }

        // Validar abono antes de mutar
        if (rest.depositPaidClp !== undefined) {
          const nextDeliveryFee = rest.deliveryFeeClp ?? order.deliveryFeeClp;
          const nextTotal =
            order.servicesTotalClp + order.partsChargedClp + nextDeliveryFee;
          if (rest.depositPaidClp < 0 || rest.depositPaidClp > nextTotal) {
            throw new ApiError(
              400,
              "El monto abonado no puede ser negativo ni superar el total cobrado."
            );
          }
        }

        Object.assign(order, rest);

        if (order.status === "DELIVERED" && !order.deliveredAt) {
          order.deliveredAt = nowIso();
        }

        // Si pasa a CANCELLED, reintegrar ítems de inventario salvo los marcados nonRecoverable
        if (previousStatus !== "CANCELLED" && order.status === "CANCELLED") {
          const nonRecSet = new Set(nonRecoverablePartIds);
          const inventoryParts = db.orderPartItems.filter(
            (p) =>
              p.serviceOrderId === order.id &&
              p.sourceType === "INVENTORY" &&
              p.inventoryItemId
          );

          for (const part of inventoryParts) {
            if (nonRecSet.has(part.id)) {
              part.nonRecoverable = true;
              continue;
            }
            const invItem = db.inventoryItems.find(
              (i) => i.id === part.inventoryItemId
            );
            if (invItem) {
              invItem.stockQuantity += part.quantity;
              invItem.updatedAt = nowIso();
              db.inventoryMovements.unshift({
                id: nextId("mov"),
                inventoryItemId: invItem.id,
                serviceOrderId: order.id,
                orderCode: order.code,
                orderPartItemId: part.id,
                movementType: "RETURN",
                quantityDelta: part.quantity,
                stockAfter: invItem.stockQuantity,
                reason: `Reintegro automático por cancelación de orden ${order.code}`,
                createdAt: nowIso(),
              });
            }
          }
        }

        recalculateOrder(db, order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async archive(id: string): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === id);
        if (!order) {
          throw new ApiError(404, "Orden de Servicio no encontrada.");
        }
        order.archivedAt = order.archivedAt ? null : nowIso();
        order.updatedAt = nowIso();
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async getWhatsappSummary(id: string): Promise<{ text: string }> {
        const detail = await mockApi.admin.orders.getById(id);
        const text = buildOrderWhatsappSummary({
          clientName: detail.client.fullName,
          orderCode: detail.code,
          equipmentBrand: detail.equipment.brand,
          equipmentModel: detail.equipment.model,
          equipmentCategory: detail.equipment.category,
          status: detail.status,
          services: detail.serviceItems.map((s) => ({
            name: s.serviceNameSnapshot,
            chargedPriceClp: s.chargedPriceClp,
          })),
          parts: detail.partItems.map((p) => ({
            name: p.partNameSnapshot,
            quantity: p.quantity,
            subtotalClp: p.quantity * p.unitChargedClp,
          })),
          deliveryFeeClp: detail.deliveryFeeClp,
          totalChargedClp: detail.totalChargedClp,
          depositPaidClp: detail.depositPaidClp,
          balanceDueClp: detail.balanceDueClp,
          warrantyDays: detail.warrantyDays,
        });
        return { text };
      },

      async addServiceItem(
        orderId: string,
        payload: AddOrderServiceItemPayload
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new ApiError(404, "Orden no encontrada.");
        if (order.status === "CANCELLED") {
          throw new ApiError(
            409,
            "No se pueden agregar servicios a una orden Cancelada / No Reparada.",
            "ORDER_CANCELLED_TERMINAL"
          );
        }

        db.orderServiceItems.push({
          id: nextId("osi"),
          serviceOrderId: orderId,
          serviceId: payload.serviceId ?? null,
          serviceNameSnapshot: payload.serviceNameSnapshot.trim(),
          referencePriceClp:
            payload.referencePriceClp !== undefined
              ? payload.referencePriceClp
              : null,
          chargedPriceClp: Math.max(0, Math.trunc(payload.chargedPriceClp)),
          notes: payload.notes?.trim() || null,
          createdAt: nowIso(),
        });

        recalculateOrder(db, order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async updateServiceItem(
        orderId: string,
        itemId: string,
        payload: UpdateOrderServiceItemPayload
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === orderId);
        const item = db.orderServiceItems.find(
          (s) => s.id === itemId && s.serviceOrderId === orderId
        );
        if (!order || !item) {
          throw new ApiError(404, "Línea de servicio no encontrada.");
        }

        if (payload.serviceNameSnapshot !== undefined) {
          item.serviceNameSnapshot = payload.serviceNameSnapshot.trim();
        }
        if (payload.chargedPriceClp !== undefined) {
          item.chargedPriceClp = Math.max(0, Math.trunc(payload.chargedPriceClp));
        }
        if (payload.notes !== undefined) {
          item.notes = payload.notes?.trim() || null;
        }

        recalculateOrder(db, order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async removeServiceItem(
        orderId: string,
        itemId: string
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === orderId);
        const idx = db.orderServiceItems.findIndex(
          (s) => s.id === itemId && s.serviceOrderId === orderId
        );
        if (!order || idx === -1) {
          throw new ApiError(404, "Línea de servicio no encontrada.");
        }

        db.orderServiceItems.splice(idx, 1);
        recalculateOrder(db, order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async addPartItem(
        orderId: string,
        payload: AddOrderPartItemPayload
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new ApiError(404, "Orden no encontrada.");
        if (order.status === "CANCELLED") {
          throw new ApiError(
            409,
            "No se pueden agregar repuestos a una orden Cancelada / No Reparada.",
            "ORDER_CANCELLED_TERMINAL"
          );
        }

        if (!Number.isFinite(payload.quantity)) {
          throw new ApiError(400, "La cantidad debe ser un número entero válido.");
        }
        const qty = Math.trunc(payload.quantity);
        if (qty <= 0) {
          throw new ApiError(400, "La cantidad debe ser mayor a cero.");
        }
        if (
          !Number.isFinite(payload.unitChargedClp) ||
          payload.unitChargedClp < 0
        ) {
          throw new ApiError(
            400,
            "El precio cobrado unitario debe ser un entero CLP mayor o igual a cero."
          );
        }
        if (
          payload.unitCostClp !== undefined &&
          (!Number.isFinite(payload.unitCostClp) || payload.unitCostClp < 0)
        ) {
          throw new ApiError(
            400,
            "El costo unitario debe ser un entero CLP mayor o igual a cero."
          );
        }

        const now = nowIso();

        if (payload.sourceType === "INVENTORY") {
          const invItem = db.inventoryItems.find(
            (i) => i.id === payload.inventoryItemId
          );
          if (!invItem) {
            throw new ApiError(404, "Ítem de Inventario no encontrado.");
          }
          if (qty > invItem.stockQuantity) {
            throw new ApiError(
              400,
              `Stock insuficiente para "${invItem.name}". Disponible: ${invItem.stockQuantity}.`,
              "INSUFFICIENT_STOCK"
            );
          }

          invItem.stockQuantity -= qty;
          invItem.updatedAt = now;

          const partId = nextId("opi");
          db.orderPartItems.push({
            id: partId,
            serviceOrderId: orderId,
            sourceType: "INVENTORY",
            inventoryItemId: invItem.id,
            partNameSnapshot: payload.partNameSnapshot?.trim() || invItem.name,
            quantity: qty,
            unitCostClp: invItem.unitCostClp,
            unitChargedClp: Math.max(0, Math.trunc(payload.unitChargedClp)),
            nonRecoverable: false,
            createdAt: now,
          });

          db.inventoryMovements.unshift({
            id: nextId("mov"),
            inventoryItemId: invItem.id,
            serviceOrderId: orderId,
            orderCode: order.code,
            orderPartItemId: partId,
            movementType: "OUT_ORDER",
            quantityDelta: -qty,
            stockAfter: invItem.stockQuantity,
            reason: `Salida por orden ${order.code}`,
            createdAt: now,
          });
        } else {
          if (!payload.partNameSnapshot?.trim()) {
            throw new ApiError(
              400,
              "El nombre del Repuesto Bajo Pedido es obligatorio."
            );
          }
          db.orderPartItems.push({
            id: nextId("opi"),
            serviceOrderId: orderId,
            sourceType: "CUSTOM_ORDER",
            inventoryItemId: null,
            partNameSnapshot: payload.partNameSnapshot.trim(),
            quantity: qty,
            unitCostClp: Math.max(0, Math.trunc(payload.unitCostClp ?? 0)),
            unitChargedClp: Math.max(0, Math.trunc(payload.unitChargedClp)),
            nonRecoverable: false,
            createdAt: now,
          });
        }

        recalculateOrder(db, order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async removePartItem(
        orderId: string,
        partId: string,
        options: { nonRecoverable?: boolean } = {}
      ): Promise<ServiceOrderDetailDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === orderId);
        const idx = db.orderPartItems.findIndex(
          (p) => p.id === partId && p.serviceOrderId === orderId
        );
        if (!order || idx === -1) {
          throw new ApiError(404, "Repuesto no encontrado en la orden.");
        }
        if (order.status === "CANCELLED") {
          throw new ApiError(
            409,
            "No se pueden retirar repuestos de una orden ya cancelada (el reintegro de inventario ya fue procesado).",
            "ORDER_CANCELLED_TERMINAL"
          );
        }

        const [removed] = db.orderPartItems.splice(idx, 1);
        if (
          removed.sourceType === "INVENTORY" &&
          removed.inventoryItemId &&
          !options.nonRecoverable
        ) {
          const invItem = db.inventoryItems.find(
            (i) => i.id === removed.inventoryItemId
          );
          if (invItem) {
            invItem.stockQuantity += removed.quantity;
            invItem.updatedAt = nowIso();
            db.inventoryMovements.unshift({
              id: nextId("mov"),
              inventoryItemId: invItem.id,
              serviceOrderId: orderId,
              orderCode: order.code,
              orderPartItemId: removed.id,
              movementType: "RETURN",
              quantityDelta: removed.quantity,
              stockAfter: invItem.stockQuantity,
              reason: `Reintegro al retirar repuesto de orden ${order.code}`,
              createdAt: nowIso(),
            });
          }
        }

        recalculateOrder(db, order);
        persistDb(db);
        return buildOrderDetail(db, order);
      },

      async addPhoto(
        orderId: string,
        payload: AddOrderPhotoPayload
      ): Promise<OrderPhoto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new ApiError(404, "Orden no encontrada.");

        const existingStageCount = db.orderPhotos.filter(
          (p) => p.serviceOrderId === orderId && p.stage === payload.stage
        ).length;

        const created: OrderPhoto = {
          id: nextId("ph"),
          serviceOrderId: orderId,
          stage: payload.stage,
          cloudinaryPublicId: payload.cloudinaryPublicId,
          secureUrl: payload.secureUrl,
          width: payload.width,
          height: payload.height,
          caption: payload.caption?.trim() || null,
          isPublic: payload.isPublic ?? false,
          displayOrder: existingStageCount + 1,
          createdAt: nowIso(),
        };
        db.orderPhotos.push(created);
        persistDb(db);
        return clone(created);
      },

      async updatePhoto(
        orderId: string,
        photoId: string,
        payload: UpdateOrderPhotoPayload
      ): Promise<OrderPhoto> {
        const db = readDb();
        const photo = db.orderPhotos.find(
          (p) => p.id === photoId && p.serviceOrderId === orderId
        );
        if (!photo) throw new ApiError(404, "Fotografía no encontrada.");

        if (payload.isPublic === false && photo.isPublic) {
          assertPhotoNotPublishedCover(db, photo.id);
        }

        if (payload.caption !== undefined) photo.caption = payload.caption;
        if (payload.isPublic !== undefined) photo.isPublic = payload.isPublic;
        if (payload.displayOrder !== undefined) {
          photo.displayOrder = payload.displayOrder;
        }
        persistDb(db);
        return clone(photo);
      },

      async removePhoto(
        orderId: string,
        photoId: string
      ): Promise<{ ok: true }> {
        const db = readDb();
        const idx = db.orderPhotos.findIndex(
          (p) => p.id === photoId && p.serviceOrderId === orderId
        );
        if (idx === -1) throw new ApiError(404, "Fotografía no encontrada.");

        assertPhotoNotPublishedCover(db, photoId);
        const [removed] = db.orderPhotos.splice(idx, 1);

        // Si un Caso de Galería en BORRADOR referenciaba esta foto, reasigna otra de la misma etapa o limpia el ID
        const draftCase = db.galleryCases.find(
          (g) =>
            g.serviceOrderId === orderId &&
            g.status === "DRAFT" &&
            (g.coverBeforePhotoId === photoId || g.coverAfterPhotoId === photoId)
        );
        if (draftCase) {
          const fallback = db.orderPhotos.find(
            (p) => p.serviceOrderId === orderId && p.stage === removed.stage
          );
          if (draftCase.coverBeforePhotoId === photoId) {
            draftCase.coverBeforePhotoId = fallback?.id ?? "";
          }
          if (draftCase.coverAfterPhotoId === photoId) {
            draftCase.coverAfterPhotoId = fallback?.id ?? "";
          }
          draftCase.updatedAt = nowIso();
        }

        persistDb(db);
        return { ok: true };
      },

      async generateSocialPack(
        orderId: string,
        payload: GenerateSocialPackPayload
      ): Promise<SocialPackResponse> {
        const db = readDb();
        const detail = await mockApi.admin.orders.getById(orderId);
        const beforePhoto = detail.photos.find(
          (p) => p.id === payload.beforePhotoId && p.stage === "BEFORE"
        );
        const afterPhoto = detail.photos.find(
          (p) => p.id === payload.afterPhotoId && p.stage === "AFTER"
        );
        if (!beforePhoto || !afterPhoto) {
          throw new ApiError(
            400,
            "Debes seleccionar una foto Antes y una foto Después válidas."
          );
        }

        const suggestedCaption = buildSocialCaption({
          equipmentCategory: detail.equipment.category,
          equipmentBrand: detail.equipment.brand,
          equipmentModel: detail.equipment.model,
          workSummary:
            detail.workPerformed ||
            detail.technicalDiagnosis ||
            detail.reportedIssue,
        });

        return {
          orderCode: detail.code,
          beforeUrl: beforePhoto.secureUrl,
          afterUrl: afterPhoto.secureUrl,
          squareComparisonUrl: afterPhoto.secureUrl,
          portraitComparisonUrl: afterPhoto.secureUrl,
          watermarkText: payload.includeWatermark
            ? db.siteSettings.watermarkText
            : null,
          suggestedCaption,
        };
      },
    },

    inventory: {
      async list(query?: string): Promise<InventoryItem[]> {
        const db = readDb();
        const q = query
          ?.normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim()
          .toLowerCase();
        return clone(
          db.inventoryItems.filter((item) => {
            if (!q) return true;
            const hay = `${item.sku ?? ""} ${item.name} ${item.category} ${item.description ?? ""}`
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase();
            return hay.includes(q);
          })
        );
      },

      async create(
        payload: CreateInventoryItemPayload
      ): Promise<InventoryItem> {
        const db = readDb();
        const normalizedSku = payload.sku?.trim() || null;
        if (
          normalizedSku &&
          db.inventoryItems.some(
            (i) => i.sku?.toLowerCase() === normalizedSku.toLowerCase()
          )
        ) {
          throw new ApiError(
            409,
            `El SKU "${normalizedSku}" ya está registrado en el inventario.`,
            "DUPLICATE_SKU"
          );
        }

        if (
          !Number.isFinite(payload.stockQuantity) ||
          payload.stockQuantity < 0
        ) {
          throw new ApiError(
            400,
            "El stock inicial debe ser un número entero mayor o igual a cero."
          );
        }
        if (
          !Number.isFinite(payload.unitCostClp) ||
          payload.unitCostClp < 0
        ) {
          throw new ApiError(
            400,
            "El costo unitario debe ser un monto CLP mayor o igual a cero."
          );
        }
        if (
          !Number.isFinite(payload.referencePriceClp) ||
          payload.referencePriceClp < 0
        ) {
          throw new ApiError(
            400,
            "El precio referencial debe ser un monto CLP mayor o igual a cero."
          );
        }

        const now = nowIso();
        const initialStock = Math.trunc(payload.stockQuantity);
        const created: InventoryItem = {
          id: nextId("inv"),
          sku: normalizedSku,
          name: payload.name.trim(),
          category: payload.category.trim(),
          description: payload.description?.trim() || null,
          stockQuantity: initialStock,
          unitCostClp: Math.trunc(payload.unitCostClp),
          referencePriceClp: Math.trunc(payload.referencePriceClp),
          isActive: payload.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        db.inventoryItems.unshift(created);
        if (initialStock > 0) {
          db.inventoryMovements.unshift({
            id: nextId("mov"),
            inventoryItemId: created.id,
            serviceOrderId: null,
            orderCode: null,
            orderPartItemId: null,
            movementType: "IN",
            quantityDelta: initialStock,
            stockAfter: initialStock,
            reason: "Stock inicial al registrar ítem",
            createdAt: now,
          });
        }
        persistDb(db);
        return clone(created);
      },

      async update(
        id: string,
        payload: UpdateInventoryItemPayload
      ): Promise<InventoryItem> {
        const db = readDb();
        const item = db.inventoryItems.find((i) => i.id === id);
        if (!item) throw new ApiError(404, "Ítem de Inventario no encontrado.");

        const nextSku =
          payload.sku !== undefined ? payload.sku?.trim() || null : item.sku;
        if (
          nextSku &&
          db.inventoryItems.some(
            (i) => i.id !== id && i.sku?.toLowerCase() === nextSku.toLowerCase()
          )
        ) {
          throw new ApiError(
            409,
            `El SKU "${nextSku}" ya está registrado en otro ítem.`,
            "DUPLICATE_SKU"
          );
        }

        if (
          payload.unitCostClp !== undefined &&
          (!Number.isFinite(payload.unitCostClp) || payload.unitCostClp < 0)
        ) {
          throw new ApiError(
            400,
            "El costo unitario debe ser un monto CLP mayor o igual a cero."
          );
        }
        if (
          payload.referencePriceClp !== undefined &&
          (!Number.isFinite(payload.referencePriceClp) ||
            payload.referencePriceClp < 0)
        ) {
          throw new ApiError(
            400,
            "El precio referencial debe ser un monto CLP mayor o igual a cero."
          );
        }

        Object.assign(item, {
          ...payload,
          sku: nextSku,
          name: payload.name !== undefined ? payload.name.trim() : item.name,
          category:
            payload.category !== undefined
              ? payload.category.trim()
              : item.category,
          description:
            payload.description !== undefined
              ? payload.description?.trim() || null
              : item.description,
          unitCostClp:
            payload.unitCostClp !== undefined
              ? Math.trunc(payload.unitCostClp)
              : item.unitCostClp,
          referencePriceClp:
            payload.referencePriceClp !== undefined
              ? Math.trunc(payload.referencePriceClp)
              : item.referencePriceClp,
          updatedAt: nowIso(),
        });
        persistDb(db);
        return clone(item);
      },

      async listMovements(id: string): Promise<InventoryMovement[]> {
        const db = readDb();
        return clone(
          db.inventoryMovements
            .filter((m) => m.inventoryItemId === id)
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
        );
      },

      async createMovement(
        id: string,
        payload: CreateInventoryMovementPayload
      ): Promise<{ item: InventoryItem; movement: InventoryMovement }> {
        const db = readDb();
        const item = db.inventoryItems.find((i) => i.id === id);
        if (!item) throw new ApiError(404, "Ítem de Inventario no encontrado.");

        if (!Number.isFinite(payload.quantityDelta)) {
          throw new ApiError(400, "La variación de stock debe ser un entero válido.");
        }
        const delta = Math.trunc(payload.quantityDelta);
        if (delta === 0) {
          throw new ApiError(400, "La variación de stock no puede ser cero.");
        }

        const effectiveDelta =
          payload.movementType === "IN"
            ? Math.abs(delta)
            : payload.movementType === "OUT_WORKSHOP"
              ? -Math.abs(delta)
              : delta;

        const nextStock = item.stockQuantity + effectiveDelta;
        if (nextStock < 0) {
          throw new ApiError(
            400,
            `La operación dejaría stock negativo (${nextStock}). Disponible: ${item.stockQuantity}.`
          );
        }

        const now = nowIso();
        item.stockQuantity = nextStock;
        item.updatedAt = now;

        const movement: InventoryMovement = {
          id: nextId("mov"),
          inventoryItemId: item.id,
          serviceOrderId: null,
          orderCode: null,
          orderPartItemId: null,
          movementType: payload.movementType,
          quantityDelta: effectiveDelta,
          stockAfter: nextStock,
          reason: payload.reason?.trim() || null,
          createdAt: now,
        };
        db.inventoryMovements.unshift(movement);
        persistDb(db);
        return clone({ item, movement });
      },
    },

    media: {
      async sign(
        serviceOrderId: string,
        stage: PhotoStage
      ): Promise<MediaSignResponse> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === serviceOrderId);
        if (!order) throw new ApiError(404, "Orden no encontrada.");

        return {
          timestamp: Math.floor(Date.now() / 1000),
          signature: `mock-sig-${order.code}-${stage.toLowerCase()}`,
          apiKey: "mock-cloudinary-key",
          cloudName:
            process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ??
            "supporttechnical-mock",
          folder: `supporttechnical/orders/${order.code}`,
        };
      },
    },

    gallery: {
      async list(): Promise<AdminGalleryCaseDto[]> {
        const db = readDb();
        return clone(
          [...db.galleryCases]
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((g) => {
              const order = db.orders.find((o) => o.id === g.serviceOrderId);
              const coverBeforePhoto =
                db.orderPhotos.find((p) => p.id === g.coverBeforePhotoId) ?? null;
              const coverAfterPhoto =
                db.orderPhotos.find((p) => p.id === g.coverAfterPhotoId) ?? null;
              return {
                ...g,
                orderCode: order?.code ?? "—",
                coverBeforePhoto,
                coverAfterPhoto,
              };
            })
        );
      },

      async create(
        payload: CreateGalleryCasePayload
      ): Promise<AdminGalleryCaseDto> {
        const db = readDb();
        const order = db.orders.find((o) => o.id === payload.serviceOrderId);
        if (!order) throw new ApiError(404, "Orden no encontrada.");
        if (db.galleryCases.some((g) => g.serviceOrderId === order.id)) {
          throw new ApiError(
            409,
            "Esta Orden de Servicio ya posee un Caso de Galería vinculado.",
            "GALLERY_CASE_ALREADY_EXISTS"
          );
        }

        const beforePhoto = db.orderPhotos.find(
          (p) =>
            p.id === payload.coverBeforePhotoId &&
            p.serviceOrderId === order.id &&
            p.stage === "BEFORE"
        );
        const afterPhoto = db.orderPhotos.find(
          (p) =>
            p.id === payload.coverAfterPhotoId &&
            p.serviceOrderId === order.id &&
            p.stage === "AFTER"
        );

        if (!beforePhoto || !afterPhoto) {
          throw new ApiError(
            400,
            "Debes elegir una foto Antes y una foto Después pertenecientes a esta orden."
          );
        }

        const nextStatus = payload.status ?? "DRAFT";
        if (nextStatus === "PUBLISHED" && (!beforePhoto.isPublic || !afterPhoto.isPublic)) {
          throw new ApiError(
            400,
            "Para publicar un Caso de Galería, ambas fotos de portada deben estar marcadas como Aptas para público."
          );
        }

        const now = nowIso();
        const slug = slugify(payload.slug?.trim() || payload.publicTitle);
        if (!slug) {
          throw new ApiError(400, "El slug público del caso es obligatorio.");
        }
        if (db.galleryCases.some((g) => g.slug === slug)) {
          throw new ApiError(
            409,
            `El slug "${slug}" ya está siendo usado por otro Caso de Galería.`,
            "DUPLICATE_GALLERY_SLUG"
          );
        }

        const created: GalleryCase = {
          id: nextId("gal"),
          serviceOrderId: order.id,
          slug,
          publicTitle: payload.publicTitle.trim(),
          technicalSummary: payload.technicalSummary.trim(),
          equipmentCategory: payload.equipmentCategory,
          coverBeforePhotoId: beforePhoto.id,
          coverAfterPhotoId: afterPhoto.id,
          status: nextStatus,
          isFeatured: payload.isFeatured ?? false,
          displayOrder: payload.displayOrder ?? db.galleryCases.length + 1,
          publishedAt: nextStatus === "PUBLISHED" ? now : null,
          createdAt: now,
          updatedAt: now,
        };

        db.galleryCases.push(created);
        persistDb(db);

        return clone({
          ...created,
          orderCode: order.code,
          coverBeforePhoto: beforePhoto,
          coverAfterPhoto: afterPhoto,
        });
      },

      async update(
        id: string,
        payload: UpdateGalleryCasePayload
      ): Promise<AdminGalleryCaseDto> {
        const db = readDb();
        const item = db.galleryCases.find((g) => g.id === id);
        if (!item) throw new ApiError(404, "Caso de Galería no encontrado.");

        const nextBeforeId = payload.coverBeforePhotoId ?? item.coverBeforePhotoId;
        const nextAfterId = payload.coverAfterPhotoId ?? item.coverAfterPhotoId;
        const beforePhoto = db.orderPhotos.find(
          (p) =>
            p.id === nextBeforeId &&
            p.serviceOrderId === item.serviceOrderId &&
            p.stage === "BEFORE"
        );
        const afterPhoto = db.orderPhotos.find(
          (p) =>
            p.id === nextAfterId &&
            p.serviceOrderId === item.serviceOrderId &&
            p.stage === "AFTER"
        );
        const nextStatus = payload.status ?? item.status;

        if (!beforePhoto || !afterPhoto) {
          throw new ApiError(
            400,
            "Debes elegir una foto Antes y una foto Después pertenecientes a esta orden."
          );
        }

        if (
          nextStatus === "PUBLISHED" &&
          (!beforePhoto.isPublic || !afterPhoto.isPublic)
        ) {
          throw new ApiError(
            400,
            "No se puede publicar: ambas fotos de portada deben estar marcadas como Aptas para público."
          );
        }

        const nextSlug =
          payload.slug !== undefined
            ? slugify(payload.slug)
            : item.slug;
        if (!nextSlug) {
          throw new ApiError(400, "El slug público del caso es obligatorio.");
        }
        if (
          nextSlug !== item.slug &&
          db.galleryCases.some((g) => g.id !== id && g.slug === nextSlug)
        ) {
          throw new ApiError(
            409,
            `El slug "${nextSlug}" ya está siendo usado por otro Caso de Galería.`,
            "DUPLICATE_GALLERY_SLUG"
          );
        }

        Object.assign(item, {
          ...payload,
          slug: nextSlug,
          publicTitle:
            payload.publicTitle !== undefined
              ? payload.publicTitle.trim()
              : item.publicTitle,
          technicalSummary:
            payload.technicalSummary !== undefined
              ? payload.technicalSummary.trim()
              : item.technicalSummary,
          updatedAt: nowIso(),
          publishedAt:
            nextStatus === "PUBLISHED"
              ? item.publishedAt ?? nowIso()
              : item.publishedAt,
        });
        persistDb(db);

        const order = db.orders.find((o) => o.id === item.serviceOrderId);
        return clone({
          ...item,
          orderCode: order?.code ?? "—",
          coverBeforePhoto: beforePhoto ?? null,
          coverAfterPhoto: afterPhoto ?? null,
        });
      },

      async remove(id: string): Promise<{ ok: true }> {
        const db = readDb();
        const idx = db.galleryCases.findIndex((g) => g.id === id);
        if (idx === -1) {
          throw new ApiError(404, "Caso de Galería no encontrado.");
        }
        db.galleryCases.splice(idx, 1);
        persistDb(db);
        return { ok: true };
      },
    },
  },
};
