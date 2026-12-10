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
  type GenerateSocialPackPayload,
  type InventoryItem,
  type InventoryMovement,
  type MediaSignResponse,
  type OrderListFilters,
  type OrderPhoto,
  type PhotoStage,
  type PublicGalleryCaseDto,
  type PublicServiceDto,
  type PublicSiteSettingsDto,
  type ReviewRequest,
  type ReviewRequestFilters,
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

const DEFAULT_API_BASE_URL = "http://localhost:3001/api/v1";

const SKIP_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
]);

type AuthExpiredListener = () => void;

const authExpiredListeners = new Set<AuthExpiredListener>();
let inFlightRefresh: Promise<boolean> | null = null;

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL).replace(
    /\/+$/,
    ""
  );
}

/**
 * Permite que AdminSessionProvider reaccione a sesiones expiradas cuando un 401
 * no logra renovarse vía POST /api/v1/auth/refresh.
 */
export function subscribeHttpAuthExpired(
  listener: AuthExpiredListener
): () => void {
  authExpiredListeners.add(listener);
  return () => {
    authExpiredListeners.delete(listener);
  };
}

function notifyHttpAuthExpired(): void {
  for (const listener of [...authExpiredListeners]) {
    try {
      listener();
    } catch {
      // Aislar errores de suscriptores individuales
    }
  }
}

export function resetHttpClientStateForTests(): void {
  inFlightRefresh = null;
  authExpiredListeners.clear();
}

function shouldAttemptRefresh(path: string): boolean {
  const pathOnly = path.split("?")[0] ?? path;
  if (pathOnly.startsWith("/public/")) return false;
  return !SKIP_REFRESH_PATHS.has(pathOnly);
}

