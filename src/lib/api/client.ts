import { httpApi } from "./http-client.ts";
import { mockApi } from "./mock-store.ts";

export type ApiClient = typeof mockApi;

export const API_MODE: "mock" | "http" =
  process.env.NEXT_PUBLIC_API_MODE === "http" ? "http" : "mock";

/**
 * Fachada única de acceso a datos para Sitio Público y Panel Administrador.
 * Mantiene contratos REST 1:1 con 03-arquitectura-y-api.md para conectar NestJS sin reescribir pantallas.
 */
export const apiClient: ApiClient = API_MODE === "http" ? httpApi : mockApi;
