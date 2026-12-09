import type {
  Client,
  Equipment,
  EquipmentCategory,
  OrderType,
  PartSourceType,
  ServiceOrderSummaryDto,
} from "../api/types.ts";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

/**
 * Normaliza texto para búsqueda insensible a mayúsculas, tildes y espacios sobrantes.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra clientes por nombre, teléfono (con o sin formato) o correo, sin distinguir mayúsculas ni tildes.
 */
export function filterClientsForConversion<
  T extends Pick<Client, "fullName" | "phone" | "email">,
>(clients: T[], query: string): T[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return clients;
  const queryDigits = normalizePhoneDigits(query);

  return clients.filter((client) => {
    const haystack = normalizeSearchText(
      `${client.fullName} ${client.phone} ${client.email ?? ""}`
    );
    if (haystack.includes(normalizedQuery)) return true;
    if (queryDigits.length >= 3) {
      return normalizePhoneDigits(client.phone).includes(queryDigits);
    }
    return false;
  });
}

/**
 * Formatea una fecha ISO con fecha y hora (DD/MM/YYYY · HH:mm) en horario Chile (America/Santiago).
 */
export function formatDateTimeCl(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "—";

  const parts = new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(parsed);

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const day = getPart("day");
  const month = getPart("month");
  const year = getPart("year");
  const hour = getPart("hour");
  const minute = getPart("minute");

  if (!day || !month || !year || !hour || !minute) return "—";
  return `${day}/${month}/${year} · ${hour}:${minute}`;
}

/**
 * Parsea un monto entero CLP preservando signo para permitir validación explícita de negativos y vacíos.
 * Devuelve null si la entrada está vacía o no contiene dígitos.
 */
export function parseSignedClpInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const isNegative = trimmed.startsWith("-");
  const digitsOnly = trimmed.replace(/[^\d]/g, "");
  if (!digitsOnly) return null;
  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isSafeInteger(parsed)) return null;
  return isNegative ? -parsed : parsed;
}

export function findMatchingClientForRequest<
  T extends Pick<Client, "phone" | "email">,
>(
  clients: T[],
  request: { clientPhone: string; clientEmail: string }
): T | null {
  const reqPhoneDigits = normalizePhoneDigits(request.clientPhone);
  const reqEmail = request.clientEmail.trim().toLowerCase();

  return (
    clients.find((client) => {
      const clientPhoneDigits = normalizePhoneDigits(client.phone);
      const phoneMatch =
        reqPhoneDigits.length >= 8 &&
        clientPhoneDigits.length >= 8 &&
        clientPhoneDigits === reqPhoneDigits;
      const emailMatch =
        reqEmail.length > 0 &&
        client.email !== null &&
        client.email.trim().toLowerCase() === reqEmail;
      return phoneMatch || emailMatch;
    }) ?? null
  );
}

export interface ConvertRequestFormErrors {
  existingClientId?: string;
  equipmentBrand?: string;
  equipmentModel?: string;
  orderType?: string;
}

export function validateConvertRequestInput(input: {
  clientMode?: "reuse" | "create";
  existingClientId?: string;
  existingEquipmentId: string;
  equipmentBrand: string;
  equipmentModel: string;
  orderType: OrderType | "";
}): ConvertRequestFormErrors {
  const errors: ConvertRequestFormErrors = {};

  if (input.clientMode === "reuse" && !input.existingClientId) {
    errors.existingClientId = "Selecciona un cliente existente o crea uno nuevo.";
  }

  if (!input.orderType) {
    errors.orderType = "Selecciona el tipo de trabajo.";
  }

  if (!input.existingEquipmentId) {
    if (!input.equipmentBrand.trim()) {
      errors.equipmentBrand = "Ingresa la marca del equipo.";
    }
    if (!input.equipmentModel.trim()) {
      errors.equipmentModel = "Ingresa el modelo del equipo.";
    }
  }

  return errors;
}

export interface ClientFormErrors {
  fullName?: string;
  phone?: string;
  email?: string;
}

export function validateClientForm(input: {
  fullName: string;
  phone: string;
  email: string;
}): ClientFormErrors {
  const errors: ClientFormErrors = {};

  if (!input.fullName.trim()) {
    errors.fullName = "El nombre completo es obligatorio.";
  }

  const phoneDigits = normalizePhoneDigits(input.phone);
  if (phoneDigits.length < 8) {
    errors.phone = "Ingresa un teléfono de contacto válido (mínimo 8 dígitos).";
  }

  const trimmedEmail = input.email.trim();
  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "El formato del correo electrónico no es válido.";
  }

  return errors;
}

