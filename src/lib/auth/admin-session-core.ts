import type { AdminUser } from "../api/types.ts";

export const MOCK_ADMIN_SESSION_KEY = "st_mock_admin_session";

export const DEMO_ADMIN_CREDENTIALS = {
  email: "admin@supporttechnical.cl",
  password: "Admin1234!",
} as const;

export type AdminSessionStatus = "loading" | "authenticated" | "unauthenticated";

export type AdminRouteDecision =
  | "render-login"
  | "render-shell"
  | "loading"
  | "redirect-to-login"
  | "redirect-to-dashboard";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function hasMockAdminSession(
  storage: Pick<StorageLike, "getItem"> | null | undefined
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(MOCK_ADMIN_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeMockAdminSession(
  storage: Pick<StorageLike, "setItem"> | null | undefined
): void {
  if (!storage) return;
  try {
    storage.setItem(MOCK_ADMIN_SESSION_KEY, "1");
  } catch {
    // Ignorar storage restringido en navegación privada
  }
}

export function clearMockAdminSession(
  storage: Pick<StorageLike, "removeItem"> | null | undefined
): void {
  if (!storage) return;
  try {
    storage.removeItem(MOCK_ADMIN_SESSION_KEY);
  } catch {
    // Ignorar storage restringido en navegación privada
  }
}

export async function resolveAdminSessionOnBoot(params: {
  apiMode: "mock" | "http";
  storage: StorageLike | null | undefined;
  fetchMe: () => Promise<AdminUser>;
}): Promise<{ status: Exclude<AdminSessionStatus, "loading">; user: AdminUser | null }> {
  const { apiMode, storage, fetchMe } = params;

  if (apiMode === "mock" && !hasMockAdminSession(storage)) {
    return { status: "unauthenticated", user: null };
  }

  try {
    const user = await fetchMe();
    return { status: "authenticated", user };
  } catch {
    if (apiMode === "mock") {
      clearMockAdminSession(storage);
    }
    return { status: "unauthenticated", user: null };
  }
}

export function resolveAdminRouteDecision(
  pathname: string,
  status: AdminSessionStatus
): AdminRouteDecision {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const isLoginRoute = normalizedPath === "/admin/login";

  if (isLoginRoute) {
    return status === "authenticated" ? "redirect-to-dashboard" : "render-login";
  }

  if (status === "loading") {
    return "loading";
  }

  return status === "authenticated" ? "render-shell" : "redirect-to-login";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export function validateLoginForm(
  email: string,
  password: string
): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Ingresa un correo electrónico válido.";
  }

  if (!password) {
    errors.password = "Ingresa tu contraseña.";
  }

  return errors;
}

export interface SessionRequestTracker {
  begin: () => number;
  isCurrent: (token: number) => boolean;
}

export function createSessionRequestTracker(): SessionRequestTracker {
  let latestToken = 0;
  return {
    begin() {
      latestToken += 1;
      return latestToken;
    },
    isCurrent(token: number) {
      return token === latestToken;
    },
  };
}

export function getFirstInvalidFieldId<K extends string>(
  errors: Partial<Record<K, string | undefined>>,
  fieldOrder: readonly (readonly [K, string])[]
): string | null {
  for (const [key, elementId] of fieldOrder) {
    if (Boolean(errors[key])) {
      return elementId;
    }
  }
  return null;
}

export interface ChangePasswordFormErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export function validateChangePasswordForm(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): ChangePasswordFormErrors {
  const errors: ChangePasswordFormErrors = {};

  if (!currentPassword) {
    errors.currentPassword = "Ingresa tu contraseña actual.";
  }

  if (!newPassword || newPassword.length < 8) {
    errors.newPassword = "La nueva contraseña debe tener al menos 8 caracteres.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Confirma la nueva contraseña.";
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
  }

  return errors;
}
