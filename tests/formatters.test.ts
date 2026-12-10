import test from "node:test";
import assert from "node:assert/strict";

import {
  formatClp,
  parseClpInput,
  calculateOrderFinancials,
  formatDateCl,
} from "../src/lib/formatters/clp.ts";
import {
  DEFAULT_WHATSAPP_MESSAGE,
  DEFAULT_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  buildWhatsappUrl,
  buildServiceWhatsappMessage,
  buildOrderWhatsappSummary,
  buildSocialCaption,
} from "../src/lib/formatters/whatsapp.ts";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  DELIVERY_MODE_LABELS,
  EQUIPMENT_CATEGORY_LABELS,
} from "../src/lib/domain/labels.ts";

test("formatClp formatea enteros CLP sin decimales con separador de miles punto", () => {
  assert.equal(formatClp(0), "$0");
  assert.equal(formatClp(25000), "$25.000");
  assert.equal(formatClp(140000, { withCurrency: true }), "$140.000 CLP");
  assert.equal(formatClp(12450000), "$12.450.000");
  assert.equal(formatClp(25000.89), "$25.000");
  assert.equal(formatClp(Number.NaN), "$0");
  assert.equal(formatClp(-15000), "-$15.000");
});

test("parseClpInput extrae enteros no negativos desde texto ingresado por el usuario", () => {
  assert.equal(parseClpInput("$25.990 CLP"), 25990);
  assert.equal(parseClpInput("  140.000 "), 140000);
  assert.equal(parseClpInput(""), 0);
  assert.equal(parseClpInput("-500"), 0);
  assert.equal(parseClpInput("abc"), 0);
});

test("calculateOrderFinancials calcula totales, ganancia neta, saldo y estado PARTIAL", () => {
  const result = calculateOrderFinancials({
    serviceItems: [{ chargedPriceClp: 25000 }, { chargedPriceClp: 10000 }],
    partItems: [{ quantity: 2, unitCostClp: 8000, unitChargedClp: 15000 }],
    deliveryFeeClp: 5000,
    deliveryCostClp: 3000,
    depositPaidClp: 20000,
  });

  assert.equal(result.servicesTotalClp, 35000);
  assert.equal(result.partsChargedClp, 30000);
  assert.equal(result.partsCostClp, 16000);
  assert.equal(result.totalChargedClp, 70000);
  assert.equal(result.netProfitClp, 51000);
  assert.equal(result.balanceDueClp, 50000);
  assert.equal(result.paymentStatus, "PARTIAL");
});

test("calculateOrderFinancials deriva PENDING y PAID y rechaza abonos fuera de rango", () => {
  const pending = calculateOrderFinancials({
    serviceItems: [{ chargedPriceClp: 25000 }],
    partItems: [],
    deliveryFeeClp: 0,
    deliveryCostClp: 0,
    depositPaidClp: 0,
  });
  assert.equal(pending.paymentStatus, "PENDING");
  assert.equal(pending.balanceDueClp, 25000);

  const paid = calculateOrderFinancials({
    serviceItems: [{ chargedPriceClp: 25000 }],
    partItems: [],
    deliveryFeeClp: 0,
    deliveryCostClp: 0,
    depositPaidClp: 25000,
  });
  assert.equal(paid.paymentStatus, "PAID");
  assert.equal(paid.balanceDueClp, 0);

  assert.throws(
    () =>
      calculateOrderFinancials({
        serviceItems: [{ chargedPriceClp: 25000 }],
        partItems: [],
        deliveryFeeClp: 0,
        deliveryCostClp: 0,
        depositPaidClp: -100,
      }),
    RangeError
  );

  assert.throws(
    () =>
      calculateOrderFinancials({
        serviceItems: [{ chargedPriceClp: 25000 }],
        partItems: [],
        deliveryFeeClp: 0,
        deliveryCostClp: 0,
        depositPaidClp: 30000,
      }),
    RangeError
  );
});

test("formatDateCl formatea fechas ISO en español de Chile sin lanzar error en vacíos", () => {
  assert.equal(formatDateCl(null), "—");
  assert.equal(formatDateCl(undefined), "—");
  assert.match(formatDateCl("2026-11-15T14:30:00.000Z"), /15\/11\/2026|15-11-2026/);
});

