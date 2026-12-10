import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  getApiBaseUrl,
  httpApi,
  resetHttpClientStateForTests,
  subscribeHttpAuthExpired,
} from "../src/lib/api/http-client.ts";
import { ApiError } from "../src/lib/api/types.ts";
import { buildSocialPackZipEntries } from "../src/lib/media/zip-export.ts";

const originalFetch = globalThis.fetch;
const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalApiUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_URL;
  } else {
    process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
  }
  resetHttpClientStateForTests();
});

describe("http-client: entorno, credenciales HttpOnly y refresh automático 401", () => {
  it("apunta por defecto a http://localhost:3001/api/v1 y envía credentials: include", async () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    assert.equal(getApiBaseUrl(), "http://localhost:3001/api/v1");

    const calls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify({ id: "admin-1", email: "a@b.cl", name: "Admin", isActive: true, createdAt: "", updatedAt: "" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const me = await httpApi.auth.me();
    assert.equal(me.id, "admin-1");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "http://localhost:3001/api/v1/auth/me");
    assert.equal(calls[0].init?.credentials, "include");
  });

  it("refresca una única vez ante 401 concurrentes y reintenta todas las peticiones", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:3001/api/v1";
    let refreshed = false;
    let refreshCalls = 0;

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      assert.equal(init?.credentials, "include");

      if (url.endsWith("/auth/refresh")) {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 10));
        refreshed = true;
        return new Response(JSON.stringify({ id: "admin-1" }), { status: 200 });
      }

      if (!refreshed) {
        return new Response(
          JSON.stringify({ statusCode: 401, message: "Sesión expirada", code: "TOKEN_EXPIRED" }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }

      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const [clients, orders, services] = await Promise.all([
      httpApi.admin.clients.list(),
      httpApi.admin.orders.list(),
      httpApi.admin.services.list(),
    ]);

    assert.deepEqual(clients, []);
    assert.deepEqual(orders, []);
    assert.deepEqual(services, []);
    assert.equal(refreshCalls, 1, "solo debe ejecutarse un POST /auth/refresh compartido");
  });

  it("no intenta refresh en /auth/login, /auth/refresh ni /auth/logout", async () => {
    const calledUrls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      calledUrls.push(String(input));
      return new Response(
        JSON.stringify({ statusCode: 401, message: "Credenciales inválidas", code: "INVALID_CREDENTIALS" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    await assert.rejects(
      () => httpApi.auth.login("admin@supporttechnical.cl", "bad-pass"),
      (err: unknown) => err instanceof ApiError && err.status === 401
    );
    await assert.rejects(
      () => httpApi.auth.refresh(),
      (err: unknown) => err instanceof ApiError && err.status === 401
    );
    await assert.rejects(
      () => httpApi.auth.logout(),
      (err: unknown) => err instanceof ApiError && err.status === 401
    );

    assert.equal(
      calledUrls.filter((u) => u.endsWith("/auth/refresh")).length,
      1,
      "solo el llamado explícito a httpApi.auth.refresh()"
    );
  });

  it("notifica expiración de sesión si el refresh falla tras un 401", async () => {
    let expiredNotifications = 0;
    const unsubscribe = subscribeHttpAuthExpired(() => {
      expiredNotifications += 1;
    });

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/refresh")) {
        return new Response(JSON.stringify({ statusCode: 401, message: "Refresh inválido" }), {
          status: 401,
        });
      }
      return new Response(
        JSON.stringify({ statusCode: 401, message: "No autenticado", code: "UNAUTHORIZED" }),
        { status: 401 }
      );
    }) as typeof fetch;

    await assert.rejects(
      () => httpApi.admin.dashboard.getSummary(),
      (err: unknown) => err instanceof ApiError && err.status === 401 && err.code === "UNAUTHORIZED"
    );

    unsubscribe();
    assert.equal(expiredNotifications, 1);
  });

  it("propaga 503 CLOUDINARY_NOT_CONFIGURED como ApiError con code intacto", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          statusCode: 503,
          message: "Cloudinary no está configurado en el servidor.",
          code: "CLOUDINARY_NOT_CONFIGURED",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () => httpApi.admin.media.sign("01960000-0000-7000-8000-000000000401", "BEFORE"),
      (err: unknown) =>
        err instanceof ApiError &&
        err.status === 503 &&
        err.code === "CLOUDINARY_NOT_CONFIGURED"
    );
  });

  it("buildSocialPackZipEntries respeta extensiones inferidas de Cloudinary (webp/jpg) y fallback png", () => {
    const entries = buildSocialPackZipEntries({
      orderCode: "ST-2026-0011",
      beforeBytes: new Uint8Array([1]),
      beforeExt: "jpg",
      afterBytes: new Uint8Array([2]),
      afterExt: "webp",
      squareComparisonBytes: new Uint8Array([3]),
      squareExt: "webp",
      portraitComparisonBytes: new Uint8Array([4]),
      portraitExt: "jpg",
      captionText: "Hola redes",
    });

    assert.deepEqual(Object.keys(entries).sort(), [
      "ST-2026-0011-antes.jpg",
      "ST-2026-0011-comparativo-1x1.webp",
      "ST-2026-0011-comparativo-4x5.jpg",
      "ST-2026-0011-despues.webp",
      "caption.txt",
    ]);
  });
});