async function refreshSessionOnce(): Promise<boolean> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let message = `Error HTTP ${response.status}`;
  let code: string | undefined;
  try {
    const body = (await response.json()) as {
      message?: string | string[];
      code?: string;
    };
    if (Array.isArray(body.message)) {
      message = body.message.join(". ");
    } else if (body.message) {
      message = body.message;
    }
    code = body.code;
  } catch {
    // Respuesta sin JSON estructurado
  }
  return new ApiError(response.status, message, code);
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retried = false
): Promise<T> {
  const headers = new Headers(init.headers ?? undefined);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const isBrowser = typeof window !== "undefined";
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    credentials: "include",
    headers,
    ...(isBrowser && init.cache === undefined ? { cache: "no-store" } : {}),
  });

  if (response.status === 401 && shouldAttemptRefresh(path)) {
    if (!retried) {
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return request<T>(path, init, true);
      }
    }
    notifyHttpAuthExpired();
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function toQueryString(params: Record<string, string | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== "ALL") {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Adaptador REST v1 listo para conectar NestJS (03-arquitectura-y-api.md §5)
 * activando NEXT_PUBLIC_API_MODE=http sin modificar las pantallas.
 */
export const httpApi = {
  public: {
    getSiteSettings: () =>
      request<PublicSiteSettingsDto>("/public/site-settings"),
    getServices: (category?: EquipmentCategory | "ALL") =>
      request<PublicServiceDto[]>(
        `/public/services${toQueryString({ category })}`
      ),
    getServiceBySlug: (slug: string) =>
      request<PublicServiceDto>(`/public/services/${encodeURIComponent(slug)}`),
    getGallery: (category?: EquipmentCategory | "ALL") =>
      request<PublicGalleryCaseDto[]>(
        `/public/gallery${toQueryString({ category })}`
      ),
    getGalleryBySlug: (slug: string) =>
      request<PublicGalleryCaseDto>(
        `/public/gallery/${encodeURIComponent(slug)}`
      ),
    createReviewRequest: (payload: CreateReviewRequestPayload) =>
      request<ReviewRequest>("/public/review-requests", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  auth: {
    login: (email: string, password: string) =>
      request<AdminUser>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    refresh: () => request<AdminUser>("/auth/refresh", { method: "POST" }),
    logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),
    me: () => request<AdminUser>("/auth/me"),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<{ ok: true }>("/auth/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
  },

  admin: {
    dashboard: {
      getSummary: () => request<DashboardSummaryDto>("/admin/dashboard"),
    },

    siteSettings: {
      get: () => request<SiteSettings>("/admin/site-settings"),
      update: (payload: UpdateSiteSettingsPayload) =>
        request<SiteSettings>("/admin/site-settings", {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
    },

    services: {
      list: () => request<AdminServiceDto[]>("/admin/services"),
      create: (payload: CreateServicePayload) =>
        request<AdminServiceDto>("/admin/services", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: UpdateServicePayload) =>
        request<AdminServiceDto>(`/admin/services/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
      remove: (id: string) =>
        request<{ ok: true }>(`/admin/services/${id}`, { method: "DELETE" }),
    },

    reviewRequests: {
      list: (filters: ReviewRequestFilters = {}) =>
        request<ReviewRequest[]>(
          `/admin/review-requests${toQueryString({
            query: filters.query,
            status: filters.status,
          })}`
        ),
      update: (id: string, payload: UpdateReviewRequestPayload) =>
        request<ReviewRequest>(`/admin/review-requests/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
      convert: (id: string, payload: ConvertReviewRequestPayload) =>
        request<ServiceOrderDetailDto>(`/admin/review-requests/${id}/convert`, {
          method: "POST",
          body: JSON.stringify(payload),
        }),
    },

    clients: {
      list: (query?: string) =>
        request<Client[]>(`/admin/clients${toQueryString({ query })}`),
      getById: (id: string) => request<ClientDetailDto>(`/admin/clients/${id}`),
      create: (payload: CreateClientPayload) =>
        request<Client>("/admin/clients", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: UpdateClientPayload) =>
        request<Client>(`/admin/clients/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
    },

    equipments: {
      create: (payload: CreateEquipmentPayload) =>
        request<Equipment>("/admin/equipments", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: UpdateEquipmentPayload) =>
        request<Equipment>(`/admin/equipments/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
    },

    orders: {
      list: (filters: OrderListFilters = {}) =>
        request<ServiceOrderSummaryDto[]>(
          `/admin/orders${toQueryString({
            query: filters.query,
            status: filters.status,
            orderType: filters.orderType,
            includeArchived: filters.includeArchived,
          })}`
        ),
      getById: (id: string) =>
        request<ServiceOrderDetailDto>(`/admin/orders/${id}`),
      create: (payload: CreateOrderPayload) =>
        request<ServiceOrderDetailDto>("/admin/orders", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: UpdateOrderPayload) =>
        request<ServiceOrderDetailDto>(`/admin/orders/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
      archive: (id: string) =>
        request<ServiceOrderDetailDto>(`/admin/orders/${id}/archive`, {
          method: "PATCH",
        }),
      getWhatsappSummary: (id: string) =>
        request<{ text: string }>(`/admin/orders/${id}/whatsapp-summary`),
      addServiceItem: (orderId: string, payload: AddOrderServiceItemPayload) =>
        request<ServiceOrderDetailDto>(`/admin/orders/${orderId}/services`, {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      updateServiceItem: (
        orderId: string,
        itemId: string,
        payload: UpdateOrderServiceItemPayload
      ) =>
        request<ServiceOrderDetailDto>(
          `/admin/orders/${orderId}/services/${itemId}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        ),
      removeServiceItem: (orderId: string, itemId: string) =>
        request<ServiceOrderDetailDto>(
          `/admin/orders/${orderId}/services/${itemId}`,
          { method: "DELETE" }
        ),
      addPartItem: (orderId: string, payload: AddOrderPartItemPayload) =>
        request<ServiceOrderDetailDto>(`/admin/orders/${orderId}/parts`, {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      removePartItem: (
        orderId: string,
        partId: string,
        options: { nonRecoverable?: boolean } = {}
      ) =>
        request<ServiceOrderDetailDto>(
          `/admin/orders/${orderId}/parts/${partId}${toQueryString({
            nonRecoverable: options.nonRecoverable,
          })}`,
          { method: "DELETE" }
        ),
      addPhoto: (orderId: string, payload: AddOrderPhotoPayload) =>
        request<OrderPhoto>(`/admin/orders/${orderId}/photos`, {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      updatePhoto: (
        orderId: string,
        photoId: string,
        payload: UpdateOrderPhotoPayload
      ) =>
        request<OrderPhoto>(`/admin/orders/${orderId}/photos/${photoId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
      removePhoto: (orderId: string, photoId: string) =>
        request<{ ok: true }>(`/admin/orders/${orderId}/photos/${photoId}`, {
          method: "DELETE",
        }),
      generateSocialPack: (
        orderId: string,
        payload: GenerateSocialPackPayload
      ) =>
        request<SocialPackResponse>(`/admin/orders/${orderId}/social-pack`, {
          method: "POST",
          body: JSON.stringify(payload),
        }),
    },

    inventory: {
      list: (query?: string) =>
        request<InventoryItem[]>(`/admin/inventory${toQueryString({ query })}`),
      create: (payload: CreateInventoryItemPayload) =>
        request<InventoryItem>("/admin/inventory", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: UpdateInventoryItemPayload) =>
        request<InventoryItem>(`/admin/inventory/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
      listMovements: (id: string) =>
        request<InventoryMovement[]>(`/admin/inventory/${id}/movements`),
      createMovement: (id: string, payload: CreateInventoryMovementPayload) =>
        request<{ item: InventoryItem; movement: InventoryMovement }>(
          `/admin/inventory/${id}/movements`,
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        ),
    },

    media: {
      sign: (serviceOrderId: string, stage: PhotoStage) =>
        request<MediaSignResponse>("/admin/media/sign", {
          method: "POST",
          body: JSON.stringify({ serviceOrderId, stage }),
        }),
    },

    gallery: {
      list: () => request<AdminGalleryCaseDto[]>("/admin/gallery"),
      create: (payload: CreateGalleryCasePayload) =>
        request<AdminGalleryCaseDto>("/admin/gallery", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: UpdateGalleryCasePayload) =>
        request<AdminGalleryCaseDto>(`/admin/gallery/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        }),
      remove: (id: string) =>
        request<{ ok: true }>(`/admin/gallery/${id}`, { method: "DELETE" }),
    },
  },
};