export interface EquipmentFormErrors {
  category?: string;
  brand?: string;
  model?: string;
}

export function validateEquipmentForm(input: {
  category: EquipmentCategory | "";
  brand: string;
  model: string;
}): EquipmentFormErrors {
  const errors: EquipmentFormErrors = {};

  if (!input.category) {
    errors.category = "Selecciona una categoría de equipo.";
  }
  if (!input.brand.trim()) {
    errors.brand = "La marca es obligatoria.";
  }
  if (!input.model.trim()) {
    errors.model = "El modelo es obligatorio.";
  }

  return errors;
}

export interface NewOrderFormErrors {
  clientId?: string;
  newClientName?: string;
  newClientPhone?: string;
  newClientEmail?: string;
  equipmentId?: string;
  newEquipmentBrand?: string;
  newEquipmentModel?: string;
  reportedIssue?: string;
  warrantyDays?: string;
}

export function validateNewOrderForm(input: {
  clientMode: "existing" | "new";
  clientId: string;
  newClientName: string;
  newClientPhone: string;
  newClientEmail: string;
  equipmentMode: "existing" | "new";
  equipmentId: string;
  newEquipmentBrand: string;
  newEquipmentModel: string;
  reportedIssue: string;
  warrantyDays: string;
}): NewOrderFormErrors {
  const errors: NewOrderFormErrors = {};

  if (input.clientMode === "existing") {
    if (!input.clientId) {
      errors.clientId = "Selecciona un cliente existente o crea uno nuevo.";
    }
  } else {
    const clientErr = validateClientForm({
      fullName: input.newClientName,
      phone: input.newClientPhone,
      email: input.newClientEmail,
    });
    if (clientErr.fullName) errors.newClientName = clientErr.fullName;
    if (clientErr.phone) errors.newClientPhone = clientErr.phone;
    if (clientErr.email) errors.newClientEmail = clientErr.email;
  }

  const effectiveEquipmentMode =
    input.clientMode === "new" ? "new" : input.equipmentMode;

  if (effectiveEquipmentMode === "existing") {
    if (!input.equipmentId) {
      errors.equipmentId = "Selecciona un equipo registrado o registra uno nuevo.";
    }
  } else {
    if (!input.newEquipmentBrand.trim()) {
      errors.newEquipmentBrand = "Ingresa la marca del equipo.";
    }
    if (!input.newEquipmentModel.trim()) {
      errors.newEquipmentModel = "Ingresa el modelo del equipo.";
    }
  }

  if (!input.reportedIssue.trim()) {
    errors.reportedIssue = "Describe el motivo o falla reportada por el cliente.";
  }

  if (input.warrantyDays.trim() !== "") {
    const parsedDays = Number(input.warrantyDays);
    if (!Number.isInteger(parsedDays) || parsedDays < 0 || parsedDays > 730) {
      errors.warrantyDays = "Ingresa días de garantía válidos (0 a 730).";
    }
  }

  return errors;
}

export interface OrderBillingErrors {
  deliveryFeeClp?: string;
  deliveryCostClp?: string;
  depositPaidClp?: string;
}

export function validateOrderBillingUpdate(input: {
  servicesTotalClp: number;
  partsChargedClp: number;
  deliveryFeeClp: number;
  deliveryCostClp: number;
  depositPaidClp: number;
}): OrderBillingErrors {
  const errors: OrderBillingErrors = {};

  if (!Number.isFinite(input.deliveryFeeClp) || input.deliveryFeeClp < 0) {
    errors.deliveryFeeClp = "El cargo de traslado no puede ser negativo.";
  }
  if (!Number.isFinite(input.deliveryCostClp) || input.deliveryCostClp < 0) {
    errors.deliveryCostClp = "El costo real de traslado no puede ser negativo.";
  }

  const nextTotal =
    Math.max(0, Math.trunc(input.servicesTotalClp)) +
    Math.max(0, Math.trunc(input.partsChargedClp)) +
    Math.max(0, Math.trunc(input.deliveryFeeClp));

  if (!Number.isFinite(input.depositPaidClp) || input.depositPaidClp < 0) {
    errors.depositPaidClp = "El monto abonado no puede ser negativo.";
  } else if (Math.trunc(input.depositPaidClp) > nextTotal) {
    errors.depositPaidClp =
      "El abono no puede superar el total cobrado de la orden.";
  }

  return errors;
}

export interface OrderPartInputErrors {
  inventoryItemId?: string;
  partNameSnapshot?: string;
  quantity?: string;
  unitCostClp?: string;
  unitChargedClp?: string;
}

