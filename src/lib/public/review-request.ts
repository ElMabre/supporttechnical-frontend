import type {
  CreateReviewRequestPayload,
  DeliveryMode,
  EquipmentCategory,
  PublicServiceDto,
} from "../api/types.ts";
import { EQUIPMENT_CATEGORIES } from "../domain/labels.ts";

export interface ReviewRequestFormValues {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  equipmentCategory: EquipmentCategory;
  serviceId: string;
  deliveryMode: DeliveryMode;
  serviceAddress: string;
  problemDescription: string;
  website: string;
}

export type ReviewRequestFieldErrors = Partial<
  Record<keyof ReviewRequestFormValues, string>
>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isHomeDeliveryMode(mode: DeliveryMode): boolean {
  return mode !== "IN_PERSON";
}

export function isValidEquipmentCategory(
  value: string | null | undefined
): value is EquipmentCategory {
  return Boolean(
    value && EQUIPMENT_CATEGORIES.includes(value as EquipmentCategory)
  );
}

export function resolveInitialReviewForm(
  params: { servicio?: string | null; categoria?: string | null },
  activeServices: PublicServiceDto[]
): Pick<ReviewRequestFormValues, "serviceId" | "equipmentCategory"> {
  const rawService = params.servicio?.trim() || "";
  const rawCategory = params.categoria?.trim() || "";

  const matchedService = rawService
    ? activeServices.find(
        (item) => item.id === rawService || item.slug === rawService
      )
    : undefined;

  if (matchedService) {
    return {
      serviceId: matchedService.id,
      equipmentCategory: isValidEquipmentCategory(rawCategory)
        ? rawCategory
        : matchedService.category,
    };
  }

  return {
    serviceId: "",
    equipmentCategory: isValidEquipmentCategory(rawCategory)
      ? rawCategory
      : "NOTEBOOK",
  };
}

export function validateReviewRequestForm(
  values: ReviewRequestFormValues
): ReviewRequestFieldErrors {
  const errors: ReviewRequestFieldErrors = {};

  if (values.clientName.trim().length < 2) {
    errors.clientName = "Ingresa tu nombre completo (mínimo 2 caracteres).";
  }

  const email = values.clientEmail.trim();
  if (!email || !EMAIL_PATTERN.test(email)) {
    errors.clientEmail = "Ingresa un correo electrónico válido.";
  }

  const phoneDigits = values.clientPhone.replace(/[^\d]/g, "");
  if (phoneDigits.length < 8) {
    errors.clientPhone =
      "Ingresa un teléfono o WhatsApp válido (al menos 8 dígitos).";
  }

  if (values.problemDescription.trim().length < 10) {
    errors.problemDescription =
      "Describe brevemente el problema o mantención que necesitas (mínimo 10 caracteres).";
  }

  return errors;
}

export function buildReviewRequestPayload(
  values: ReviewRequestFormValues
): CreateReviewRequestPayload {
  const cleanAddress = values.serviceAddress.trim();
  return {
    clientName: values.clientName.trim(),
    clientEmail: values.clientEmail.trim(),
    clientPhone: values.clientPhone.trim(),
    equipmentCategory: values.equipmentCategory,
    deliveryMode: values.deliveryMode,
    serviceAddress: isHomeDeliveryMode(values.deliveryMode)
      ? cleanAddress || null
      : null,
    serviceId: values.serviceId.trim() || null,
    problemDescription: values.problemDescription.trim(),
    website: values.website,
  };
}
