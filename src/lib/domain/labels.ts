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
} from "./enums.ts";

export const EQUIPMENT_CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  PC_DESKTOP: "PC de Escritorio",
  NOTEBOOK: "Notebook",
  CONSOLE: "Consola",
  PERIPHERAL: "Periférico",
  MOBILE: "Celular / Tablet",
  OTHER: "Otro Equipo",
};

export const REVIEW_REQUEST_STATUS_LABELS: Record<ReviewRequestStatus, string> = {
  NEW: "Nueva",
  CONTACTED: "Contactada",
  CONVERTED: "Convertida",
  DISCARDED: "Descartada",
};

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  MAINTENANCE: "Mantención",
  REPAIR: "Reparación",
  DIAGNOSTIC: "Diagnóstico",
  BUILD_UPGRADE: "Armado / Upgrade",
};

export const DELIVERY_MODE_LABELS: Record<DeliveryMode, string> = {
  IN_PERSON: "Presencial",
  PICKUP_ONLY: "Solo retiro a domicilio",
  DELIVERY_ONLY: "Solo entrega a domicilio",
  PICKUP_AND_DELIVERY: "Retiro y entrega a domicilio",
};

export const DELIVERY_MODE_SHORT_LABELS: Record<DeliveryMode, string> = {
  IN_PERSON: "Presencial",
  PICKUP_ONLY: "Retiro",
  DELIVERY_ONLY: "Entrega",
  PICKUP_AND_DELIVERY: "Retiro y Entrega",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: "Recibido",
  DIAGNOSING: "En Diagnóstico",
  AWAITING_APPROVAL: "Esperando Aprobación",
  AWAITING_PART: "Esperando Repuesto",
  IN_PROGRESS: "En Proceso",
  READY_FOR_PICKUP: "Listo para Retiro",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado / No Reparado",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pendiente",
  PARTIAL: "Abonado",
  PAID: "Pagado",
};

export const PART_SOURCE_LABELS: Record<PartSourceType, string> = {
  INVENTORY: "Inventario",
  CUSTOM_ORDER: "Bajo Pedido",
};

export const INVENTORY_MOVEMENT_LABELS: Record<InventoryMovementType, string> = {
  IN: "Entrada",
  OUT_ORDER: "Salida por Orden",
  OUT_WORKSHOP: "Salida de Taller",
  RETURN: "Reintegro",
  ADJUSTMENT: "Ajuste",
};

export const PHOTO_STAGE_LABELS: Record<PhotoStage, string> = {
  BEFORE: "Antes",
  AFTER: "Después",
};

export const GALLERY_STATUS_LABELS: Record<GalleryStatus, string> = {
  DRAFT: "Borrador",
  PUBLISHED: "Publicado",
};

export const EQUIPMENT_CATEGORIES = Object.keys(
  EQUIPMENT_CATEGORY_LABELS
) as EquipmentCategory[];

export const ORDER_STATUSES = Object.keys(
  ORDER_STATUS_LABELS
) as OrderStatus[];

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  "RECEIVED",
  "DIAGNOSING",
  "AWAITING_APPROVAL",
  "AWAITING_PART",
  "IN_PROGRESS",
  "READY_FOR_PICKUP",
];
