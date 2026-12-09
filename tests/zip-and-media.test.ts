import test from "node:test";
import assert from "node:assert/strict";
import { strFromU8, strToU8, unzipSync } from "fflate";

import { apiClient } from "../src/lib/api/client.ts";
import { ApiError } from "../src/lib/api/types.ts";
import { resetMockStore } from "../src/lib/api/mock-store.ts";
import {
  buildPhotoFileName,
  buildSocialPackZipEntries,
  createZipArchive,
  inferFileExtension,
} from "../src/lib/media/zip-export.ts";
import {
  computeMovementPreview,
  slugifyGalleryTitle,
  validateGalleryCaseForm,
  validateInventoryItemForm,
  validateInventoryMovementForm,
  validatePhotoUploadFile,
} from "../src/lib/admin/hito4b-helpers.ts";

test.beforeEach(() => {
  resetMockStore();
});

test("buildPhotoFileName genera nombres limpios y secuenciales para Antes y Después", () => {
  assert.equal(
    buildPhotoFileName("ST-2026-0014", "BEFORE", 1, "jpg"),
    "ST-2026-0014-antes-01.jpg"
  );
  assert.equal(
    buildPhotoFileName("ST-2026-0014", "AFTER", 12, ".WEBP"),
    "ST-2026-0014-despues-12.webp"
  );
  assert.equal(
    buildPhotoFileName("ST 2026/0099", "BEFORE", 2),
    "ST-2026-0099-antes-02.jpg"
  );
});

test("inferFileExtension deduce extensión desde MIME, data URL o ruta", () => {
  assert.equal(inferFileExtension("/mock-media/before-notebook.svg"), "svg");
  assert.equal(inferFileExtension("https://res.cloudinary.com/demo/image/upload/v1/foto.webp?f=auto"), "webp");
  assert.equal(inferFileExtension("data:image/png;base64,iVBORw0KGgo="), "png");
  assert.equal(inferFileExtension("data:image/jpeg;base64,/9j/4AAQ="), "jpg");
  assert.equal(inferFileExtension("/sin-extension", "image/webp"), "webp");
  assert.equal(inferFileExtension("/sin-extension", null), "jpg");
});

test("createZipArchive produce cabecera ZIP válida y preserva entradas y caption.txt UTF-8", () => {
  const caption =
    "¡Antes y después en SupportTechnical!\nEquipo: Notebook Lenovo Legion\n#Mantención #Diseño";
  const entries = {
    "antes-01.svg": strToU8("<svg xmlns='http://www.w3.org/2000/svg'></svg>"),
    "despues-01.svg": strToU8("<svg xmlns='http://www.w3.org/2000/svg'><rect/></svg>"),
    "caption.txt": strToU8(caption),
  };

  const archive = createZipArchive(entries);
  assert.ok(archive instanceof Uint8Array);
  // Cabecera mágica PK\x03\x04
  assert.equal(archive[0], 0x50);
  assert.equal(archive[1], 0x4b);
  assert.equal(archive[2], 0x03);
  assert.equal(archive[3], 0x04);

  const extracted = unzipSync(archive);
  assert.deepEqual(Object.keys(extracted).sort(), [
    "antes-01.svg",
    "caption.txt",
    "despues-01.svg",
  ]);
  assert.equal(strFromU8(extracted["caption.txt"]), caption);
  assert.equal(
    strFromU8(extracted["antes-01.svg"]),
    "<svg xmlns='http://www.w3.org/2000/svg'></svg>"
  );
});

