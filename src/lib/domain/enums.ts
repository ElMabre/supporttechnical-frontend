export type EquipmentCategory =
  | "PC_DESKTOP"
  | "NOTEBOOK"
  | "CONSOLE"
  | "PERIPHERAL"
  | "MOBILE"
  | "OTHER";

export type ReviewRequestStatus =
  | "NEW"
  | "CONTACTED"
  | "CONVERTED"
  | "DISCARDED";

export type OrderType =
  | "MAINTENANCE"
  | "REPAIR"
  | "DIAGNOSTIC"
  | "BUILD_UPGRADE";

export type DeliveryMode =
  | "IN_PERSON"
  | "PICKUP_ONLY"
  | "DELIVERY_ONLY"
  | "PICKUP_AND_DELIVERY";

export type OrderStatus =
  | "RECEIVED"
  | "DIAGNOSING"
  | "AWAITING_APPROVAL"
  | "AWAITING_PART"
  | "IN_PROGRESS"
  | "READY_FOR_PICKUP"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus = "PENDING" | "PARTIAL" | "PAID";

export type PartSourceType = "INVENTORY" | "CUSTOM_ORDER";

export type InventoryMovementType =
  | "IN"
  | "OUT_ORDER"
  | "OUT_WORKSHOP"
  | "RETURN"
  | "ADJUSTMENT";

export type PhotoStage = "BEFORE" | "AFTER";

export type GalleryStatus = "DRAFT" | "PUBLISHED";
