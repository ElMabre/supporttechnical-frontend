import type {
  DeliveryMode,
  EquipmentCategory,
  GalleryStatus,
  InventoryMovementType,
  OrderStatus,
  OrderType,
  PartSourceType,
  PaymentStatus,
  PhotoStage,
  ReviewRequestStatus,
} from "../domain/enums.ts";

export type {
  DeliveryMode,
  EquipmentCategory,
  GalleryStatus,
  InventoryMovementType,
  OrderStatus,
  OrderType,
  PartSourceType,
  PaymentStatus,
  PhotoStage,
  ReviewRequestStatus,
};

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialLinkItem {
  platform: string;
  label: string;
  url: string;
  isActive: boolean;
}

export interface ProcessStepItem {
  stepNumber: number;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  isActive?: boolean;
}

export interface SiteSettings {
  id: string;
  businessName: string;
  logoUrl: string | null;
  logoPublicId: string | null;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  contactEmail: string;
  businessHours: string | null;
  locationLabel: string | null;
  socialLinks: SocialLinkItem[];
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  aboutTitle: string;
  aboutBody: string;
  processSteps: ProcessStepItem[];
  faqItems: FaqItem[];
  portfolioSectionEnabled: boolean;
  portfolioTitle: string | null;
  portfolioDescription: string | null;
  portfolioUrl: string | null;
  watermarkText: string;
  updatedAt: string;
}

export type PublicSiteSettingsDto = Omit<SiteSettings, "logoPublicId">;