test("buildSocialPackZipEntries arma el paquete completo para redes y genera un .zip descomprimible", () => {
  const entries = buildSocialPackZipEntries({
    orderCode: "ST-2026-0014",
    beforeBytes: strToU8("before-img"),
    beforeExt: "jpg",
    afterBytes: strToU8("after-img"),
    afterExt: "png",
    squareComparisonBytes: strToU8("square-png"),
    portraitComparisonBytes: strToU8("portrait-png"),
    captionText: "¡Mantención lista en supporttechnical.cl!",
  });

  const archive = createZipArchive(entries);
  const extracted = unzipSync(archive);
  assert.deepEqual(Object.keys(extracted).sort(), [
    "ST-2026-0014-antes.jpg",
    "ST-2026-0014-comparativo-1x1.png",
    "ST-2026-0014-comparativo-4x5.png",
    "ST-2026-0014-despues.png",
    "caption.txt",
  ]);
  assert.equal(
    strFromU8(extracted["caption.txt"]),
    "¡Mantención lista en supporttechnical.cl!"
  );
});

test("validateInventoryItemForm valida nombre, categoría y montos CLP/stock no negativos", () => {
  const invalid = validateInventoryItemForm({
    name: "  ",
    category: "",
    stockQuantityText: "-2",
    unitCostText: "-1000",
    referencePriceText: "",
    isEditing: false,
  });
  assert.ok(invalid.name);
  assert.ok(invalid.category);
  assert.ok(invalid.stockQuantity);
  assert.ok(invalid.unitCostClp);
  assert.ok(invalid.referencePriceClp);

  const validCreate = validateInventoryItemForm({
    name: "Pasta Térmica Arctic MX-6 4g",
    category: "Consumibles",
    stockQuantityText: "5",
    unitCostText: "6500",
    referencePriceText: "12000",
    isEditing: false,
  });
  assert.deepEqual(validCreate, {});

  // Al editar no exige stockQuantity (se modifica solo vía movimientos)
  const validEdit = validateInventoryItemForm({
    name: "Pasta Térmica Arctic MX-6 4g",
    category: "Consumibles",
    stockQuantityText: "",
    unitCostText: "7000",
    referencePriceText: "13000",
    isEditing: true,
  });
  assert.deepEqual(validEdit, {});
});

test("validateInventoryMovementForm y computeMovementPreview previenen stock negativo y delta cero", () => {
  assert.deepEqual(
    computeMovementPreview({
      currentStock: 4,
      movementType: "IN",
      rawQuantity: "3",
    }),
    { delta: 3, resultingStock: 7 }
  );

  assert.deepEqual(
    computeMovementPreview({
      currentStock: 4,
      movementType: "OUT_WORKSHOP",
      rawQuantity: "2",
    }),
    { delta: -2, resultingStock: 2 }
  );

  assert.deepEqual(
    computeMovementPreview({
      currentStock: 4,
      movementType: "ADJUSTMENT",
      rawQuantity: "-4",
    }),
    { delta: -4, resultingStock: 0 }
  );

  const negativeStockErr = validateInventoryMovementForm({
    currentStock: 2,
    movementType: "OUT_WORKSHOP",
    rawQuantity: "5",
  });
  assert.ok(negativeStockErr.quantity);

  const zeroDeltaErr = validateInventoryMovementForm({
    currentStock: 2,
    movementType: "ADJUSTMENT",
    rawQuantity: "0",
  });
  assert.ok(zeroDeltaErr.quantity);

  const negativeAdjustOk = validateInventoryMovementForm({
    currentStock: 3,
    movementType: "ADJUSTMENT",
    rawQuantity: "-2",
  });
  assert.deepEqual(negativeAdjustOk, {});
});

