import test from "node:test";
import assert from "node:assert/strict";
import {
  formatCountEs,
  paginateItems,
  parseServiceHighlightsInput,
  reorderListItem,
  resolveServiceHighlights,
  slugifyServiceName,
  validateFaqItem,
  validateGalleryCmsEdit,
  validateServiceForm,
  validateSiteInfoForm,
} from "../src/lib/admin/hito5-cms-helpers.ts";
import {
  mockApi,
  resetMockStore,
  subscribeMockStore,
} from "../src/lib/api/mock-store.ts";

test("slugifyServiceName y parseServiceHighlightsInput limpian texto y bullets", () => {
  assert.equal(
    slugifyServiceName("Mantención Térmica 95°C — Notebook Gamer"),
    "mantencion-termica-95c-notebook-gamer"
  );

  const parsed = parseServiceHighlightsInput(
    "  Limpieza interna \n\n Cambio de pasta térmica  \nLimpieza interna\nPrueba bajo carga "
  );
  assert.deepEqual(parsed, [
    "Limpieza interna",
    "Cambio de pasta térmica",
    "Prueba bajo carga",
  ]);
});

test("resolveServiceHighlights prioriza highlights del CMS sobre fallback", () => {
  const custom = resolveServiceHighlights({
    slug: "mantencion-completa-notebook",
    shortDescription: "Descripción genérica.",
    highlights: ["Desarmado completo", "Pasta Arctic MX-6", "Test térmico"],
  });
  assert.deepEqual(custom, [
    "Desarmado completo",
    "Pasta Arctic MX-6",
    "Test térmico",
  ]);

  const fallback = resolveServiceHighlights({
    slug: "servicio-nuevo-sin-bullets",
    shortDescription: "Limpieza interna, cambio de pasta térmica y test bajo carga.",
    highlights: [],
  });
  assert.equal(fallback.length, 3);
  assert.equal(fallback[0], "Limpieza interna");
});

test("validateServiceForm exige nombre, descripción corta y tarifa CLP válida no negativa", () => {
  const invalid = validateServiceForm({
    name: " ",
    slug: "",
    shortDescription: "",
    referencePriceRaw: "-1500",
    displayOrderRaw: "-1",
    imageUrl: "ftp://invalido.cl/img.png",
  });
  assert.ok(invalid.name);
  assert.ok(invalid.shortDescription);
  assert.ok(invalid.referencePriceRaw);
  assert.ok(invalid.displayOrderRaw);
  assert.ok(invalid.imageUrl);

  const valid = validateServiceForm({
    name: "Limpieza de Consola PS5",
    slug: "limpieza-consola-ps5",
    shortDescription: "Limpieza de turbina y revisión de metal líquido.",
    referencePriceRaw: "38000",
    displayOrderRaw: "3",
    imageUrl: "/mock-media/after-console.svg",
  });
  assert.deepEqual(valid, {});
});

test("validateFaqItem y reorderListItem validan preguntas y reordenan inmutablemente", () => {
  const errors = validateFaqItem({ question: "Hola", answer: "" });
  assert.ok(errors.question);
  assert.ok(errors.answer);

  assert.deepEqual(
    validateFaqItem({
      question: "¿Entregan garantía escrita?",
      answer: "Sí, cada servicio incluye días de garantía desde la entrega.",
    }),
    {}
  );

  const list = ["A", "B", "C"];
  assert.deepEqual(reorderListItem(list, 1, "up"), ["B", "A", "C"]);
  assert.deepEqual(reorderListItem(list, 1, "down"), ["A", "C", "B"]);
  assert.deepEqual(reorderListItem(list, 0, "up"), ["A", "B", "C"]);
  assert.deepEqual(list, ["A", "B", "C"]);
});

