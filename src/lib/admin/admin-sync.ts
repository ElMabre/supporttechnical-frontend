const ADMIN_COUNTS_EVENT = "st-admin-counts-changed";

/**
 * Notifica al AdminShell (en modo HTTP y Mock) que el contador de solicitudes nuevas
 * pudo cambiar (ej. al actualizar estado o convertir una solicitud en orden).
 */
export function notifyAdminCountsChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ADMIN_COUNTS_EVENT));
}

export function subscribeAdminCountsChanged(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(ADMIN_COUNTS_EVENT, listener);
  return () => {
    window.removeEventListener(ADMIN_COUNTS_EVENT, listener);
  };
}