test("validateGalleryCaseForm y slugifyGalleryTitle validan portada pública antes de publicar", () => {
  assert.equal(
    slugifyGalleryTitle("Mantención Completa Notebook Gamer — ¡95°C a 68°C!"),
    "mantencion-completa-notebook-gamer-95c-a-68c"
  );

  const missingPublicCover = validateGalleryCaseForm({
    publicTitle: "Limpieza Notebook Gamer",
    slug: "limpieza-notebook-gamer",
    technicalSummary: "Limpieza de disipador y cambio de pasta térmica.",
    coverBeforePhotoId: "ph-1",
    coverAfterPhotoId: "ph-2",
    beforePhotoIsPublic: false,
    afterPhotoIsPublic: true,
    status: "PUBLISHED",
  });
  assert.ok(missingPublicCover.status);

  // En borrador se permite guardar aunque las fotos aún sean privadas
  const draftAllowed = validateGalleryCaseForm({
    publicTitle: "Limpieza Notebook Gamer",
    slug: "limpieza-notebook-gamer",
    technicalSummary: "Limpieza de disipador y cambio de pasta térmica.",
    coverBeforePhotoId: "ph-1",
    coverAfterPhotoId: "ph-2",
    beforePhotoIsPublic: false,
    afterPhotoIsPublic: false,
    status: "DRAFT",
  });
  assert.deepEqual(draftAllowed, {});
});

test("validatePhotoUploadFile acepta imágenes válidas y rechaza tipos inválidos o tamaño excesivo", () => {
  assert.equal(
    validatePhotoUploadFile({
      name: "foto.jpg",
      type: "image/jpeg",
      size: 1_500_000,
    }),
    null
  );
  assert.ok(
    validatePhotoUploadFile({
      name: "documento.pdf",
      type: "application/pdf",
      size: 50_000,
    })
  );
  assert.ok(
    validatePhotoUploadFile({
      name: "gigante.png",
      type: "image/png",
      size: 20 * 1024 * 1024,
    })
  );
});

