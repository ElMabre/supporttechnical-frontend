import test from "node:test";
import assert from "node:assert/strict";

import { apiClient } from "../src/lib/api/client.ts";
import { ApiError } from "../src/lib/api/types.ts";
import {
  resetMockStore,
  subscribeMockStore,
} from "../src/lib/api/mock-store.ts";

test.beforeEach(() => {
  resetMockStore();
});

test("public.getServices oculta referencePriceClp cuando showPublicPrice es false y filtra inactivos", async () => {
  const publicServices = await apiClient.public.getServices();
  const adminServices = await apiClient.admin.services.list();

  assert.ok(publicServices.length > 0);
  assert.ok(adminServices.length > publicServices.length);

  for (const service of publicServices) {
    assert.equal("referencePriceClp" in service, false);
    if (!service.showPublicPrice) {
      assert.equal(service.publicPriceClp, null);
    }
  }

  // Activar showPublicPrice en el CMS expone solo publicPriceClp
  const target = adminServices.find((s) => s.isActive && !s.showPublicPrice);
  assert.ok(target);
  await apiClient.admin.services.update(target.id, { showPublicPrice: true });

  const updated = await apiClient.public.getServiceBySlug(target.slug);
  assert.equal(updated.showPublicPrice, true);
  assert.equal(updated.publicPriceClp, target.referencePriceClp);
});

test("public.getGallery solo devuelve casos PUBLISHED anonimizados y fotos isPublic = true", async () => {
  const cases = await apiClient.public.getGallery();
  assert.ok(cases.length >= 2);

  for (const item of cases) {
    assert.equal("clientName" in item, false);
    assert.equal("serviceAddress" in item, false);
    assert.equal("serialNumber" in item, false);
    assert.equal(item.coverBeforePhoto.isPublic, true);
    assert.equal(item.coverAfterPhoto.isPublic, true);

    const detail = await apiClient.public.getGalleryBySlug(item.slug);
    for (const photo of detail.photos) {
      assert.equal(photo.isPublic, true);
    }
  }

  const allAdminCases = await apiClient.admin.gallery.list();
  const draft = allAdminCases.find((c) => c.status === "DRAFT");
  assert.ok(draft);
  await assert.rejects(
    () => apiClient.public.getGalleryBySlug(draft.slug),
    (err: unknown) => err instanceof ApiError && err.status === 404
  );
});