export interface AdminServiceDto {
  id: string;
  slug: string;
  name: string;
  category: EquipmentCategory;
  shortDescription: string;
  fullDescription: string | null;
  highlights?: string[];
  referencePriceClp: number;
  showPublicPrice: boolean;
  imageUrl: string | null;
  imagePublicId: string | null;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Contrato público de Servicio: nunca incluye referencePriceClp.
 * publicPriceClp es null cuando showPublicPrice === false.
 */
export interface PublicServiceDto {
  id: string;
  slug: string;
  name: string;
  category: EquipmentCategory;
  shortDescription: string;
  fullDescription: string | null;
  highlights?: string[];
  showPublicPrice: boolean;
  publicPriceClp: number | null;
  imageUrl: string | null;
  displayOrder: number;
  isFeatured: boolean;
}

export interface ReviewRequest {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  equipmentCategory: EquipmentCategory;
  deliveryMode: DeliveryMode;
  serviceAddress: string | null;
  serviceId: string | null;
  serviceName?: string | null;
  problemDescription: string;
  status: ReviewRequestStatus;
  emailNotificationSent: boolean;
  internalNotes: string | null;
  convertedOrderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Equipment {
  id: string;
  clientId: string;
  category: EquipmentCategory;
  brand: string;
  model: string;
  serialNumber: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientDetailDto extends Client {
  equipments: Equipment[];
  orders: ServiceOrderSummaryDto[];
}

export interface OrderServiceItem {
  id: string;
  serviceOrderId: string;
  serviceId: string | null;
  serviceNameSnapshot: string;
  referencePriceClp: number | null;
  chargedPriceClp: number;
  notes: string | null;
  createdAt: string;
}

export interface OrderPartItem {
  id: string;
  serviceOrderId: string;
  sourceType: PartSourceType;
  inventoryItemId: string | null;
  partNameSnapshot: string;
  quantity: number;
  unitCostClp: number;
  unitChargedClp: number;
  nonRecoverable: boolean;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  sku: string | null;
  name: string;
  category: string;
  description: string | null;
  stockQuantity: number;
  unitCostClp: number;
  referencePriceClp: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  inventoryItemId: string;
  serviceOrderId: string | null;
  orderCode?: string | null;
  orderPartItemId: string | null;
  movementType: InventoryMovementType;
  quantityDelta: number;
  stockAfter: number;
  reason: string | null;
  createdAt: string;
}

export interface OrderPhoto {
  id: string;
  serviceOrderId: string;
  stage: PhotoStage;
  cloudinaryPublicId: string;
  secureUrl: string;
  width: number;
  height: number;
  caption: string | null;
  isPublic: boolean;
  displayOrder: number;
  createdAt: string;
}

export interface PublicGalleryPhotoDto {
  id: string;
  stage: PhotoStage;
  secureUrl: string;
  width: number;
  height: number;
  caption: string | null;
  isPublic: true;
  displayOrder: number;
}

export interface GalleryCase {
  id: string;
  serviceOrderId: string;
  slug: string;
  publicTitle: string;
  technicalSummary: string;
  equipmentCategory: EquipmentCategory;
  coverBeforePhotoId: string;
  coverAfterPhotoId: string;
  status: GalleryStatus;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminGalleryCaseDto extends GalleryCase {
  orderCode: string;
  coverBeforePhoto: OrderPhoto | null;
  coverAfterPhoto: OrderPhoto | null;
}

/**
 * Contrato público anonimizado: nunca expone cliente, dirección, serie ni fotos privadas.
 */
export interface PublicGalleryCaseDto {
  id: string;
  slug: string;
  publicTitle: string;
  technicalSummary: string;
  equipmentCategory: EquipmentCategory;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string | null;
  coverBeforePhoto: PublicGalleryPhotoDto;
  coverAfterPhoto: PublicGalleryPhotoDto;
  photos: PublicGalleryPhotoDto[];
}

export interface ServiceOrder {
  id: string;
  code: string;
  clientId: string;
  equipmentId: string;
  orderType: OrderType;
  deliveryMode: DeliveryMode;
  serviceAddress: string | null;
  status: OrderStatus;
  reportedIssue: string;
  technicalDiagnosis: string | null;
  workPerformed: string | null;
  physicalCondition: string | null;
  receivedAccessories: string | null;
  warrantyDays: number | null;
  estimatedDeliveryDate: string | null;
  deliveredAt: string | null;
  servicesTotalClp: number;
  partsChargedClp: number;
  partsCostClp: number;
  deliveryFeeClp: number;
  deliveryCostClp: number;
  totalChargedClp: number;
  netProfitClp: number;
  depositPaidClp: number;
  balanceDueClp: number;
  paymentStatus: PaymentStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceOrderSummaryDto extends ServiceOrder {
  client: Client;
  equipment: Equipment;
  hasPublishedGalleryCase: boolean;
}

export interface ServiceOrderDetailDto extends ServiceOrderSummaryDto {
  serviceItems: OrderServiceItem[];
  partItems: OrderPartItem[];
  photos: OrderPhoto[];
  galleryCase: GalleryCase | null;
}

export interface DashboardSummaryDto {
  newReviewRequestsCount: number;
  activeOrdersCount: number;
  activeOrdersByStatus: Partial<Record<OrderStatus, number>>;
  readyForPickupCount: number;
  currentMonthBilledClp?: number;
  currentMonthRevenueClp: number;
  currentMonthPendingClp?: number;
  currentMonthNetProfitClp: number;
  recentReviewRequests: ReviewRequest[];
  priorityActiveOrders: ServiceOrderSummaryDto[];
}

export interface MediaSignResponse {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
}

export interface SocialPackResponse {
  orderCode: string;
  beforeUrl: string;
  afterUrl: string;
  squareComparisonUrl: string;
  portraitComparisonUrl: string;
  watermarkText: string | null;
  suggestedCaption: string;
}

/* ===========================
   Payloads de escritura (DTOs)
   =========================== */

export interface CreateReviewRequestPayload {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  equipmentCategory: EquipmentCategory;
  deliveryMode: DeliveryMode;
  serviceAddress?: string | null;
  serviceId?: string | null;
  problemDescription: string;
  website?: string; // Honeypot anti-spam
}

export interface UpdateReviewRequestPayload {
  status?: ReviewRequestStatus;
  internalNotes?: string | null;
}

export interface ConvertReviewRequestPayload {
  existingClientId?: string;
  existingEquipmentId?: string;
  equipmentBrand: string;
  equipmentModel: string;
  equipmentSerialNumber?: string | null;
  orderType: OrderType;
}

export interface CreateServicePayload {
  name: string;
  slug?: string;
  category: EquipmentCategory;
  shortDescription: string;
  fullDescription?: string | null;
  highlights?: string[];
  referencePriceClp: number;
  showPublicPrice?: boolean;
  imageUrl?: string | null;
  displayOrder?: number;
  isActive?: boolean;
  isFeatured?: boolean;
}

export type UpdateServicePayload = Partial<CreateServicePayload>;

export type UpdateSiteSettingsPayload = Partial<
  Omit<SiteSettings, "id" | "updatedAt">
>;

export interface CreateClientPayload {
  fullName: string;
  phone: string;
  email?: string | null;
  notes?: string | null;
}

export type UpdateClientPayload = Partial<CreateClientPayload>;

export interface CreateEquipmentPayload {
  clientId: string;
  category: EquipmentCategory;
  brand: string;
  model: string;
  serialNumber?: string | null;
  notes?: string | null;
}

export type UpdateEquipmentPayload = Partial<
  Omit<CreateEquipmentPayload, "clientId">
>;

export interface CreateOrderPayload {
  clientId: string;
  equipmentId: string;
  orderType: OrderType;
  deliveryMode?: DeliveryMode;
  serviceAddress?: string | null;
  reportedIssue: string;
  physicalCondition?: string | null;
  receivedAccessories?: string | null;
  warrantyDays?: number | null;
  estimatedDeliveryDate?: string | null;
}

export interface UpdateOrderPayload {
  orderType?: OrderType;
  deliveryMode?: DeliveryMode;
  serviceAddress?: string | null;
  status?: OrderStatus;
  reportedIssue?: string;
  technicalDiagnosis?: string | null;
  workPerformed?: string | null;
  physicalCondition?: string | null;
  receivedAccessories?: string | null;
  warrantyDays?: number | null;
  estimatedDeliveryDate?: string | null;
  deliveryFeeClp?: number;
  deliveryCostClp?: number;
  depositPaidClp?: number;
  nonRecoverablePartIds?: string[];
}

export interface AddOrderServiceItemPayload {
  serviceId?: string | null;
  serviceNameSnapshot: string;
  referencePriceClp?: number | null;
  chargedPriceClp: number;
  notes?: string | null;
}

export interface UpdateOrderServiceItemPayload {
  serviceNameSnapshot?: string;
  chargedPriceClp?: number;
  notes?: string | null;
}

export interface AddOrderPartItemPayload {
  sourceType: PartSourceType;
  inventoryItemId?: string | null;
  partNameSnapshot?: string;
  quantity: number;
  unitCostClp?: number;
  unitChargedClp: number;
}

export interface CreateInventoryItemPayload {
  sku?: string | null;
  name: string;
  category: string;
  description?: string | null;
  stockQuantity: number;
  unitCostClp: number;
  referencePriceClp: number;
  isActive?: boolean;
}

export type UpdateInventoryItemPayload = Partial<
  Omit<CreateInventoryItemPayload, "stockQuantity">
>;

export interface CreateInventoryMovementPayload {
  movementType: Extract<
    InventoryMovementType,
    "IN" | "OUT_WORKSHOP" | "ADJUSTMENT"
  >;
  quantityDelta: number;
  reason?: string | null;
}

export interface AddOrderPhotoPayload {
  stage: PhotoStage;
  cloudinaryPublicId: string;
  secureUrl: string;
  width: number;
  height: number;
  caption?: string | null;
  isPublic?: boolean;
}

export interface UpdateOrderPhotoPayload {
  caption?: string | null;
  isPublic?: boolean;
  displayOrder?: number;
}

export interface GenerateSocialPackPayload {
  beforePhotoId: string;
  afterPhotoId: string;
  includeWatermark: boolean;
}

export interface CreateGalleryCasePayload {
  serviceOrderId: string;
  slug?: string;
  publicTitle: string;
  technicalSummary: string;
  equipmentCategory: EquipmentCategory;
  coverBeforePhotoId: string;
  coverAfterPhotoId: string;
  status?: GalleryStatus;
  isFeatured?: boolean;
  displayOrder?: number;
}

export type UpdateGalleryCasePayload = Partial<
  Omit<CreateGalleryCasePayload, "serviceOrderId">
>;

export interface OrderListFilters {
  query?: string;
  status?: OrderStatus | "ALL";
  orderType?: OrderType | "ALL";
  includeArchived?: boolean;
}

export interface ReviewRequestFilters {
  query?: string;
  status?: ReviewRequestStatus | "ALL";
}

export interface MockDatabaseState {
  adminUser: AdminUser;
  adminPassword: string;
  siteSettings: SiteSettings;
  services: AdminServiceDto[];
  reviewRequests: ReviewRequest[];
  clients: Client[];
  equipments: Equipment[];
  orders: ServiceOrder[];
  orderServiceItems: OrderServiceItem[];
  orderPartItems: OrderPartItem[];
  inventoryItems: InventoryItem[];
  inventoryMovements: InventoryMovement[];
  orderPhotos: OrderPhoto[];
  galleryCases: GalleryCase[];
  nextOrderSequence: number;
}