test("mock-store valida SKU único en inventario y publicación inmediata de Caso de Galería hacia Sitio Público", async () => {
  const created = await apiClient.admin.inventory.create({
    sku: "ST-TEST-SKU-01",
    name: "Thermal Pad 1.5mm",
    category: "Consumibles",
    stockQuantity: 3,
    unitCostClp: 4000,
    referencePriceClp: 9000,
  });

  // SKU duplicado debe responder 409
  await assert.rejects(
    () =>
      apiClient.admin.inventory.create({
        sku: "st-test-sku-01",
        name: "Otro Thermal Pad",
        category: "Consumibles",
        stockQuantity: 1,
        unitCostClp: 3000,
        referencePriceClp: 8000,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );

  // Movimiento OUT_WORKSHOP descuenta y rechaza negativo
  const outRes = await apiClient.admin.inventory.createMovement(created.id, {
    movementType: "OUT_WORKSHOP",
    quantityDelta: 2,
    reason: "Consumo en mesón",
  });
  assert.equal(outRes.item.stockQuantity, 1);
  assert.equal(outRes.movement.quantityDelta, -2);

  await assert.rejects(
    () =>
      apiClient.admin.inventory.createMovement(created.id, {
        movementType: "OUT_WORKSHOP",
        quantityDelta: 5,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  // Crear Caso de Galería en una orden sin caso, marcar fotos públicas y publicar → aparece en public.getGallery()
  const orders = await apiClient.admin.orders.list();
  const orderWithoutCase = orders.find((o) => !o.hasPublishedGalleryCase);
  assert.ok(orderWithoutCase);
  const detail = await apiClient.admin.orders.getById(orderWithoutCase.id);
  // Asegurar fotos Antes y Después
  const beforePhoto =
    detail.photos.find((p) => p.stage === "BEFORE") ??
    (await apiClient.admin.orders.addPhoto(detail.id, {
      stage: "BEFORE",
      cloudinaryPublicId: "mock/test-before",
      secureUrl: "/mock-media/before-notebook.svg",
      width: 1200,
      height: 900,
      isPublic: false,
    }));
  const afterPhoto =
    detail.photos.find((p) => p.stage === "AFTER") ??
    (await apiClient.admin.orders.addPhoto(detail.id, {
      stage: "AFTER",
      cloudinaryPublicId: "mock/test-after",
      secureUrl: "/mock-media/after-notebook.svg",
      width: 1200,
      height: 900,
      isPublic: false,
    }));

  await apiClient.admin.orders.updatePhoto(detail.id, beforePhoto.id, {
    isPublic: true,
  });
  await apiClient.admin.orders.updatePhoto(detail.id, afterPhoto.id, {
    isPublic: true,
  });

  const existingCase = detail.galleryCase;
  const savedCase = existingCase
    ? await apiClient.admin.gallery.update(existingCase.id, {
        publicTitle: "Mantención Notebook Verificada Hito 4B",
        slug: "mantencion-notebook-verificada-hito-4b",
        technicalSummary: "Limpieza completa y recambio de compuesto térmico.",
        coverBeforePhotoId: beforePhoto.id,
        coverAfterPhotoId: afterPhoto.id,
        status: "PUBLISHED",
      })
    : await apiClient.admin.gallery.create({
        serviceOrderId: detail.id,
        publicTitle: "Mantención Notebook Verificada Hito 4B",
        slug: "mantencion-notebook-verificada-hito-4b",
        technicalSummary: "Limpieza completa y recambio de compuesto térmico.",
        equipmentCategory: detail.equipment.category,
        coverBeforePhotoId: beforePhoto.id,
        coverAfterPhotoId: afterPhoto.id,
        status: "PUBLISHED",
      });

  const publicCases = await apiClient.public.getGallery();
  assert.ok(publicCases.some((c) => c.slug === savedCase.slug));
});

test("inventory.listMovements devuelve historial ordenado por createdAt DESC", async () => {
  const items = await apiClient.admin.inventory.list();
  const seededWithMultiple = items.find((i) => i.id === "inv-1") ?? items[0];
  assert.ok(seededWithMultiple);

  const movements = await apiClient.admin.inventory.listMovements(
    seededWithMultiple.id
  );
  assert.ok(movements.length >= 2);

  for (let i = 1; i < movements.length; i += 1) {
    const prevTime = new Date(movements[i - 1].createdAt).getTime();
    const currTime = new Date(movements[i].createdAt).getTime();
    assert.ok(
      prevTime >= currTime,
      `Se esperaba orden DESC: ${movements[i - 1].createdAt} >= ${movements[i].createdAt}`
    );
  }
});

test("mock-store rechaza con 400 valores NaN o negativos en inventario y repuestos sin corromper stock", async () => {
  await assert.rejects(
    () =>
      apiClient.admin.inventory.create({
        name: "Ítem inválido NaN",
        category: "Consumibles",
        stockQuantity: Number.NaN,
        unitCostClp: 1000,
        referencePriceClp: 2000,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  await assert.rejects(
    () =>
      apiClient.admin.inventory.create({
        name: "Ítem inválido negativo",
        category: "Consumibles",
        stockQuantity: -3,
        unitCostClp: 1000,
        referencePriceClp: 2000,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  const items = await apiClient.admin.inventory.list();
  const target = items[0];
  assert.ok(target);
  const initialStock = target.stockQuantity;

  await assert.rejects(
    () =>
      apiClient.admin.inventory.update(target.id, {
        unitCostClp: -500,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  await assert.rejects(
    () =>
      apiClient.admin.inventory.createMovement(target.id, {
        movementType: "IN",
        quantityDelta: Number.NaN,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  const orders = await apiClient.admin.orders.list();
  const activeOrder = orders.find((o) => o.status === "IN_PROGRESS");
  assert.ok(activeOrder);

  await assert.rejects(
    () =>
      apiClient.admin.orders.addPartItem(activeOrder.id, {
        sourceType: "INVENTORY",
        inventoryItemId: target.id,
        quantity: Number.NaN,
        unitChargedClp: target.referencePriceClp,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 400
  );

  const afterItems = await apiClient.admin.inventory.list();
  const afterTarget = afterItems.find((i) => i.id === target.id);
  assert.equal(afterTarget?.stockQuantity, initialStock);
});

