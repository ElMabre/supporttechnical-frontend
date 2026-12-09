import test from "node:test";
import assert from "node:assert/strict";
import { resetMockStore } from "../src/lib/api/mock-store.ts";
import { apiClient } from "../src/lib/api/client.ts";
import { ApiError } from "../src/lib/api/types.ts";
import {
  MOCK_ADMIN_SESSION_KEY,
  clearMockAdminSession,
  hasMockAdminSession,
  resolveAdminRouteDecision,
  resolveAdminSessionOnBoot,
  validateChangePasswordForm,
  validateLoginForm,
  writeMockAdminSession,
} from "../src/lib/auth/admin-session-core.ts";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

test("sesión mock persiste, lee y limpia la bandera st_mock_admin_session", () => {
  const storage = createMemoryStorage();
  assert.equal(MOCK_ADMIN_SESSION_KEY, "st_mock_admin_session");
  assert.equal(hasMockAdminSession(storage), false);

  writeMockAdminSession(storage);
  assert.equal(hasMockAdminSession(storage), true);

  clearMockAdminSession(storage);
  assert.equal(hasMockAdminSession(storage), false);
});

test("resolveAdminSessionOnBoot exige bandera mock activa antes de autenticar y en http delega a fetchMe", async () => {
  resetMockStore();
  const storage = createMemoryStorage();
  let fetchMeCalls = 0;
  const fetchMe = async () => {
    fetchMeCalls += 1;
    return apiClient.auth.me();
  };

  // En modo mock sin sesión guardada → no autentica automáticamente
  const unauthMock = await resolveAdminSessionOnBoot({
    apiMode: "mock",
    storage,
    fetchMe,
  });
  assert.equal(unauthMock.status, "unauthenticated");
  assert.equal(unauthMock.user, null);
  assert.equal(fetchMeCalls, 0);

  // Con bandera mock activa → resuelve usuario
  writeMockAdminSession(storage);
  const authMock = await resolveAdminSessionOnBoot({
    apiMode: "mock",
    storage,
    fetchMe,
  });
  assert.equal(authMock.status, "authenticated");
  assert.equal(authMock.user?.email, "admin@supporttechnical.cl");
  assert.equal(fetchMeCalls, 1);

  // En modo http ignora localStorage y delega a fetchMe (cookies HttpOnly)
  clearMockAdminSession(storage);
  const authHttp = await resolveAdminSessionOnBoot({
    apiMode: "http",
    storage,
    fetchMe,
  });
  assert.equal(authHttp.status, "authenticated");
  assert.equal(fetchMeCalls, 2);

  // En modo http si fetchMe falla con 401 → unauthenticated
  const failedHttp = await resolveAdminSessionOnBoot({
    apiMode: "http",
    storage,
    fetchMe: async () => {
      throw new ApiError(401, "No autenticado");
    },
  });
  assert.equal(failedHttp.status, "unauthenticated");
  assert.equal(failedHttp.user, null);
});

test("resolveAdminRouteDecision protege /admin/* y redirige /admin/login si ya hay sesión", () => {
  assert.equal(resolveAdminRouteDecision("/admin", "loading"), "loading");
  assert.equal(
    resolveAdminRouteDecision("/admin", "unauthenticated"),
    "redirect-to-login"
  );
  assert.equal(
    resolveAdminRouteDecision("/admin/ordenes", "unauthenticated"),
    "redirect-to-login"
  );
  assert.equal(
    resolveAdminRouteDecision("/admin", "authenticated"),
    "render-shell"
  );
  assert.equal(
    resolveAdminRouteDecision("/admin/login", "unauthenticated"),
    "render-login"
  );
  assert.equal(
    resolveAdminRouteDecision("/admin/login", "loading"),
    "render-login"
  );
  assert.equal(
    resolveAdminRouteDecision("/admin/login", "authenticated"),
    "redirect-to-dashboard"
  );
});

test("validateLoginForm y validateChangePasswordForm detectan campos inválidos", () => {
  const loginErrors = validateLoginForm("invalido", "");
  assert.ok(loginErrors.email);
  assert.ok(loginErrors.password);
  assert.deepEqual(
    validateLoginForm("admin@supporttechnical.cl", "Admin1234!"),
    {}
  );

  const pwErrors = validateChangePasswordForm("", "1234", "5678");
  assert.ok(pwErrors.currentPassword);
  assert.ok(pwErrors.newPassword);
  assert.ok(pwErrors.confirmPassword);
  assert.deepEqual(
    validateChangePasswordForm("Admin1234!", "NuevaClave2026!", "NuevaClave2026!"),
    {}
  );
});

import {
  ADMIN_NAV_ITEMS,
  buildActiveOrdersBreakdown,
  buildAdminSearchHref,
  isAdminNavActive,
  resolveAdminPageTitle,
} from "../src/lib/admin/admin-nav.ts";

test("ADMIN_NAV_ITEMS expone los 6 módulos oficiales y 4 accesos primarios móviles", () => {
  assert.equal(ADMIN_NAV_ITEMS.length, 6);
  const mobilePrimaries = ADMIN_NAV_ITEMS.filter((item) => item.mobilePrimary);
  assert.deepEqual(
    mobilePrimaries.map((i) => i.href),
    ["/admin", "/admin/solicitudes", "/admin/ordenes", "/admin/inventario"]
  );
});

