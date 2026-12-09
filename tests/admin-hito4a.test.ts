import test from "node:test";
import assert from "node:assert/strict";
import { apiClient } from "../src/lib/api/client.ts";
import { ApiError } from "../src/lib/api/types.ts";
import { resetMockStore } from "../src/lib/api/mock-store.ts";
import { resolveAdminPageTitle } from "../src/lib/admin/admin-nav.ts";
import {
  computeWarrantyExpiryIso,
  copyTextWithFallback,
  filterClientsForConversion,
  findMatchingClientForRequest,
  formatDateTimeCl,
  groupOrdersByEquipment,
  normalizeSearchText,
  parseSignedClpInput,
  validateClientForm,
  validateConvertRequestInput,
  validateEquipmentForm,
  validateNewOrderForm,
  validateOrderBillingUpdate,
  validateOrderPartInput,
  validateOrderSummaryForm,
} from "../src/lib/admin/hito4a-helpers.ts";

test.beforeEach(() => {
  resetMockStore();
});

test("resolveAdminPageTitle resuelve /admin/ordenes/nueva y /admin/clientes/[id]", () => {
  assert.equal(resolveAdminPageTitle("/admin/ordenes/nueva"), "Nueva Orden");
  assert.equal(resolveAdminPageTitle("/admin/clientes/cli-1"), "Detalle de Cliente");
  assert.equal(resolveAdminPageTitle("/admin/ordenes/ord-1"), "Detalle de Orden");
});

test("clients.list permite búsqueda rápida por nombre, teléfono y equipo asociado", async () => {
  // Busca por marca/modelo de equipo en mock-seed
  const allClients = await apiClient.admin.clients.list();
  assert.ok(allClients.length > 0);

  const firstDetail = await apiClient.admin.clients.getById(allClients[0].id);
  assert.ok(firstDetail.equipments.length > 0);
  const sampleEq = firstDetail.equipments[0];

  const byModel = await apiClient.admin.clients.list(sampleEq.model);
  assert.ok(
    byModel.some((c) => c.id === firstDetail.id),
    `Expected client ${firstDetail.fullName} to match equipment model ${sampleEq.model}`
  );
});

test("findMatchingClientForRequest detecta cliente existente por teléfono normalizado o email", async () => {
  const clients = await apiClient.admin.clients.list();
  const target = clients[0];
  assert.ok(target);

  const matchByPhone = findMatchingClientForRequest(clients, {
    clientPhone: target.phone.replace(/\s+/g, "-"),
    clientEmail: "otro@correo.cl",
  });
  assert.equal(matchByPhone?.id, target.id);

  if (target.email) {
    const matchByEmail = findMatchingClientForRequest(clients, {
      clientPhone: "+56 9 0000 0000",
      clientEmail: target.email.toUpperCase(),
    });
    assert.equal(matchByEmail?.id, target.id);
  }

  const noMatch = findMatchingClientForRequest(clients, {
    clientPhone: "+56 9 1111 2222",
    clientEmail: "nadie@correo.cl",
  });
  assert.equal(noMatch, null);
});

test("validateConvertRequestInput exige marca y modelo solo si no se reutiliza equipo", () => {
  const missingNewEq = validateConvertRequestInput({
    existingEquipmentId: "",
    equipmentBrand: "",
    equipmentModel: "  ",
    orderType: "MAINTENANCE",
  });
  assert.ok(missingNewEq.equipmentBrand);
  assert.ok(missingNewEq.equipmentModel);

  const validExistingEq = validateConvertRequestInput({
    existingEquipmentId: "eq-1",
    equipmentBrand: "",
    equipmentModel: "",
    orderType: "REPAIR",
  });
  assert.deepEqual(validExistingEq, {});

  const validNewEq = validateConvertRequestInput({
    existingEquipmentId: "",
    equipmentBrand: "Lenovo",
    equipmentModel: "ThinkPad T14",
    orderType: "DIAGNOSTIC",
  });
  assert.deepEqual(validNewEq, {});
});