test("validateSiteInfoForm valida WhatsApp, correo, portada y URL https del portafolio", () => {
  const invalid = validateSiteInfoForm({
    businessName: "",
    logoUrl: "javascript:alert(1)",
    whatsappNumber: "123",
    whatsappDefaultMessage: "",
    contactEmail: "correo-invalido",
    locationLabel: "Santiago, Región Metropolitana",
    watermarkText: "",
    heroTitle: "",
    heroSubtitle: "",
    heroCtaText: "",
    aboutTitle: "",
    aboutBody: "",
    portfolioSectionEnabled: true,
    portfolioTitle: "Mi Portafolio",
    portfolioDescription: "Proyectos",
    portfolioUrl: "http://no-seguro.example.com",
    socialLinks: [
      { platform: "instagram", label: "IG", url: "ftp://bad", isActive: true },
    ],
    processSteps: [{ stepNumber: 1, title: "", description: "ok" }],
  });

  assert.ok(invalid.businessName);
  assert.ok(invalid.logoUrl);
  assert.ok(invalid.whatsappNumber);
  assert.ok(invalid.contactEmail);
  assert.ok(invalid.watermarkText);
  assert.ok(invalid.heroTitle);
  assert.ok(invalid.portfolioUrl);
  assert.ok(invalid.socialLinks);
  assert.ok(invalid.processSteps);

  const valid = validateSiteInfoForm({
    businessName: "SupportTechnical",
    logoUrl: "/brand/logo-st.png",
    whatsappNumber: "+56 9 8412 3900",
    whatsappDefaultMessage: "Hola, quiero consultar.",
    contactEmail: "contacto@supporttechnical.cl",
    locationLabel: "Santiago, Región Metropolitana",
    watermarkText: "supporttechnical.cl",
    heroTitle: "Mantención técnica real",
    heroSubtitle: "Evidencia Antes y Después",
    heroCtaText: "Solicitar Revisión",
    aboutTitle: "Taller técnico",
    aboutBody: "Documentamos cada intervención.",
    portfolioSectionEnabled: true,
    portfolioTitle: "Ingeniería de Software",
    portfolioDescription: "Desarrollo web full-stack.",
    portfolioUrl: "https://portafolio.supporttechnical.cl",
    socialLinks: [
      {
        platform: "instagram",
        label: "Instagram",
        url: "https://instagram.com/supporttechnical.cl",
        isActive: true,
      },
    ],
    processSteps: [
      {
        stepNumber: 1,
        title: "Solicitas revisión",
        description: "Formulario o WhatsApp.",
      },
    ],
  });
  assert.deepEqual(valid, {});
});

test("validateGalleryCmsEdit impide publicar cuando alguna foto de portada es privada", () => {
  const blocked = validateGalleryCmsEdit({
    publicTitle: "Mantención Notebook",
    slug: "mantencion-notebook",
    technicalSummary: "Limpieza completa.",
    displayOrderRaw: "1",
    coverBeforePhotoId: "ph-1",
    coverAfterPhotoId: "ph-2",
    status: "PUBLISHED",
    beforePhotoIsPublic: true,
    afterPhotoIsPublic: false,
  });
  assert.ok(blocked.status);

  const allowedDraft = validateGalleryCmsEdit({
    publicTitle: "Mantención Notebook",
    slug: "mantencion-notebook",
    technicalSummary: "Limpieza completa.",
    displayOrderRaw: "1",
    coverBeforePhotoId: "ph-1",
    coverAfterPhotoId: "ph-2",
    status: "DRAFT",
    beforePhotoIsPublic: true,
    afterPhotoIsPublic: false,
  });
  assert.deepEqual(allowedDraft, {});
});

test("formatCountEs y paginateItems manejan singular/plural y volúmenes grandes sin off-by-one", () => {
  assert.equal(formatCountEs(0, "orden", "órdenes"), "0 órdenes");
  assert.equal(formatCountEs(1, "orden", "órdenes"), "1 orden");
  assert.equal(formatCountEs(120, "orden", "órdenes"), "120 órdenes");

  const items = Array.from({ length: 41 }, (_, i) => i + 1);
  const page1 = paginateItems(items, 1, 20);
  assert.equal(page1.items.length, 20);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.startIndex, 1);
  assert.equal(page1.endIndex, 20);

  const page3 = paginateItems(items, 99, 20);
  assert.equal(page3.currentPage, 3);
  assert.deepEqual(page3.items, [41]);
  assert.equal(page3.startIndex, 41);
  assert.equal(page3.endIndex, 41);

  const empty = paginateItems([], 1, 20);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.startIndex, 0);
  assert.equal(empty.endIndex, 0);
});

