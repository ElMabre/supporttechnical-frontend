import test from "node:test";
import assert from "node:assert/strict";
import { resetMockStore } from "../src/lib/api/mock-store.ts";
import { apiClient } from "../src/lib/api/client.ts";
import {
  buildReviewRequestPayload,
  isHomeDeliveryMode,
  resolveInitialReviewForm,
  validateReviewRequestForm,
  type ReviewRequestFormValues,
} from "../src/lib/public/review-request.ts";
import { buildRobotsConfig, buildSitemapEntries } from "../src/lib/public/seo.ts";
import { resolveDetailSyncState } from "../src/lib/public/detail-sync.ts";

function makeValidForm(
  overrides: Partial<ReviewRequestFormValues> = {}
): ReviewRequestFormValues {
  return {
    clientName: "Camila Rojas Pérez",
    clientEmail: "camila.rojas@example.cl",
    clientPhone: "+56 9 8123 4567",
    equipmentCategory: "NOTEBOOK",
    serviceId: "srv-1",
    deliveryMode: "IN_PERSON",
    serviceAddress: "",
    problemDescription:
      "Mi notebook se calienta mucho al trabajar y el ventilador hace ruido constante.",
    website: "",
    ...overrides,
  };
}

test("validateReviewRequestForm detecta campos obligatorios vacíos o inválidos", () => {
  const errors = validateReviewRequestForm(
    makeValidForm({
      clientName: " ",
      clientEmail: "correo-invalido",
      clientPhone: "123",
      problemDescription: "corto",
    })
  );

  assert.ok(errors.clientName);
  assert.ok(errors.clientEmail);
  assert.ok(errors.clientPhone);
  assert.ok(errors.problemDescription);
});

test("validateReviewRequestForm pasa sin errores con datos válidos", () => {
  const errors = validateReviewRequestForm(makeValidForm());
  assert.deepEqual(errors, {});
});

test("buildReviewRequestPayload omite serviceAddress cuando deliveryMode es IN_PERSON y la conserva en domicilio", () => {
  assert.equal(isHomeDeliveryMode("IN_PERSON"), false);
  assert.equal(isHomeDeliveryMode("PICKUP_AND_DELIVERY"), true);

  const inPerson = buildReviewRequestPayload(
    makeValidForm({
      deliveryMode: "IN_PERSON",
      serviceAddress: "Santiago Centro 1234, Región Metropolitana",
      serviceId: "",
    })
  );
  assert.equal(inPerson.serviceAddress, null);
  assert.equal(inPerson.serviceId, null);

  const pickup = buildReviewRequestPayload(
    makeValidForm({
      deliveryMode: "PICKUP_ONLY",
      serviceAddress: "  Av. Libertador 1234, Santiago, Región Metropolitana  ",
    })
  );
  assert.equal(
    pickup.serviceAddress,
    "Av. Libertador 1234, Santiago, Región Metropolitana"
  );
});

test("resolveInitialReviewForm precarga servicio y categoría desde query params", async () => {
  resetMockStore();
  const services = await apiClient.public.getServices();

  const fromService = resolveInitialReviewForm(
    { servicio: "srv-3", categoria: null },
    services
  );
  assert.equal(fromService.serviceId, "srv-3");
  assert.equal(fromService.equipmentCategory, "CONSOLE");

  const fromCategoryOnly = resolveInitialReviewForm(
    { servicio: "no-existe", categoria: "PC_DESKTOP" },
    services
  );
  assert.equal(fromCategoryOnly.serviceId, "");
  assert.equal(fromCategoryOnly.equipmentCategory, "PC_DESKTOP");
});

test("buildRobotsConfig permite sitio público y bloquea /admin", () => {
  const robots = buildRobotsConfig("https://supporttechnical.cl/");
  assert.equal(robots.sitemap, "https://supporttechnical.cl/sitemap.xml");
  assert.ok(Array.isArray(robots.rules));
  const rule = robots.rules[0];
  assert.equal(rule.allow, "/");
  assert.ok(Array.isArray(rule.disallow));
  assert.ok(rule.disallow.includes("/admin"));
  assert.ok(rule.disallow.includes("/admin/"));
});

test("buildSitemapEntries incluye rutas públicas, servicios activos y solo casos publicados", async () => {
  resetMockStore();
  const [settings, services, gallery] = await Promise.all([
    apiClient.public.getSiteSettings(),
    apiClient.public.getServices(),
    apiClient.public.getGallery(),
  ]);

  const entries = buildSitemapEntries(
    "https://supporttechnical.cl",
    settings,
    services,
    gallery
  );
  const urls = entries.map((e) => e.url);

  assert.ok(urls.includes("https://supporttechnical.cl"));
  assert.ok(urls.includes("https://supporttechnical.cl/servicios"));
  assert.ok(urls.includes("https://supporttechnical.cl/galeria"));
  assert.ok(urls.includes("https://supporttechnical.cl/solicitar-revision"));
  assert.ok(
    urls.includes(
      "https://supporttechnical.cl/servicios/mantencion-completa-notebook"
    )
  );
  assert.ok(
    urls.includes(
      "https://supporttechnical.cl/galeria/mantencion-termica-notebook-gamer-15"
    )
  );
  // Caso DRAFT nunca debe aparecer en el sitemap público
  assert.equal(
    urls.includes(
      "https://supporttechnical.cl/galeria/mantencion-pc-gamer-y-upgrade-ram"
    ),
    false
  );
});

test("resolveDetailSyncState limpia estado a not-found al desactivar/despublicar en CMS y recupera slugs creados en mock", () => {
  const readyFromInitial = resolveDetailSyncState({
    initialItem: { id: "gal-1" },
    syncedItem: { id: "gal-1" },
    hasSynced: true,
  });
  assert.equal(readyFromInitial.status, "ready");

  // Si un caso publicado pasa a DRAFT o un servicio se desactiva, debe pasar a not-found
  const unpublished = resolveDetailSyncState({
    initialItem: { id: "gal-1" },
    syncedItem: null,
    hasSynced: true,
  });
  assert.equal(unpublished.status, "not-found");
  assert.equal(unpublished.item, null);

  // Si el slug se creó en localStorage (no existía en SSR seed), primero está cargando y luego ready
  const pendingMock = resolveDetailSyncState({
    initialItem: null,
    syncedItem: null,
    hasSynced: false,
  });
  assert.equal(pendingMock.status, "loading");

  const resolvedFromLocalStorage = resolveDetailSyncState({
    initialItem: null,
    syncedItem: { id: "gal-3" },
    hasSynced: true,
  });
  assert.equal(resolvedFromLocalStorage.status, "ready");
  assert.deepEqual(resolvedFromLocalStorage.item, { id: "gal-3" });
});
