"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { API_MODE, apiClient } from "@/lib/api/client";
import { subscribeHttpAuthExpired } from "@/lib/api/http-client";
import type { AdminUser } from "@/lib/api/types";
import {
  MOCK_ADMIN_SESSION_KEY,
  clearMockAdminSession,
  createSessionRequestTracker,
  resolveAdminSessionOnBoot,
  writeMockAdminSession,
  type AdminSessionStatus,
} from "@/lib/auth/admin-session-core";

export interface AdminSessionContextValue {
  user: AdminUser | null;
  status: AdminSessionStatus;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AdminSessionContext =
  React.createContext<AdminSessionContextValue | null>(null);

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function AdminSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = React.useRef(pathname);
  React.useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);
  const [user, setUser] = React.useState<AdminUser | null>(null);
  const [status, setStatus] = React.useState<AdminSessionStatus>("loading");
  const requestTrackerRef = React.useRef(createSessionRequestTracker());

  const checkSession = React.useCallback(async () => {
    const token = requestTrackerRef.current.begin();
    const result = await resolveAdminSessionOnBoot({
      apiMode: API_MODE,
      storage: getBrowserStorage(),
      fetchMe: () => apiClient.auth.me(),
    });
    if (!requestTrackerRef.current.isCurrent(token)) {
      return;
    }
    setUser(result.user);
    setStatus(result.status);
  }, []);

  React.useEffect(() => {
    let active = true;
    const token = requestTrackerRef.current.begin();
    void resolveAdminSessionOnBoot({
      apiMode: API_MODE,
      storage: getBrowserStorage(),
      fetchMe: () => apiClient.auth.me(),
    }).then((result) => {
      if (!active || !requestTrackerRef.current.isCurrent(token)) return;
      setUser(result.user);
      setStatus(result.status);
    });

    const handleStorage = (event: StorageEvent) => {
      if (API_MODE === "mock" && event.key === MOCK_ADMIN_SESSION_KEY) {
        void checkSession();
      }
    };

    const unsubscribeAuthExpired =
      API_MODE === "http"
        ? subscribeHttpAuthExpired(() => {
            requestTrackerRef.current.begin();
            setUser(null);
            setStatus("unauthenticated");
            const currentPath =
              pathnameRef.current.replace(/\/+$/, "") || "/";
            if (
              currentPath.startsWith("/admin") &&
              currentPath !== "/admin/login"
            ) {
              router.replace("/admin/login");
            }
          })
        : () => {};

    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
      unsubscribeAuthExpired();
    };
  }, [checkSession, router]);

  const login = React.useCallback(async (email: string, password: string) => {
    const token = requestTrackerRef.current.begin();
    const authenticatedUser = await apiClient.auth.login(email, password);
    if (!requestTrackerRef.current.isCurrent(token)) {
      return authenticatedUser;
    }
    if (API_MODE === "mock") {
      writeMockAdminSession(getBrowserStorage());
    }
    setUser(authenticatedUser);
    setStatus("authenticated");
    return authenticatedUser;
  }, []);

  const logout = React.useCallback(async () => {
    const token = requestTrackerRef.current.begin();
    try {
      await apiClient.auth.logout();
    } finally {
      if (requestTrackerRef.current.isCurrent(token)) {
        if (API_MODE === "mock") {
          clearMockAdminSession(getBrowserStorage());
        }
        setUser(null);
        setStatus("unauthenticated");
        router.replace("/admin/login");
      }
    }
  }, [router]);

  const value = React.useMemo<AdminSessionContextValue>(
    () => ({
      user,
      status,
      login,
      logout,
      refresh: checkSession,
    }),
    [user, status, login, logout, checkSession]
  );

  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession(): AdminSessionContextValue {
  const ctx = React.useContext(AdminSessionContext);
  if (!ctx) {
    throw new Error(
      "useAdminSession debe utilizarse dentro de AdminSessionProvider."
    );
  }
  return ctx;
}
