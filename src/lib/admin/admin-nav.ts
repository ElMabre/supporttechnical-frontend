import type { OrderStatus } from "../domain/enums.ts";

export type AdminNavKey =
  | "dashboard"
  | "requests"
  | "orders"
  | "clients"
  | "inventory"
  | "cms";

export interface AdminNavItem {
  key: AdminNavKey;
  label: string;
  shortLabel: string;
  href: string;
  exact?: boolean;
  mobilePrimary?: boolean;
}

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    shortLabel: "Inicio",
    href: "/admin",
    exact: true,
    mobilePrimary: true,
  },
  {
    key: "requests",
    label: "Solicitudes",
    shortLabel: "Solicitudes",
    href: "/admin/solicitudes",
    mobilePrimary: true,
  },
  {
    key: "orders",
    label: "Órdenes de Servicio",
    shortLabel: "Órdenes",
    href: "/admin/ordenes",
    mobilePrimary: true,
  },
  {
    key: "clients",
    label: "Clientes y Equipos",
    shortLabel: "Clientes",
    href: "/admin/clientes",
    mobilePrimary: false,
  },
  {
    key: "inventory",
    label: "Inventario",
    shortLabel: "Inventario",
    href: "/admin/inventario",
    mobilePrimary: true,
  },
  {
    key: "cms",
    label: "CMS Sitio Público",
    shortLabel: "CMS",
    href: "/admin/cms",
    mobilePrimary: false,
  },
] as const;

export function isAdminNavActive(
  pathname: string,
  href: string,
  exact = false
): boolean {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const normalizedHref = href.replace(/\/+$/, "") || "/";

  if (exact) {
    return normalizedPath === normalizedHref;
  }

  return (
    normalizedPath === normalizedHref ||
    normalizedPath.startsWith(`${normalizedHref}/`)
  );
}

export function resolveAdminPageTitle(pathname: string): string {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  if (normalizedPath === "/admin") return "Dashboard";
  if (normalizedPath === "/admin/solicitudes") return "Solicitudes";
  if (normalizedPath === "/admin/ordenes") return "Órdenes de Servicio";
  if (normalizedPath === "/admin/ordenes/nueva") return "Nueva Orden";
  if (normalizedPath.startsWith("/admin/ordenes/")) return "Detalle de Orden";
  if (normalizedPath === "/admin/clientes") return "Clientes y Equipos";
  if (normalizedPath.startsWith("/admin/clientes/")) return "Detalle de Cliente";
  if (normalizedPath.startsWith("/admin/inventario")) return "Inventario";
  if (normalizedPath.startsWith("/admin/cms")) return "CMS Sitio Público";
  return "Panel Administrador";
}

export function buildAdminSearchHref(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return "/admin/ordenes";
  return `/admin/ordenes?q=${encodeURIComponent(trimmed)}`;
}

const ACTIVE_BREAKDOWN_ORDER: readonly {
  status: OrderStatus;
  singular: string;
  plural: string;
}[] = [
  { status: "RECEIVED", singular: "Recibida", plural: "Recibidas" },
  { status: "DIAGNOSING", singular: "Diagnóstico", plural: "Diagnóstico" },
  { status: "IN_PROGRESS", singular: "En Proceso", plural: "En Proceso" },
  {
    status: "AWAITING_APPROVAL",
    singular: "Esp. Aprobación",
    plural: "Esp. Aprobación",
  },
  {
    status: "AWAITING_PART",
    singular: "Esp. Repuesto",
    plural: "Esp. Repuesto",
  },
  {
    status: "READY_FOR_PICKUP",
    singular: "Lista para retiro",
    plural: "Listas para retiro",
  },
];

export interface ActiveStatusBreakdownItem {
  status: OrderStatus;
  label: string;
  count: number;
}

export function buildActiveOrdersBreakdown(
  byStatus: Partial<Record<OrderStatus, number>>
): ActiveStatusBreakdownItem[] {
  return ACTIVE_BREAKDOWN_ORDER.map((entry) => {
    const count = byStatus[entry.status] ?? 0;
    return {
      status: entry.status,
      label: count === 1 ? entry.singular : entry.plural,
      count,
    };
  }).filter((entry) => entry.count > 0);
}
