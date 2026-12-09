import { createInitialMockDatabase } from "./mock-seed.ts";
import type {
  AdminServiceDto,
  Client,
  DeliveryMode,
  Equipment,
  EquipmentCategory,
  GalleryCase,
  InventoryItem,
  InventoryMovement,
  MockDatabaseState,
  OrderPhoto,
  OrderStatus,
  OrderType,
  ReviewRequest,
  ReviewRequestStatus,
  ServiceOrder,
} from "./types.ts";

export type BreakUiDatasetMode = "demo" | "worst" | "empty" | "one" | "huge";

const VALID_MODES: readonly BreakUiDatasetMode[] = [
  "demo",
  "worst",
  "empty",
  "one",
  "huge",
];

export function resolveBreakUiDatasetMode(
  raw: string | null | undefined
): BreakUiDatasetMode {
  if (raw && (VALID_MODES as readonly string[]).includes(raw)) {
    return raw as BreakUiDatasetMode;
  }
  return "demo";
}

function createEmptyDataset(): MockDatabaseState {
  const base = createInitialMockDatabase();
  return {
    ...base,
    siteSettings: {
      ...base.siteSettings,
      businessHours: null,
      locationLabel: "Santiago, Región Metropolitana",
      socialLinks: [],
      faqItems: [],
      processSteps: [],
      portfolioSectionEnabled: false,
    },
    services: [],
    reviewRequests: [],
    clients: [],
    equipments: [],
    orders: [],
    orderServiceItems: [],
    orderPartItems: [],
    inventoryItems: [],
    inventoryMovements: [],
    orderPhotos: [],
    galleryCases: [],
    nextOrderSequence: 1,
  };
}

function createOneDataset(): MockDatabaseState {
  const base = createInitialMockDatabase();
  const service = { ...base.services[0], isActive: true, isFeatured: true };
  const client = base.clients[0];
  const equipment = base.equipments[0];
  const order: ServiceOrder = {
    ...base.orders[0],
    status: "IN_PROGRESS",
    deliveredAt: null,
    depositPaidClp: 10000,
    balanceDueClp: 18000,
    paymentStatus: "PARTIAL",
  };
  const serviceItem = base.orderServiceItems.filter(
    (s) => s.serviceOrderId === order.id
  );
  const photos = base.orderPhotos.filter((p) => p.serviceOrderId === order.id);
  const gallery = base.galleryCases.filter(
    (g) => g.serviceOrderId === order.id
  );
  const invItem = base.inventoryItems[0];
  const invMov = base.inventoryMovements.filter(
    (m) => m.inventoryItemId === invItem.id
  );
  const req = {
    ...base.reviewRequests[0],
    status: "NEW" as const,
    convertedOrderId: null,
  };

  return {
    ...base,
    siteSettings: {
      ...base.siteSettings,
      socialLinks: [base.siteSettings.socialLinks[0]],
      processSteps: [base.siteSettings.processSteps[0]],
      faqItems: [{ ...base.siteSettings.faqItems[0], isActive: true }],
    },
    services: [service],
    clients: [client],
    equipments: [equipment],
    orders: [order],
    orderServiceItems: serviceItem,
    orderPartItems: [],
    inventoryItems: [invItem],
    inventoryMovements: invMov,
    orderPhotos: photos,
    galleryCases: gallery,
    reviewRequests: [req],
    nextOrderSequence: 2,
  };
}