export function validateOrderPartInput(input: {
  sourceType: PartSourceType;
  inventoryItemId: string;
  availableStock: number;
  quantity: number;
  partNameSnapshot: string;
  unitCostClp: number | null;
  unitChargedClp: number | null;
}): OrderPartInputErrors {
  const errors: OrderPartInputErrors = {};
  const qty = Math.trunc(input.quantity);

  if (!Number.isFinite(input.quantity) || qty <= 0) {
    errors.quantity = "La cantidad debe ser al menos 1.";
  }

  if (input.sourceType === "INVENTORY") {
    if (!input.inventoryItemId) {
      errors.inventoryItemId = "Selecciona un ítem del inventario.";
    } else if (qty > input.availableStock) {
      errors.quantity = `Stock insuficiente. Disponible: ${input.availableStock}.`;
    }
  } else {
    if (!input.partNameSnapshot.trim()) {
      errors.partNameSnapshot = "Ingresa el nombre del Repuesto Bajo Pedido.";
    }
    if (
      input.unitCostClp !== null &&
      (!Number.isFinite(input.unitCostClp) || input.unitCostClp < 0)
    ) {
      errors.unitCostClp = "El costo de compra no puede ser negativo.";
    }
  }

  if (input.unitChargedClp === null) {
    errors.unitChargedClp = "Ingresa el precio cobrado unitario en CLP.";
  } else if (
    !Number.isFinite(input.unitChargedClp) ||
    input.unitChargedClp < 0
  ) {
    errors.unitChargedClp = "El precio cobrado no puede ser negativo.";
  }

  return errors;
}

export interface OrderSummaryFormErrors {
  reportedIssue?: string;
  warrantyDays?: string;
}

export function validateOrderSummaryForm(input: {
  reportedIssue: string;
  warrantyDays: string;
}): OrderSummaryFormErrors {
  const errors: OrderSummaryFormErrors = {};
  if (!input.reportedIssue.trim()) {
    errors.reportedIssue = "El motivo reportado por el cliente es obligatorio.";
  }
  if (input.warrantyDays.trim() !== "") {
    const parsedDays = Number(input.warrantyDays);
    if (!Number.isInteger(parsedDays) || parsedDays < 0 || parsedDays > 730) {
      errors.warrantyDays = "Ingresa días de garantía válidos (0 a 730).";
    }
  }
  return errors;
}

export async function copyTextWithFallback(
  text: string,
  deps?: {
    writeClipboard?: (value: string) => Promise<void>;
    execFallbackCopy?: (value: string) => boolean;
  }
): Promise<void> {
  const writeClipboard =
    deps?.writeClipboard ??
    (typeof navigator !== "undefined" && navigator.clipboard?.writeText
      ? (val: string) => navigator.clipboard.writeText(val)
      : null);

  if (writeClipboard) {
    try {
      await writeClipboard(text);
      return;
    } catch {
      // Intenta fallback cuando el navegador restringe Clipboard API (ej. HTTP local)
    }
  }

  const execFallback =
    deps?.execFallbackCopy ??
    ((val: string) => {
      if (typeof document === "undefined") return false;
      const textarea = document.createElement("textarea");
      textarea.value = val;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    });

  const ok = execFallback(text);
  if (!ok) {
    throw new Error("No se pudo copiar al portapapeles.");
  }
}

export function computeWarrantyExpiryIso(
  deliveredAt: string | null | undefined,
  warrantyDays: number | null | undefined
): string | null {
  if (!deliveredAt || !warrantyDays || warrantyDays <= 0) return null;
  const start = new Date(deliveredAt);
  if (Number.isNaN(start.getTime())) return null;
  const expiry = new Date(start.getTime() + Math.trunc(warrantyDays) * 86_400_000);
  return expiry.toISOString();
}

export interface EquipmentOrderGroup {
  equipment: Equipment;
  orders: ServiceOrderSummaryDto[];
}

export function groupOrdersByEquipment(
  equipments: Equipment[],
  orders: ServiceOrderSummaryDto[]
): EquipmentOrderGroup[] {
  const ordersByEqId = new Map<string, ServiceOrderSummaryDto[]>();
  for (const order of orders) {
    const existing = ordersByEqId.get(order.equipmentId);
    if (existing) {
      existing.push(order);
    } else {
      ordersByEqId.set(order.equipmentId, [order]);
    }
  }

  return equipments.map((equipment) => ({
    equipment,
    orders: ordersByEqId.get(equipment.id) ?? [],
  }));
}