test("CMS servicios highlights y FAQ isActive se propagan al Sitio Público vía mock-store", async () => {
  resetMockStore();
  let notifications = 0;
  const unsub = subscribeMockStore(() => {
    notifications += 1;
  });

  try {
    const created = await mockApi.admin.services.create({
      name: "Mantención GPU Dedicada",
      category: "PC_DESKTOP",
      shortDescription: "Cambio de pasta térmica y pads en tarjeta gráfica.",
      highlights: [
        "Limpieza de disipador y ventiladores",
        "Cambio de pads térmicos VRAM",
        "Test de temperatura FurMark",
      ],
      referencePriceClp: 32000,
      showPublicPrice: false,
      isActive: true,
      isFeatured: true,
    });

    assert.deepEqual(created.highlights, [
      "Limpieza de disipador y ventiladores",
      "Cambio de pads térmicos VRAM",
      "Test de temperatura FurMark",
    ]);

    const publicServices = await mockApi.public.getServices();
    const found = publicServices.find((s) => s.id === created.id);
    assert.ok(found);
    assert.equal(found.showPublicPrice, false);
    assert.equal(found.publicPriceClp, null);
    assert.deepEqual(found.highlights, created.highlights);

    // Activar precio público se refleja de inmediato
    await mockApi.admin.services.update(created.id, { showPublicPrice: true });
    const refreshed = await mockApi.public.getServiceBySlug(created.slug);
    assert.equal(refreshed.showPublicPrice, true);
    assert.equal(refreshed.publicPriceClp, 32000);

    // FAQ con isActive: false se persiste y notifica
    const currentSettings = await mockApi.admin.siteSettings.get();
    await mockApi.admin.siteSettings.update({
      faqItems: [
        ...currentSettings.faqItems.map((item) => ({ ...item, isActive: true })),
        {
          question: "Pregunta oculta temporalmente",
          answer: "Solo visible en CMS hasta activarla.",
          isActive: false,
        },
      ],
    });
    const publicSettings = await mockApi.public.getSiteSettings();
    assert.equal(
      publicSettings.faqItems.filter((f) => f.isActive !== false).length,
      currentSettings.faqItems.length
    );
    assert.ok(notifications >= 3);
  } finally {
    unsub();
    resetMockStore();
  }
});

test("subscribeMockStore deduplica listeners globales y dispara exactamente 1 vez por mutación en navegador", async () => {
  resetMockStore();

  const eventMap = new Map<string, Set<(ev: Event) => void>>();
  const fakeWindow = {
    addEventListener(type: string, fn: (ev: Event) => void) {
      let set = eventMap.get(type);
      if (!set) {
        set = new Set();
        eventMap.set(type, set);
      }
      set.add(fn);
    },
    removeEventListener(type: string, fn: (ev: Event) => void) {
      eventMap.get(type)?.delete(fn);
    },
    dispatchEvent(ev: Event) {
      const set = eventMap.get(ev.type);
      if (set) {
        for (const fn of [...set]) fn(ev);
      }
      return true;
    },
  };

  const originalWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    value: fakeWindow,
    configurable: true,
    writable: true,
  });

  let countA = 0;
  let countB = 0;
  let externalEvents = 0;
  const externalListener = () => {
    externalEvents += 1;
  };
  fakeWindow.addEventListener("st-mock-db-updated", externalListener);

  const unsubA = subscribeMockStore(() => {
    countA += 1;
  });
  const unsubB = subscribeMockStore(() => {
    countB += 1;
  });

  try {
    // Debe existir solo 1 listener global del store para st-mock-db-updated (+1 externo)
    assert.equal(eventMap.get("st-mock-db-updated")?.size, 2);
    assert.equal(eventMap.get("storage")?.size, 1);

    await mockApi.admin.siteSettings.update({
      watermarkText: "supporttechnical.cl",
    });

    assert.equal(countA, 1);
    assert.equal(countB, 1);
    assert.equal(externalEvents, 1);
  } finally {
    unsubA();
    unsubB();
    fakeWindow.removeEventListener("st-mock-db-updated", externalListener);
    assert.equal(eventMap.get("st-mock-db-updated")?.size ?? 0, 0);
    assert.equal(eventMap.get("storage")?.size ?? 0, 0);
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
    resetMockStore();
  }
});