test("isAdminNavActive y resolveAdminPageTitle resuelven rutas exactas y anidadas", () => {
  assert.equal(isAdminNavActive("/admin", "/admin", true), true);
  assert.equal(isAdminNavActive("/admin/ordenes", "/admin", true), false);
  assert.equal(isAdminNavActive("/admin/ordenes/ord-1", "/admin/ordenes"), true);
  assert.equal(isAdminNavActive("/admin/clientes", "/admin/ordenes"), false);

  assert.equal(resolveAdminPageTitle("/admin"), "Dashboard");
  assert.equal(resolveAdminPageTitle("/admin/solicitudes"), "Solicitudes");
  assert.equal(resolveAdminPageTitle("/admin/ordenes"), "Órdenes de Servicio");
  assert.equal(resolveAdminPageTitle("/admin/ordenes/ord-1"), "Detalle de Orden");
  assert.equal(resolveAdminPageTitle("/admin/clientes"), "Clientes y Equipos");
  assert.equal(resolveAdminPageTitle("/admin/inventario"), "Inventario");
  assert.equal(resolveAdminPageTitle("/admin/cms"), "CMS Sitio Público");
});

test("buildAdminSearchHref construye URL limpia hacia /admin/ordenes", () => {
  assert.equal(buildAdminSearchHref("  ST-2026-0011 "), "/admin/ordenes?q=ST-2026-0011");
  assert.equal(buildAdminSearchHref("   "), "/admin/ordenes");
});

test("buildActiveOrdersBreakdown ordena estados operativos relevantes con conteo > 0", () => {
  const breakdown = buildActiveOrdersBreakdown({
    IN_PROGRESS: 2,
    DIAGNOSING: 1,
    AWAITING_PART: 1,
    RECEIVED: 0,
    READY_FOR_PICKUP: 1,
  });

  assert.deepEqual(
    breakdown.map((b) => [b.status, b.count]),
    [
      ["DIAGNOSING", 1],
      ["IN_PROGRESS", 2],
      ["AWAITING_PART", 1],
      ["READY_FOR_PICKUP", 1],
    ]
  );
});

import {
  createSessionRequestTracker,
  getFirstInvalidFieldId,
} from "../src/lib/auth/admin-session-core.ts";

test("createSessionRequestTracker descarta resoluciones obsoletas ante login o logout concurrente", () => {
  const tracker = createSessionRequestTracker();

  // Simula boot (fetchMe) en vuelo mientras el usuario inicia sesión
  const bootToken = tracker.begin();
  assert.equal(tracker.isCurrent(bootToken), true);

  const loginToken = tracker.begin();
  assert.equal(tracker.isCurrent(bootToken), false);
  assert.equal(tracker.isCurrent(loginToken), true);

  // Un logout posterior invalida tanto boot como login previos
  const logoutToken = tracker.begin();
  assert.equal(tracker.isCurrent(loginToken), false);
  assert.equal(tracker.isCurrent(logoutToken), true);
});

test("getFirstInvalidFieldId retorna el primer campo inválido según orden visual del formulario", () => {
  assert.equal(
    getFirstInvalidFieldId(
      { password: "Requerida" },
      [
        ["email", "admin-email"],
        ["password", "admin-password"],
      ]
    ),
    "admin-password"
  );
  assert.equal(
    getFirstInvalidFieldId(
      { currentPassword: "Req", newPassword: "Corta" },
      [
        ["currentPassword", "cp-current"],
        ["newPassword", "cp-new"],
        ["confirmPassword", "cp-confirm"],
      ]
    ),
    "cp-current"
  );
  assert.equal(
    getFirstInvalidFieldId({}, [["email", "admin-email"]]),
    null
  );
});

test("dashboard.getSummary mantiene coherencia financiera CLP y suma exacta de estados activos", async () => {
  resetMockStore();
  const [summary, me] = await Promise.all([
    apiClient.admin.dashboard.getSummary(),
    apiClient.auth.me(),
  ]);

  assert.equal(me.name, "Matías Guzmán");

  // Facturado = Cobrado + Por cobrar, y Ganancia neta <= Facturado
  assert.equal(typeof summary.currentMonthBilledClp, "number");
  assert.equal(typeof summary.currentMonthPendingClp, "number");
  assert.equal(
    summary.currentMonthBilledClp,
    summary.currentMonthRevenueClp + (summary.currentMonthPendingClp ?? 0)
  );
  assert.ok(summary.currentMonthNetProfitClp <= (summary.currentMonthBilledClp ?? 0));

  // El desglose de estados activos suma exactamente activeOrdersCount (incluyendo READY_FOR_PICKUP)
  const breakdown = buildActiveOrdersBreakdown(summary.activeOrdersByStatus);
  const breakdownTotal = breakdown.reduce((acc, item) => acc + item.count, 0);
  assert.equal(breakdownTotal, summary.activeOrdersCount);
  assert.ok(breakdown.some((item) => item.status === "READY_FOR_PICKUP"));
  // Singular para conteo 1
  const readyItem = breakdown.find((item) => item.status === "READY_FOR_PICKUP");
  assert.equal(readyItem?.label, "Lista para retiro");
});