test("validateClientForm y validateEquipmentForm validan campos obligatorios y correo", () => {
  const clientErrors = validateClientForm({
    fullName: " ",
    phone: "123",
    email: "correo-malo",
  });
  assert.ok(clientErrors.fullName);
  assert.ok(clientErrors.phone);
  assert.ok(clientErrors.email);

  assert.deepEqual(
    validateClientForm({
      fullName: "Camila Rojas",
      phone: "+56 9 8765 4321",
      email: "camila@ejemplo.cl",
    }),
    {}
  );

  assert.deepEqual(
    validateClientForm({
      fullName: "Camila Rojas",
      phone: "+56 9 8765 4321",
      email: "",
    }),
    {}
  );

  const eqErrors = validateEquipmentForm({
    category: "NOTEBOOK",
    brand: "",
    model: "",
  });
  assert.ok(eqErrors.brand);
  assert.ok(eqErrors.model);

  assert.deepEqual(
    validateEquipmentForm({
      category: "NOTEBOOK",
      brand: "ASUS",
      model: "ROG Strix G15",
    }),
    {}
  );
});

test("validateNewOrderForm valida cliente/equipo existentes o nuevos y motivo", () => {
  const errorsExisting = validateNewOrderForm({
    clientMode: "existing",
    clientId: "",
    newClientName: "",
    newClientPhone: "",
    newClientEmail: "",
    equipmentMode: "existing",
    equipmentId: "",
    newEquipmentBrand: "",
    newEquipmentModel: "",
    reportedIssue: "   ",
    warrantyDays: "30",
  });
  assert.ok(errorsExisting.clientId);
  assert.ok(errorsExisting.equipmentId);
  assert.ok(errorsExisting.reportedIssue);

  const errorsNew = validateNewOrderForm({
    clientMode: "new",
    clientId: "",
    newClientName: "Ana Pérez",
    newClientPhone: "+56 9 7777 8888",
    newClientEmail: "",
    equipmentMode: "new",
    equipmentId: "",
    newEquipmentBrand: "Sony",
    newEquipmentModel: "PS5 Slim",
    reportedIssue: "Sobrecalentamiento al jugar 20 minutos",
    warrantyDays: "30",
  });
  assert.deepEqual(errorsNew, {});
});

test("validateOrderBillingUpdate rechaza abono superior al total o montos negativos", () => {
  const overpaid = validateOrderBillingUpdate({
    servicesTotalClp: 25000,
    partsChargedClp: 15000,
    deliveryFeeClp: 5000,
    deliveryCostClp: 3000,
    depositPaidClp: 50000,
  });
  assert.ok(overpaid.depositPaidClp);

  const negative = validateOrderBillingUpdate({
    servicesTotalClp: 25000,
    partsChargedClp: 0,
    deliveryFeeClp: -100,
    deliveryCostClp: 0,
    depositPaidClp: 0,
  });
  assert.ok(negative.deliveryFeeClp);

  const ok = validateOrderBillingUpdate({
    servicesTotalClp: 25000,
    partsChargedClp: 15000,
    deliveryFeeClp: 5000,
    deliveryCostClp: 3000,
    depositPaidClp: 45000,
  });
  assert.deepEqual(ok, {});
});

test("validateOrderPartInput previene stock insuficiente y campos vacíos", () => {
  const overStock = validateOrderPartInput({
    sourceType: "INVENTORY",
    inventoryItemId: "inv-1",
    availableStock: 2,
    quantity: 3,
    partNameSnapshot: "",
    unitCostClp: 5000,
    unitChargedClp: 10000,
  });
  assert.ok(overStock.quantity);

  const missingCustomName = validateOrderPartInput({
    sourceType: "CUSTOM_ORDER",
    inventoryItemId: "",
    availableStock: 0,
    quantity: 1,
    partNameSnapshot: "  ",
    unitCostClp: 12000,
    unitChargedClp: 20000,
  });
  assert.ok(missingCustomName.partNameSnapshot);

  const validInventory = validateOrderPartInput({
    sourceType: "INVENTORY",
    inventoryItemId: "inv-1",
    availableStock: 5,
    quantity: 2,
    partNameSnapshot: "",
    unitCostClp: 5000,
    unitChargedClp: 10000,
  });
  assert.deepEqual(validInventory, {});
});

