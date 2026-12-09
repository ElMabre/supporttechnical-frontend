import test from "node:test";
import assert from "node:assert/strict";
import {
  createBreakUiDataset,
  resolveBreakUiDatasetMode,
} from "../src/lib/api/mock-worst-case.ts";
import {
  mockApi,
  resetMockStore,
  setMockDatasetOverride,
} from "../src/lib/api/mock-store.ts";

test("resolveBreakUiDatasetMode reconoce los 5 modos y cae a demo en desconocidos", () => {
  assert.equal(resolveBreakUiDatasetMode("worst"), "worst");
  assert.equal(resolveBreakUiDatasetMode("empty"), "empty");
  assert.equal(resolveBreakUiDatasetMode("one"), "one");
  assert.equal(resolveBreakUiDatasetMode("huge"), "huge");
  assert.equal(resolveBreakUiDatasetMode("demo"), "demo");
  assert.equal(resolveBreakUiDatasetMode("invalido"), "demo");
  assert.equal(resolveBreakUiDatasetMode(null), "demo");
});

test("dataset worst respeta contratos, privacidad pública y cubre bordes reales de texto/números", async () => {
  const worst = createBreakUiDataset("worst");
  assert.ok(worst.clients.some((c) => c.fullName.length >= 60));
  assert.ok(
    worst.clients.some(
      (c) => (c.email ?? "").length >= 60 && !(c.email ?? "").includes(" ")
    )
  );
  assert.ok(worst.clients.some((c) => c.fullName.length <= 2));
  assert.ok(worst.orders.some((o) => o.totalChargedClp >= 10_000_000));
  assert.ok(
    worst.orders.some((o) => (o.serviceAddress ?? "").length >= 180)
  );

  setMockDatasetOverride(worst);
  try {
    const publicServices = await mockApi.public.getServices();
    for (const s of publicServices) {
      if (!s.showPublicPrice) {
        assert.equal(s.publicPriceClp, null);
      }
      assert.equal("referencePriceClp" in s, false);
    }

    const publicGallery = await mockApi.public.getGallery();
    for (const g of publicGallery) {
      assert.equal("clientName" in g, false);
      assert.equal("serviceAddress" in g, false);
      assert.ok(g.photos.every((p) => p.isPublic === true));
    }
  } finally {
    setMockDatasetOverride(null);
    resetMockStore();
  }
});

test("datasets empty, one y huge cumplen cardinalidades exactas", () => {
  const empty = createBreakUiDataset("empty");
  assert.equal(empty.services.length, 0);
  assert.equal(empty.galleryCases.length, 0);
  assert.equal(empty.orders.length, 0);
  assert.equal(empty.reviewRequests.length, 0);
  assert.equal(empty.clients.length, 0);
  assert.equal(empty.inventoryItems.length, 0);

  const one = createBreakUiDataset("one");
  assert.equal(one.services.length, 1);
  assert.equal(one.galleryCases.length, 1);
  assert.equal(one.orders.length, 1);
  assert.equal(one.reviewRequests.length, 1);
  assert.equal(one.clients.length, 1);
  assert.equal(one.inventoryItems.length, 1);

  const huge = createBreakUiDataset("huge");
  assert.ok(huge.orders.length >= 120);
  assert.ok(huge.inventoryItems.length >= 100);
  assert.ok(huge.reviewRequests.length >= 40);
});
