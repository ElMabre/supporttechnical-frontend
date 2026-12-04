import type { EquipmentCategory, OrderStatus } from "../domain/enums.ts";
import {
  EQUIPMENT_CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
} from "../domain/labels.ts";
import { formatClp } from "./clp.ts";

export interface OrderWhatsappServiceLine {
  name: string;
  chargedPriceClp: number;
}

export interface OrderWhatsappPartLine {
  name: string;
  quantity: number;
  subtotalClp: number;
}

export interface OrderWhatsappSummaryInput {
  clientName: string;
  orderCode: string;
  equipmentBrand: string;
  equipmentModel: string;
  equipmentCategory: EquipmentCategory;
  status: OrderStatus;
  services: OrderWhatsappServiceLine[];
  parts: OrderWhatsappPartLine[];
  deliveryFeeClp: number;
  totalChargedClp: number;
  depositPaidClp: number;
  balanceDueClp: number;
  warrantyDays: number | null;
}

export interface SocialCaptionInput {
  equipmentCategory: EquipmentCategory;
  equipmentBrand: string;
  equipmentModel: string;
  workSummary: string;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const encoded = encodeURIComponent(message.trim());
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildServiceWhatsappMessage(
  baseMessage: string,
  serviceName?: string | null
): string {
  const cleanName = serviceName?.trim();
  if (cleanName) {
    return `Hola, quiero consultar por ${cleanName}`;
  }
  return baseMessage.trim() || "Hola, quiero consultar por un servicio técnico.";
}

/**
 * Genera el resumen oficial copiable para WhatsApp (04-pantallas-y-flujos.md §4.1).
 */
export function buildOrderWhatsappSummary(
  input: OrderWhatsappSummaryInput
): string {
  const categoryLabel =
    EQUIPMENT_CATEGORY_LABELS[input.equipmentCategory] ?? input.equipmentCategory;
  const statusLabel = ORDER_STATUS_LABELS[input.status] ?? input.status;

  const detailLines: string[] = [];

  for (const service of input.services) {
    detailLines.push(
      `- ${service.name}: ${formatClp(service.chargedPriceClp, { withCurrency: true })}`
    );
  }

  for (const part of input.parts) {
    detailLines.push(
      `- ${part.name} (x${part.quantity}): ${formatClp(part.subtotalClp, { withCurrency: true })}`
    );
  }

  if (input.deliveryFeeClp > 0) {
    detailLines.push(
      `- Traslado a domicilio: ${formatClp(input.deliveryFeeClp, { withCurrency: true })}`
    );
  }

  if (detailLines.length === 0) {
    detailLines.push("- Evaluación técnica en curso");
  }

  const lines: string[] = [
    `Hola ${input.clientName}, te comparto el resumen de tu equipo en SupportTechnical:`,
    "",
    `Orden: ${input.orderCode}`,
    `Equipo: ${input.equipmentBrand} ${input.equipmentModel} (${categoryLabel})`,
    `Estado: ${statusLabel}`,
    "",
    "Detalle de trabajos:",
    ...detailLines,
    "",
    `Total: ${formatClp(input.totalChargedClp, { withCurrency: true })}`,
    `Abonado: ${formatClp(input.depositPaidClp, { withCurrency: true })}`,
    `Saldo pendiente: ${formatClp(input.balanceDueClp, { withCurrency: true })}`,
  ];

  if (input.warrantyDays && input.warrantyDays > 0) {
    lines.push(
      `Garantía del servicio: ${input.warrantyDays} días desde la entrega.`
    );
  }

  lines.push(
    "",
    "Cualquier duda me escribes por aquí. ¡Gracias por confiar en SupportTechnical!"
  );

  return lines.join("\n");
}

/**
 * Genera la plantilla sugerida del Paquete para Redes Sociales (04-pantallas-y-flujos.md §4.2).
 */
export function buildSocialCaption(input: SocialCaptionInput): string {
  const categoryLabel =
    EQUIPMENT_CATEGORY_LABELS[input.equipmentCategory] ?? input.equipmentCategory;
  const summary =
    input.workSummary.trim() || "Mantención técnica y limpieza interna completa";

  return [
    "¡Antes y después en SupportTechnical!",
    `Equipo: ${categoryLabel} ${input.equipmentBrand} ${input.equipmentModel}`,
    `Trabajo realizado: ${summary}`,
    "",
    "¿Tu equipo se calienta, hace ruido o necesita mantención? Escríbenos por WhatsApp o solicita una revisión en supporttechnical.cl",
    "",
    "#SupportTechnical #ServicioTecnico #MantencionPC #ReparacionNotebooks #Chile",
  ].join("\n");
}