test("computeWarrantyExpiryIso y groupOrdersByEquipment funcionan con precisión", async () => {
  assert.equal(computeWarrantyExpiryIso(null, 30), null);
  assert.equal(computeWarrantyExpiryIso("2026-04-01T12:00:00.000Z", 0), null);
  assert.equal(
    computeWarrantyExpiryIso("2026-04-01T12:00:00.000Z", 30),
    "2026-05-01T12:00:00.000Z"
  );

  const clients = await apiClient.admin.clients.list();
  const detail = await apiClient.admin.clients.getById(clients[0].id);
  const grouped = groupOrdersByEquipment(detail.equipments, detail.orders);
  assert.equal(grouped.length, detail.equipments.length);
  const totalGroupedOrders = grouped.reduce((acc, g) => acc + g.orders.length, 0);
  assert.equal(totalGroupedOrders, detail.orders.length);
});

test("orden CANCELLED es terminal: impide reabrir o quitar/agregar repuestos para evitar doble reintegro", async () => {
  const orders = await apiClient.admin.orders.list();
  const target = orders.find((o) => o.status === "IN_PROGRESS");
  assert.ok(target);

  const inventory = await apiClient.admin.inventory.list();
  const invItem = inventory.find((i) => i.stockQuantity >= 2);
  assert.ok(invItem);
  const initialStock = invItem.stockQuantity;

  const afterAdd = await apiClient.admin.orders.addPartItem(target.id, {
    sourceType: "INVENTORY",
    inventoryItemId: invItem.id,
    quantity: 1,
    unitChargedClp: invItem.referencePriceClp,
  });
  const addedPart = afterAdd.partItems.at(-1);
  assert.ok(addedPart);

  // Cancelar reintegra stock una sola vez
  await apiClient.admin.orders.update(target.id, { status: "CANCELLED" });
  const stockAfterCancel = (await apiClient.admin.inventory.list()).find(
    (i) => i.id === invItem.id
  )?.stockQuantity;
  assert.equal(stockAfterCancel, initialStock);

  // Reabrir desde CANCELLED debe rechazarse con 409
  await assert.rejects(
    () => apiClient.admin.orders.update(target.id, { status: "IN_PROGRESS" }),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );

  // Quitar repuesto en orden CANCELLED debe rechazarse con 409 (sin doble reintegro)
  await assert.rejects(
    () => apiClient.admin.orders.removePartItem(target.id, addedPart.id),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );

  // Agregar repuesto en orden CANCELLED debe rechazarse con 409
  await assert.rejects(
    () =>
      apiClient.admin.orders.addPartItem(target.id, {
        sourceType: "CUSTOM_ORDER",
        partNameSnapshot: "Ventilador extra",
        quantity: 1,
        unitCostClp: 5000,
        unitChargedClp: 10000,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );

  const stockFinal = (await apiClient.admin.inventory.list()).find(
    (i) => i.id === invItem.id
  )?.stockQuantity;
  assert.equal(stockFinal, initialStock);
});

test("parseSignedClpInput detecta negativos y vacíos; validateOrderPartInput rechaza cobro vacío o negativo", () => {
  assert.equal(parseSignedClpInput(""), null);
  assert.equal(parseSignedClpInput("   "), null);
  assert.equal(parseSignedClpInput("-5000"), -5000);
  assert.equal(parseSignedClpInput("-$12.500"), -12500);
  assert.equal(parseSignedClpInput("$25.000 CLP"), 25000);

  const emptyPriceErr = validateOrderPartInput({
    sourceType: "CUSTOM_ORDER",
    inventoryItemId: "",
    availableStock: 0,
    quantity: 1,
    partNameSnapshot: "Teclado OEM",
    unitCostClp: 10000,
    unitChargedClp: null,
  });
  assert.ok(emptyPriceErr.unitChargedClp);

  const negativeCostErr = validateOrderPartInput({
    sourceType: "CUSTOM_ORDER",
    inventoryItemId: "",
    availableStock: 0,
    quantity: 1,
    partNameSnapshot: "Teclado OEM",
    unitCostClp: -2000,
    unitChargedClp: 15000,
  });
  assert.ok(negativeCostErr.unitCostClp);
});

test("validateConvertRequestInput exige existingClientId cuando clientMode es reuse", () => {
  const err = validateConvertRequestInput({
    clientMode: "reuse",
    existingClientId: "",
    existingEquipmentId: "",
    equipmentBrand: "Lenovo",
    equipmentModel: "IdeaPad",
    orderType: "MAINTENANCE",
  });
  assert.ok(err.existingClientId);
});

test("validateOrderSummaryForm valida reportedIssue y warrantyDays", () => {
  const err = validateOrderSummaryForm({
    reportedIssue: "  ",
    warrantyDays: "-10",
  });
  assert.ok(err.reportedIssue);
  assert.ok(err.warrantyDays);

  assert.deepEqual(
    validateOrderSummaryForm({
      reportedIssue: "Sobrecalentamiento",
      warrantyDays: "30",
    }),
    {}
  );
});

test("copyTextWithFallback usa fallback si clipboard rechaza y lanza error si fallback retorna false", async () => {
  let fallbackCopied: string | null = null;
  await copyTextWithFallback("Resumen ST-2026-0001", {
    writeClipboard: async () => {
      throw new Error("Permission denied");
    },
    execFallbackCopy: (text) => {
      fallbackCopied = text;
      return true;
    },
  });
  assert.equal(fallbackCopied, "Resumen ST-2026-0001");

  await assert.rejects(() =>
    copyTextWithFallback("Resumen ST-2026-0001", {
      writeClipboard: async () => {
        throw new Error("Permission denied");
      },
      execFallbackCopy: () => false,
    })
  );
});

test("filterClientsForConversion filtra clientes sin distinguir mayúsculas, tildes ni formato de teléfono", async () => {
  assert.equal(normalizeSearchText("Matías Guzmán"), "matias guzman");
  assert.equal(normalizeSearchText("  SOFÍA ÑÚÑEZ  "), "sofia nunez");

  const sampleClients = [
    {
      id: "c1",
      fullName: "Matías Guzmán",
      phone: "+56 9 8765 4321",
      email: "matias.guzman@ejemplo.cl",
      notes: null,
      createdAt: "2026-03-01T10:00:00.000Z",
      updatedAt: "2026-03-01T10:00:00.000Z",
    },
    {
      id: "c2",
      fullName: "Sofía Muñoz",
      phone: "+56 9 4455 6677",
      email: "sofia.munoz@correo.cl",
      notes: null,
      createdAt: "2026-03-02T10:00:00.000Z",
      updatedAt: "2026-03-02T10:00:00.000Z",
    },
  ];

  // Búsqueda sin tildes y minúsculas
  assert.deepEqual(
    filterClientsForConversion(sampleClients, "matias").map((c) => c.id),
    ["c1"]
  );
  assert.deepEqual(
    filterClientsForConversion(sampleClients, "SOFIA MUNOZ").map((c) => c.id),
    ["c2"]
  );

  // Búsqueda por dígitos de teléfono sin espacios
  assert.deepEqual(
    filterClientsForConversion(sampleClients, "944556677").map((c) => c.id),
    ["c2"]
  );

  // Búsqueda por correo
  assert.deepEqual(
    filterClientsForConversion(sampleClients, "ejemplo.cl").map((c) => c.id),
    ["c1"]
  );

  // Query vacía retorna todos
  assert.equal(filterClientsForConversion(sampleClients, "   ").length, 2);
});

test("formatDateTimeCl formatea fecha y hora válidas en horario Chile y retorna guión en vacíos", () => {
  assert.equal(formatDateTimeCl(null), "—");
  assert.equal(formatDateTimeCl("invalida"), "—");
  const formatted = formatDateTimeCl("2026-05-15T18:30:00.000Z");
  assert.match(formatted, /^\d{2}\/\d{2}\/\d{4}\s·\s\d{2}:\d{2}$/);
});