test("inventario rechaza stock negativo y reintegra automáticamente al quitar repuesto o cancelar orden", async () => {
  const orders = await apiClient.admin.orders.list();
  const targetOrder = orders.find((o) => o.status === "IN_PROGRESS");
  assert.ok(targetOrder);

  const inventory = await apiClient.admin.inventory.list();
  const ram = inventory.find((i) => i.stockQuantity >= 2);
  assert.ok(ram);
  const initialStock = ram.stockQuantity;

  // Rechaza asignar más que el stock actual
  await assert.rejects(
    () =>
      apiClient.admin.orders.addPartItem(targetOrder.id, {
        sourceType: "INVENTORY",
        inventoryItemId: ram.id,
        quantity: initialStock + 5,
        unitChargedClp: ram.referencePriceClp,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  // Descuenta stock al asignar desde inventario
  const afterAdd = await apiClient.admin.orders.addPartItem(targetOrder.id, {
    sourceType: "INVENTORY",
    inventoryItemId: ram.id,
    quantity: 2,
    unitChargedClp: ram.referencePriceClp,
  });
  const addedPart = afterAdd.partItems.at(-1);
  assert.ok(addedPart);

  const afterAddInventory = await apiClient.admin.inventory.list();
  const ramAfterAdd = afterAddInventory.find((i) => i.id === ram.id);
  assert.equal(ramAfterAdd?.stockQuantity, initialStock - 2);

  // Agregar repuesto bajo pedido no toca el inventario
  const afterCustom = await apiClient.admin.orders.addPartItem(targetOrder.id, {
    sourceType: "CUSTOM_ORDER",
    partNameSnapshot: "Ventilador OEM Asus",
    quantity: 1,
    unitCostClp: 18000,
    unitChargedClp: 28000,
  });
  assert.ok(
    afterCustom.partItems.some((p) => p.sourceType === "CUSTOM_ORDER")
  );

  // Quitar ítem recuperable reintegra stock con movimiento RETURN
  await apiClient.admin.orders.removePartItem(targetOrder.id, addedPart.id, {
    nonRecoverable: false,
  });
  const ramAfterReturn = (await apiClient.admin.inventory.list()).find(
    (i) => i.id === ram.id
  );
  assert.equal(ramAfterReturn?.stockQuantity, initialStock);

  const movements = await apiClient.admin.inventory.listMovements(ram.id);
  assert.equal(movements[0]?.movementType, "RETURN");
  assert.equal(movements[0]?.quantityDelta, 2);

  // Agregar 2 ítems y cancelar orden marcando uno como nonRecoverable
  const ordWith2 = await apiClient.admin.orders.addPartItem(targetOrder.id, {
    sourceType: "INVENTORY",
    inventoryItemId: ram.id,
    quantity: 1,
    unitChargedClp: ram.referencePriceClp,
  });
  const partRecoverable = ordWith2.partItems.at(-1)!;
  const ordWith3 = await apiClient.admin.orders.addPartItem(targetOrder.id, {
    sourceType: "INVENTORY",
    inventoryItemId: ram.id,
    quantity: 1,
    unitChargedClp: ram.referencePriceClp,
  });
  const partNonRecoverable = ordWith3.partItems.at(-1)!;

  await apiClient.admin.orders.update(targetOrder.id, {
    status: "CANCELLED",
    nonRecoverablePartIds: [partNonRecoverable.id],
  });

  const ramAfterCancel = (await apiClient.admin.inventory.list()).find(
    (i) => i.id === ram.id
  );
  // Solo se reintegra el recuperable (1 de 2)
  assert.equal(ramAfterCancel?.stockQuantity, initialStock - 1);
  assert.ok(partRecoverable.id !== partNonRecoverable.id);
});

test("conversión de ReviewRequest es idempotente y evita duplicar órdenes", async () => {
  const created = await apiClient.public.createReviewRequest({
    clientName: "Valentina Soto",
    clientEmail: "valentina@example.cl",
    clientPhone: "+56977778888",
    equipmentCategory: "NOTEBOOK",
    deliveryMode: "PICKUP_ONLY",
    serviceAddress: "Santiago Centro 1234, Región Metropolitana",
    problemDescription: "Se apaga al jugar después de 10 minutos",
  });
  assert.equal(created.status, "NEW");

  const order = await apiClient.admin.reviewRequests.convert(created.id, {
    equipmentBrand: "HP",
    equipmentModel: "Victus 15",
    orderType: "MAINTENANCE",
  });
  assert.match(order.code, /^ST-\d{4}-\d{4}$/);
  assert.equal(order.status, "RECEIVED");

  // Segundo intento de conversión debe fallar con 409 Conflict
  await assert.rejects(
    () =>
      apiClient.admin.reviewRequests.convert(created.id, {
        equipmentBrand: "HP",
        equipmentModel: "Victus 15",
        orderType: "MAINTENANCE",
      }),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );
});

test("protege con 409 Conflict la portada de un GalleryCase PUBLISHED al ocultar o borrar la foto", async () => {
  const cases = await apiClient.admin.gallery.list();
  const published = cases.find((c) => c.status === "PUBLISHED");
  assert.ok(published);

  await assert.rejects(
    () =>
      apiClient.admin.orders.updatePhoto(
        published.serviceOrderId,
        published.coverBeforePhotoId,
        { isPublic: false }
      ),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );

  await assert.rejects(
    () =>
      apiClient.admin.orders.removePhoto(
        published.serviceOrderId,
        published.coverAfterPhotoId
      ),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );
});

test("cambios del CMS se sincronizan con public.getSiteSettings y notifican a suscriptores", async () => {
  let notifications = 0;
  const unsubscribe = subscribeMockStore(() => {
    notifications += 1;
  });

  await apiClient.admin.siteSettings.update({
    heroTitle: "Taller técnico certificado en Santiago",
  });

  const publicSettings = await apiClient.public.getSiteSettings();
  assert.equal(publicSettings.heroTitle, "Taller técnico certificado en Santiago");
  assert.ok(notifications >= 1);

  unsubscribe();
});