test("buildWhatsappUrl y buildServiceWhatsappMessage construyen enlaces y mensajes prellenados", () => {
  const message = buildServiceWhatsappMessage(
    "Hola, quiero consultar por un servicio técnico.",
    "Mantención Completa de Notebook"
  );
  assert.equal(
    message,
    "Hola, quiero consultar por Mantención Completa de Notebook"
  );

  const url = buildWhatsappUrl("+56 9 8765-4321", message);
  assert.equal(
    url,
    "https://wa.me/56987654321?text=Hola%2C%20quiero%20consultar%20por%20Mantenci%C3%B3n%20Completa%20de%20Notebook"
  );

  // Fallback por defecto de número y mensaje cuando llegan vacíos
  assert.equal(DEFAULT_WHATSAPP_NUMBER, "56928334850");
  assert.equal(
    DEFAULT_WHATSAPP_MESSAGE,
    "Hola, vengo desde supporttechnical.cl y necesito cotizar una mantención o revisión para mi equipo."
  );
  assert.equal(
    buildWhatsAppUrl("", "   "),
    `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(DEFAULT_WHATSAPP_MESSAGE)}`
  );
  assert.equal(
    buildServiceWhatsappMessage("", null),
    DEFAULT_WHATSAPP_MESSAGE
  );
});

test("buildOrderWhatsappSummary incluye traslado solo si deliveryFeeClp > 0 y omite garantía si es 0/null", () => {
  const withDelivery = buildOrderWhatsappSummary({
    clientName: "Camila Rojas",
    orderCode: "ST-2026-0014",
    equipmentBrand: "Lenovo",
    equipmentModel: "IdeaPad Gaming 3",
    equipmentCategory: "NOTEBOOK",
    status: "READY_FOR_PICKUP",
    services: [{ name: "Mantención completa", chargedPriceClp: 25000 }],
    parts: [{ name: "SSD NVMe 500GB", quantity: 1, subtotalClp: 45000 }],
    deliveryFeeClp: 5000,
    totalChargedClp: 75000,
    depositPaidClp: 20000,
    balanceDueClp: 55000,
    warrantyDays: 30,
  });

  assert.match(withDelivery, /Hola Camila Rojas/);
  assert.match(withDelivery, /Orden: ST-2026-0014/);
  assert.match(withDelivery, /Traslado a domicilio: \$5\.000 CLP/);
  assert.match(withDelivery, /Total: \$75\.000 CLP/);
  assert.match(withDelivery, /Saldo pendiente: \$55\.000 CLP/);
  assert.match(withDelivery, /Garantía del servicio: 30 días desde la entrega\./);

  const withoutDelivery = buildOrderWhatsappSummary({
    clientName: "Matías Vera",
    orderCode: "ST-2026-0015",
    equipmentBrand: "Sony",
    equipmentModel: "PlayStation 5",
    equipmentCategory: "CONSOLE",
    status: "IN_PROGRESS",
    services: [{ name: "Limpieza interna consola", chargedPriceClp: 35000 }],
    parts: [],
    deliveryFeeClp: 0,
    totalChargedClp: 35000,
    depositPaidClp: 0,
    balanceDueClp: 35000,
    warrantyDays: null,
  });

  assert.doesNotMatch(withoutDelivery, /Traslado a domicilio/);
  assert.doesNotMatch(withoutDelivery, /Garantía del servicio/);
});

test("buildSocialCaption genera plantilla oficial de Paquete para Redes Sociales", () => {
  const caption = buildSocialCaption({
    equipmentCategory: "NOTEBOOK",
    equipmentBrand: "Asus",
    equipmentModel: "TUF F15",
    workSummary: "Limpieza de disipadores y cambio de pasta térmica",
  });

  assert.match(caption, /¡Antes y después en SupportTechnical!/);
  assert.match(caption, /Equipo: Notebook Asus TUF F15/);
  assert.match(caption, /supporttechnical\.cl/);
  assert.match(caption, /#SupportTechnical/);
});

test("etiquetas de dominio cubren todos los enums oficiales", () => {
  assert.equal(Object.keys(ORDER_STATUS_LABELS).length, 8);
  assert.equal(Object.keys(PAYMENT_STATUS_LABELS).length, 3);
  assert.equal(Object.keys(DELIVERY_MODE_LABELS).length, 4);
  assert.equal(Object.keys(EQUIPMENT_CATEGORY_LABELS).length, 6);
  assert.equal(ORDER_STATUS_LABELS.READY_FOR_PICKUP, "Listo para Retiro");
  assert.equal(ORDER_STATUS_LABELS.CANCELLED, "Cancelado / No Reparado");
});
