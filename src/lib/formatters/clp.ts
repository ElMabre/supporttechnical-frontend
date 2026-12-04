import type { PaymentStatus } from "../domain/enums.ts";

export interface FormatClpOptions {
  withCurrency?: boolean;
}

export interface OrderFinancialServiceLine {
  chargedPriceClp: number;
}

export interface OrderFinancialPartLine {
  quantity: number;
  unitCostClp: number;
  unitChargedClp: number;
}

export interface OrderFinancialInput {
  serviceItems: OrderFinancialServiceLine[];
  partItems: OrderFinancialPartLine[];
  deliveryFeeClp: number;
  deliveryCostClp: number;
  depositPaidClp: number;
}

export interface OrderFinancialSummary {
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
}

function toSafeInt(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.trunc(value);
}

/**
 * Formatea un monto entero en pesos chilenos (CLP) sin decimales usando punto como separador de miles.
 */
export function formatClp(
  amount: number,
  options: FormatClpOptions = {}
): string {
  const safe = toSafeInt(amount);
  const isNegative = safe < 0;
  const digits = Math.abs(safe).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const formatted = `${isNegative ? "-" : ""}$${grouped}`;
  return options.withCurrency ? `${formatted} CLP` : formatted;
}

/**
 * Extrae un entero no negativo desde una cadena ingresada por el usuario (ej. "$25.990 CLP" -> 25990).
 */
export function parseClpInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("-")) return 0;
  const digitsOnly = trimmed.replace(/[^\d]/g, "");
  if (!digitsOnly) return 0;
  const parsed = Number.parseInt(digitsOnly, 10);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
}

/**
 * Calcula los totales financieros de una Orden de Servicio según 02-modelo-de-datos.md §4.
 */
export function calculateOrderFinancials(
  input: OrderFinancialInput
): OrderFinancialSummary {
  const servicesTotalClp = input.serviceItems.reduce(
    (acc, item) => acc + Math.max(0, toSafeInt(item.chargedPriceClp)),
    0
  );

  const partsChargedClp = input.partItems.reduce(
    (acc, item) =>
      acc +
      Math.max(0, toSafeInt(item.quantity)) *
        Math.max(0, toSafeInt(item.unitChargedClp)),
    0
  );

  const partsCostClp = input.partItems.reduce(
    (acc, item) =>
      acc +
      Math.max(0, toSafeInt(item.quantity)) *
        Math.max(0, toSafeInt(item.unitCostClp)),
    0
  );

  const deliveryFeeClp = Math.max(0, toSafeInt(input.deliveryFeeClp));
  const deliveryCostClp = Math.max(0, toSafeInt(input.deliveryCostClp));
  const totalChargedClp = servicesTotalClp + partsChargedClp + deliveryFeeClp;
  const netProfitClp = totalChargedClp - partsCostClp - deliveryCostClp;

  const depositPaidClp = toSafeInt(input.depositPaidClp);
  if (depositPaidClp < 0) {
    throw new RangeError("El abono no puede ser negativo.");
  }
  if (depositPaidClp > totalChargedClp) {
    throw new RangeError(
      "El abono no puede superar el total cobrado de la orden."
    );
  }

  const balanceDueClp = totalChargedClp - depositPaidClp;

  let paymentStatus: PaymentStatus;
  if (depositPaidClp === 0) {
    paymentStatus = "PENDING";
  } else if (depositPaidClp >= totalChargedClp && totalChargedClp > 0) {
    paymentStatus = "PAID";
  } else {
    paymentStatus = "PARTIAL";
  }

  return {
    servicesTotalClp,
    partsChargedClp,
    partsCostClp,
    deliveryFeeClp,
    deliveryCostClp,
    totalChargedClp,
    netProfitClp,
    depositPaidClp,
    balanceDueClp,
    paymentStatus,
  };
}

/**
 * Formatea una fecha ISO (UTC) en formato DD/MM/YYYY estable para Chile.
 */
export function formatDateCl(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "—";
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}