function createWorstDataset(): MockDatabaseState {
  const base = createInitialMockDatabase();
  const longAddress240 =
    "Av. Libertador Bernardo O'Higgins 14850, Torre Poniente Empresarial Norte, Piso 24, Oficina 2408-B, Acceso Vehicular Subterráneo 3 (Referencia: https://maps.example.cl/ubicacion/sin-espacios/santiago-region-metropolitana-chile-codigo-postal-8320000)";
  const longEmail =
    "bartholomew.fitzgerald+notificaciones-criticas-soporte@servicios-industriales-tecnologicos-metropolitanos.example.cl";

  const clients: Client[] = [
    {
      id: "cli-w1",
      fullName:
        "Aleksandra Wiśniewska-Kowalczyk de la Concepción y Valdivieso-Santamaría",
      phone: "+56984123900",
      email: longEmail,
      notes:
        "Nota técnica extensa con caracteres especiales <script>alert(1)</script> & **texto** y enlace sin espacios https://soporte.example.cl/tickets/2026/orden-referencia-9f8e7d6c5b4a3c2d1e0f.",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "cli-w2",
      fullName: "Jo",
      phone: "+56911112222",
      email: "a@b.test",
      notes: null,
      createdAt: "2026-07-10T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "cli-w3",
      fullName: "Christopher Alexander Montgomery III — Đặng Thị Ngọc Hân",
      phone: "+56999887766",
      email: null,
      notes: "Sin correo registrado; solo contacto por WhatsApp.",
      createdAt: "2026-08-10T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "cli-w4",
      fullName: "J",
      phone: "+56955443322",
      email: "first.last+billing-notifications@example.cl",
      notes: null,
      createdAt: "2026-09-10T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
  ];

  const equipments: Equipment[] = [
    {
      id: "eq-w1",
      clientId: "cli-w1",
      category: "NOTEBOOK",
      brand: "ASUS Republic of Gamers",
      model:
        "ROG Strix SCAR 18 G834JYR-R6045W-EDICION-EXTREMA-RTX4090-64GB-DDR5",
      serialNumber: "SN-9F8E7D6C-5B4A-4C3D-8E2F-1A0B9C8D7E6F-CL2026",
      notes: "Carcasa sin rayones; cargador 330W incluido.",
      createdAt: "2026-06-10T10:05:00.000Z",
      updatedAt: "2026-12-01T10:05:00.000Z",
    },
    {
      id: "eq-w2",
      clientId: "cli-w2",
      category: "PC_DESKTOP",
      brand: "WS",
      model: "Dual Xeon Render Node",
      serialNumber: null,
      notes: null,
      createdAt: "2026-07-10T10:05:00.000Z",
      updatedAt: "2026-12-01T10:05:00.000Z",
    },
    {
      id: "eq-w3",
      clientId: "cli-w3",
      category: "CONSOLE",
      brand: "Sony",
      model: "PlayStation 5 Pro CFI-7015B",
      serialNumber: "S01-PS5PRO-0000000000000999888",
      notes: null,
      createdAt: "2026-08-10T10:05:00.000Z",
      updatedAt: "2026-12-01T10:05:00.000Z",
    },
    {
      id: "eq-w4",
      clientId: "cli-w4",
      category: "PERIPHERAL",
      brand: "Keychron",
      model: "Q6 Max",
      serialNumber: null,
      notes: null,
      createdAt: "2026-09-10T10:05:00.000Z",
      updatedAt: "2026-12-01T10:05:00.000Z",
    },
  ];

  const services: AdminServiceDto[] = [
    {
      ...base.services[0],
      id: "srv-w1",
      slug: "mantencion-integral-extrema-workstation-notebook-gamer-metal-liquido-refrigeracion-avanzada",
      name: "Mantención Integral Extrema de Workstation y Notebook Gamer con Redistribución de Metal Líquido y Calibración Térmica Completa",
      shortDescription:
        "Servicio diseñado para equipos de alto TDP con sobrecalentamiento severo, obstrucción total de disipadores, renovación de pads térmicos de alta conductividad y validación bajo carga sostenida sin cortes ni thermal throttling en Santiago.",
      highlights: [
        "Limpieza ultrasónica de disipadores con obstrucción severa y túneles de flujo de aire de alta densidad",
        "Aplicación/redistribución de metal líquido y pasta térmica certificada Arctic MX-6",
        "Pruebas térmicas documentadas con reporte Antes/Después y verificación de voltajes",
      ],
      referencePriceClp: 12450000,
      showPublicPrice: true,
      isActive: true,
      isFeatured: true,
      displayOrder: 1,
    },
    {
      ...base.services[1],
      id: "srv-w2",
      slug: "diagnostico-rapido",
      name: "Test",
      shortDescription: "Revisión breve.",
      highlights: ["Revisión rápida"],
      referencePriceClp: 0,
      showPublicPrice: false,
      isActive: true,
      isFeatured: true,
      displayOrder: 2,
    },
    {
      ...base.services[2],
      id: "srv-w3",
      slug: "reparacion-electronica-sin-espacios-superlargacompuerta-microsoldadura-bga",
      name: "ReparacionElectronicaMicrosoldaduraAvanzadaSinEspaciosParaProbarBreakAnywhereEnMovil",
      shortDescription:
        "Escapado seguro: <script>alert('xss')</script> & Benachrichtigungseinstellungen sin desbordar tarjetas en 320px.",
      highlights: [
        "Benachrichtigungseinstellungen-microsoldadura-bga-sin-espacios-en-movil",
        "Revisión de líneas de poder 3.3V / 5V / 19V",
      ],
      referencePriceClp: 185000,
      showPublicPrice: false,
      isActive: true,
      isFeatured: true,
      displayOrder: 3,
    },
  ];

  const statuses: OrderStatus[] = [
    "RECEIVED",
    "DIAGNOSING",
    "AWAITING_APPROVAL",
    "AWAITING_PART",
    "IN_PROGRESS",
    "READY_FOR_PICKUP",
    "DELIVERED",
    "CANCELLED",
  ];

  const orders: ServiceOrder[] = statuses.map((status, idx) => {
    const client = clients[idx % clients.length];
    const equipment = equipments[idx % equipments.length];
    const isExtreme = idx === 0;
    const total = isExtreme ? 12_450_000 : (idx + 1) * 45_000;
    const partsCost = isExtreme ? 7_900_000 : idx * 12_000;
    const deposit =
      status === "DELIVERED"
        ? total
        : status === "RECEIVED"
          ? 0
          : Math.trunc(total / 2);
    const balance = total - deposit;

    return {
      id: `ord-w${idx + 1}`,
      code: `ST-2026-${String(9001 + idx).padStart(4, "0")}`,
      clientId: client.id,
      equipmentId: equipment.id,
      orderType: (
        ["MAINTENANCE", "REPAIR", "DIAGNOSTIC", "BUILD_UPGRADE"] as OrderType[]
      )[idx % 4],
      deliveryMode: isExtreme
        ? "PICKUP_AND_DELIVERY"
        : (["IN_PERSON", "PICKUP_ONLY", "DELIVERY_ONLY"] as DeliveryMode[])[
            idx % 3
          ],
      serviceAddress: isExtreme ? longAddress240 : null,
      status,
      reportedIssue: isExtreme
        ? "Equipo alcanza 100°C en segundos; enlace enviado por cliente: https://drive.example.cl/capturas/registro-termico-sin-espacios-2026-12-09-hwinfo64-report.csv y solicita respaldo de evidencia."
        : "Revisión técnica programada.",
      technicalDiagnosis:
        idx === 0 ? "Metal líquido desplazado y ventilador obstruido." : null,
      workPerformed:
        status === "DELIVERED" ? "Trabajo completado y probado." : null,
      physicalCondition: null,
      receivedAccessories: null,
      warrantyDays: idx === 0 ? 365 : null,
      estimatedDeliveryDate: "2026-12-15T18:00:00.000Z",
      deliveredAt: status === "DELIVERED" ? "2026-12-05T18:00:00.000Z" : null,
      servicesTotalClp: isExtreme ? 2_450_000 : total,
      partsChargedClp: isExtreme ? 9_950_000 : 0,
      partsCostClp: partsCost,
      deliveryFeeClp: isExtreme ? 50_000 : 0,
      deliveryCostClp: isExtreme ? 25_000 : 0,
      totalChargedClp: total,
      netProfitClp: total - partsCost - (isExtreme ? 25_000 : 0),
      depositPaidClp: deposit,
      balanceDueClp: balance,
      paymentStatus:
        deposit === 0 ? "PENDING" : balance === 0 ? "PAID" : "PARTIAL",
      archivedAt: null,
      createdAt: `2026-12-0${(idx % 8) + 1}T10:00:00.000Z`,
      updatedAt: `2026-12-0${(idx % 8) + 1}T12:00:00.000Z`,
    };
  });

  const orderPhotos: OrderPhoto[] = [
    {
      ...base.orderPhotos[0],
      id: "ph-w1",
      serviceOrderId: "ord-w1",
      stage: "BEFORE",
      isPublic: true,
      caption:
        "Estado inicial extremo antes de intervención con código de referencia sin espacios IMG_20261209_183022_HDR_notebook_disipador_obstruido.JPG",
    },
    {
      ...base.orderPhotos[1],
      id: "ph-w2",
      serviceOrderId: "ord-w1",
      stage: "AFTER",
      isPublic: true,
      caption: "Disipador limpio y pasta renovada.",
    },
  ];

  const galleryCases: GalleryCase[] = [
    {
      id: "gal-w1",
      serviceOrderId: "ord-w1",
      slug: "caso-extremo-workstation-sin-espacios-en-movil-95c-a-62c",
      publicTitle:
        "Recuperación Térmica Extrema de Workstation Móvil de Alto Rendimiento (De 100 °C con Apagados Súbitos a 62 °C Estables Bajo Carga Sostenida)",
      technicalSummary:
        "Intervención documentada con limpieza ultrasónica integral, reemplazo de pads térmicos VRAM/VRM y verificación sin datos personales ni números de serie. Referencia técnica sin espacios: Benchmark-CinebenchR24-ThermalDelta-38C-Verified.",
      equipmentCategory: "NOTEBOOK",
      coverBeforePhotoId: "ph-w1",
      coverAfterPhotoId: "ph-w2",
      status: "PUBLISHED",
      isFeatured: true,
      displayOrder: 1,
      publishedAt: "2026-12-05T18:00:00.000Z",
      createdAt: "2026-12-05T17:00:00.000Z",
      updatedAt: "2026-12-05T18:00:00.000Z",
    },
  ];

  const reviewRequests: ReviewRequest[] = [
    {
      id: "req-w1",
      clientName: clients[0].fullName,
      clientEmail: longEmail,
      clientPhone: "+56984123900",
      equipmentCategory: "NOTEBOOK",
      deliveryMode: "PICKUP_AND_DELIVERY",
      serviceAddress: longAddress240,
      serviceId: "srv-w1",
      serviceName: services[0].name,
      problemDescription:
        "Descripción larga sin saltos: el notebook se apaga al compilar proyectos pesados y suena como turbina; adjunto enlace sin espacios https://example.cl/diagnostico/log-error-kernel-power-41-sin-quiebres-naturales-para-probar-mobile.",
      status: "NEW",
      emailNotificationSent: true,
      internalNotes: null,
      convertedOrderId: null,
      createdAt: "2026-12-08T14:20:00.000Z",
      updatedAt: "2026-12-08T14:20:00.000Z",
    },
    {
      id: "req-w2",
      clientName: "Jo",
      clientEmail: "a@b.test",
      clientPhone: "+56911112222",
      equipmentCategory: "OTHER",
      deliveryMode: "IN_PERSON",
      serviceAddress: null,
      serviceId: null,
      serviceName: null,
      problemDescription: "No enciende.",
      status: "CONTACTED",
      emailNotificationSent: true,
      internalNotes: "Respondió por WhatsApp.",
      convertedOrderId: null,
      createdAt: "2026-12-07T10:00:00.000Z",
      updatedAt: "2026-12-07T11:00:00.000Z",
    },
  ];

  const inventoryItems: InventoryItem[] = [
    {
      id: "inv-w1",
      sku: "SSD-NVME-PCIE5-GEN5-ENTERPRISE-4TB-HEATSINK-REV2026-CL",
      name: "Unidad de Estado Sólido NVMe M.2 PCIe 5.0 x4 de 4TB con Disipador de Aluminio Integrado para Estaciones de Trabajo",
      category: "Almacenamiento Empresarial de Alta Velocidad",
      description:
        "Compatibilidad verificada con placas AM5/LGA1851; ficha: https://specs.example.cl/storage/nvme-gen5-4tb-datasheet.pdf",
      stockQuantity: 1284,
      unitCostClp: 890_000,
      referencePriceClp: 1_250_000,
      isActive: true,
      createdAt: "2026-05-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "inv-w2",
      sku: null,
      name: "Pad",
      category: "Insumos",
      description: null,
      stockQuantity: 0,
      unitCostClp: 0,
      referencePriceClp: 0,
      isActive: true,
      createdAt: "2026-05-02T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
  ];

  return {
    ...base,
    siteSettings: {
      ...base.siteSettings,
      contactEmail: longEmail,
      locationLabel:
        "Santiago, Región Metropolitana — Cobertura ampliada presencial y retiro/entrega coordinada en todas las comunas del Gran Santiago",
      heroTitle:
        "Mantención, diagnóstico y reparación técnica especializada de PCs, notebooks gamer, workstations y consolas con evidencia fotográfica real",
      faqItems: [
        {
          question:
            "¿Qué ocurre si mi equipo presenta una falla compleja de placa madre o sobrecalentamiento crítico en Santiago, Región Metropolitana?",
          answer:
            "Realizamos diagnóstico integral con reporte claro en CLP antes de intervenir. Referencia sin espacios: https://supporttechnical.cl/garantia-y-politica-de-privacidad-de-evidencia-fotografica-2026.",
          isActive: true,
        },
      ],
    },
    services,
    clients,
    equipments,
    orders,
    orderServiceItems: [],
    orderPartItems: [],
    inventoryItems,
    inventoryMovements: [],
    orderPhotos,
    galleryCases,
    reviewRequests,
    nextOrderSequence: 9100,
  };
}

function createHugeDataset(): MockDatabaseState {
  const base = createInitialMockDatabase();
  const categories: EquipmentCategory[] = [
    "PC_DESKTOP",
    "NOTEBOOK",
    "CONSOLE",
    "PERIPHERAL",
    "MOBILE",
    "OTHER",
  ];
  const statuses: OrderStatus[] = [
    "RECEIVED",
    "DIAGNOSING",
    "AWAITING_APPROVAL",
    "AWAITING_PART",
    "IN_PROGRESS",
    "READY_FOR_PICKUP",
    "DELIVERED",
    "CANCELLED",
  ];
  const orderTypes: OrderType[] = [
    "MAINTENANCE",
    "REPAIR",
    "DIAGNOSTIC",
    "BUILD_UPGRADE",
  ];
  const reqStatuses: ReviewRequestStatus[] = [
    "NEW",
    "CONTACTED",
    "CONVERTED",
    "DISCARDED",
  ];

  const clients: Client[] = Array.from({ length: 40 }, (_, i) => ({
    id: `cli-h${i + 1}`,
    fullName: `Cliente Taller ${String(i + 1).padStart(2, "0")} González`,
    phone: `+5698${String(1000000 + i * 7919).slice(0, 7)}`,
    email: `cliente.${i + 1}@example.cl`,
    notes: i % 3 === 0 ? "Prefiere contacto por WhatsApp." : null,
    createdAt: "2026-06-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  }));

  const equipments: Equipment[] = clients.map((client, i) => ({
    id: `eq-h${i + 1}`,
    clientId: client.id,
    category: categories[i % categories.length],
    brand: ["Lenovo", "Asus", "HP", "Sony", "MSI", "Dell"][i % 6],
    model: `Serie Pro ${2020 + (i % 7)}-${String(i + 1).padStart(2, "0")}`,
    serialNumber: i % 2 === 0 ? `SN-HUGE-${String(i + 1).padStart(5, "0")}` : null,
    notes: null,
    createdAt: "2026-06-01T10:05:00.000Z",
    updatedAt: "2026-12-01T10:05:00.000Z",
  }));

  const orders: ServiceOrder[] = Array.from({ length: 125 }, (_, i) => {
    const client = clients[i % clients.length];
    const equipment = equipments[i % equipments.length];
    const status = statuses[i % statuses.length];
    const total = 25000 + (i % 10) * 12000;
    const deposit =
      status === "DELIVERED"
        ? total
        : status === "RECEIVED"
          ? 0
          : Math.trunc(total / 2);
    const balance = total - deposit;
    const day = String((i % 28) + 1).padStart(2, "0");

    return {
      id: `ord-h${i + 1}`,
      code: `ST-2026-${String(1001 + i).padStart(4, "0")}`,
      clientId: client.id,
      equipmentId: equipment.id,
      orderType: orderTypes[i % orderTypes.length],
      deliveryMode: i % 4 === 0 ? "PICKUP_AND_DELIVERY" : "IN_PERSON",
      serviceAddress:
        i % 4 === 0 ? `Calle Ejemplo ${100 + i}, Santiago, Región Metropolitana` : null,
      status,
      reportedIssue: `Mantención preventiva / diagnóstico lote #${i + 1}.`,
      technicalDiagnosis: "Revisión de temperaturas y limpieza interna.",
      workPerformed:
        status === "DELIVERED" ? "Mantención finalizada y probada." : null,
      physicalCondition: "Buen estado general.",
      receivedAccessories: "Cargador",
      warrantyDays: 30,
      estimatedDeliveryDate: `2026-12-${day}T18:00:00.000Z`,
      deliveredAt: status === "DELIVERED" ? `2026-12-${day}T17:00:00.000Z` : null,
      servicesTotalClp: total,
      partsChargedClp: 0,
      partsCostClp: 0,
      deliveryFeeClp: 0,
      deliveryCostClp: 0,
      totalChargedClp: total,
      netProfitClp: total,
      depositPaidClp: deposit,
      balanceDueClp: balance,
      paymentStatus:
        deposit === 0 ? "PENDING" : balance === 0 ? "PAID" : "PARTIAL",
      archivedAt: i >= 120 ? "2026-12-01T10:00:00.000Z" : null,
      createdAt: `2026-11-${day}T10:00:00.000Z`,
      updatedAt: `2026-12-${day}T10:00:00.000Z`,
    };
  });

  const inventoryItems: InventoryItem[] = Array.from({ length: 110 }, (_, i) => ({
    id: `inv-h${i + 1}`,
    sku: `SKU-${String(i + 1).padStart(4, "0")}`,
    name: `Repuesto Técnico ${i + 1} (${["RAM DDR4", "SSD NVMe", "Pasta Térmica", "Ventilador", "Cable HDMI"][i % 5]})`,
    category: ["Memorias RAM", "Almacenamiento", "Consumibles", "Refrigeración", "Cables"][i % 5],
    description: `Ítem de catálogo de prueba #${i + 1}.`,
    stockQuantity: (i * 3) % 25,
    unitCostClp: 5000 + (i % 12) * 3500,
    referencePriceClp: 9000 + (i % 12) * 5500,
    isActive: true,
    createdAt: "2026-05-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  }));

  const inventoryMovements: InventoryMovement[] = inventoryItems
    .slice(0, 30)
    .map((item, i) => ({
      id: `mov-h${i + 1}`,
      inventoryItemId: item.id,
      serviceOrderId: null,
      orderCode: null,
      orderPartItemId: null,
      movementType: "IN",
      quantityDelta: Math.max(1, item.stockQuantity),
      stockAfter: item.stockQuantity,
      reason: "Carga inicial de lote",
      createdAt: "2026-11-15T10:00:00.000Z",
    }));

  const reviewRequests: ReviewRequest[] = Array.from({ length: 45 }, (_, i) => ({
    id: `req-h${i + 1}`,
    clientName: `Solicitante ${String(i + 1).padStart(2, "0")} Rojas`,
    clientEmail: `solicitante.${i + 1}@example.cl`,
    clientPhone: `+5697${String(2000000 + i * 3571).slice(0, 7)}`,
    equipmentCategory: categories[i % categories.length],
    deliveryMode: i % 3 === 0 ? "PICKUP_ONLY" : "IN_PERSON",
    serviceAddress:
      i % 3 === 0 ? `Providencia / Ñuñoa #${i + 1}, Santiago` : null,
    serviceId: base.services[i % base.services.length].id,
    serviceName: base.services[i % base.services.length].name,
    problemDescription: `Consulta masiva #${i + 1}: limpieza preventiva y revisión de temperaturas.`,
    status: reqStatuses[i % reqStatuses.length],
    emailNotificationSent: true,
    internalNotes: null,
    convertedOrderId: null,
    createdAt: `2026-12-${String((i % 28) + 1).padStart(2, "0")}T11:00:00.000Z`,
    updatedAt: `2026-12-${String((i % 28) + 1).padStart(2, "0")}T11:00:00.000Z`,
  }));

  return {
    ...base,
    clients,
    equipments,
    orders,
    orderServiceItems: [],
    orderPartItems: [],
    inventoryItems,
    inventoryMovements,
    reviewRequests,
    nextOrderSequence: 2000,
  };
}

export function createBreakUiDataset(
  mode: Exclude<BreakUiDatasetMode, "demo">
): MockDatabaseState {
  switch (mode) {
    case "empty":
      return createEmptyDataset();
    case "one":
      return createOneDataset();
    case "worst":
      return createWorstDataset();
    case "huge":
      return createHugeDataset();
  }
}
