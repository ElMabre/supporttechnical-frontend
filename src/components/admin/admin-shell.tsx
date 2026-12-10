"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowSquareOutIcon,
  ClipboardTextIcon,
  KeyIcon,
  ListIcon,
  MagnifyingGlassIcon,
  PackageIcon,
  PlusIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  TrayIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import { ApiError } from "@/lib/api/types";
import {
  ADMIN_NAV_ITEMS,
  buildAdminSearchHref,
  isAdminNavActive,
  resolveAdminPageTitle,
  type AdminNavKey,
} from "@/lib/admin/admin-nav";
import { subscribeAdminCountsChanged } from "@/lib/admin/admin-sync";
import { useAdminSession } from "@/lib/auth/admin-session";
import {
  getFirstInvalidFieldId,
  resolveAdminRouteDecision,
  validateChangePasswordForm,
  type ChangePasswordFormErrors,
} from "@/lib/auth/admin-session-core";
import { cn } from "@/lib/utils";

function AdminNavIcon({
  navKey,
  active,
  size = 18,
}: {
  navKey: AdminNavKey;
  active?: boolean;
  size?: number;
}) {
  const weight = active ? "fill" : "regular";
  switch (navKey) {
    case "dashboard":
      return <SquaresFourIcon size={size} weight={weight} aria-hidden="true" />;
    case "requests":
      return <TrayIcon size={size} weight={weight} aria-hidden="true" />;
    case "orders":
      return (
        <ClipboardTextIcon size={size} weight={weight} aria-hidden="true" />
      );
    case "clients":
      return <UsersIcon size={size} weight={weight} aria-hidden="true" />;
    case "inventory":
      return <PackageIcon size={size} weight={weight} aria-hidden="true" />;
    case "cms":
      return (
        <SlidersHorizontalIcon size={size} weight={weight} aria-hidden="true" />
      );
  }
}

export function AdminShellSkeleton() {
  return (
    <div className="flex min-h-[100svh] bg-background">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col">
        <div className="flex h-14 shrink-0 items-center border-b border-border px-4">
          <Skeleton className="h-7 w-40" />
        </div>
        <div className="flex-1 space-y-2 p-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full rounded-md" />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-card pt-[env(safe-area-inset-top,0px)]">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-6">
            <Skeleton className="h-5 w-32" />
            <div className="flex items-center gap-2">
              <Skeleton className="hidden h-9 w-64 md:block lg:w-72" />
              <Skeleton className="h-11 w-24 sm:h-9 sm:w-28" />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:px-6 lg:pt-5 lg:pb-8">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-lg" />
            <Skeleton className="h-72 w-full rounded-lg" />
          </div>
        </main>
      </div>

      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center gap-2 px-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="mx-auto h-8 w-11 rounded-md" />
          ))}
        </div>
      </div>
    </div>
  );
}

function ChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [errors, setErrors] = React.useState<ChangePasswordFormErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const serverErrorRef = React.useRef<HTMLParagraphElement | null>(null);

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setErrors({});
    setServerError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validateChangePasswordForm(
      currentPassword,
      newPassword,
      confirmPassword
    );
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["currentPassword", "cp-current"],
      ["newPassword", "cp-new"],
      ["confirmPassword", "cp-confirm"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSaving(true);
    try {
      await apiClient.auth.changePassword(currentPassword, newPassword);
      toast.success("Contraseña actualizada correctamente.");
      handleOpenChange(false);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "No fue posible cambiar la contraseña.";
      setServerError(message);
      requestAnimationFrame(() => {
        serverErrorRef.current?.focus();
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cambiar contraseña</DialogTitle>
          <DialogDescription>
            Actualiza la clave de acceso del Panel Administrador.
          </DialogDescription>
        </DialogHeader>

        {serverError ? (
          <p
            ref={serverErrorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive outline-none"
          >
            {serverError}
          </p>
        ) : null}

        <form id="change-password-form" onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <Label htmlFor="cp-current" className="text-xs font-medium">
              Contraseña actual
            </Label>
            <Input
              id="cp-current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setErrors((prev) => ({ ...prev, currentPassword: undefined }));
              }}
              aria-invalid={Boolean(errors.currentPassword)}
              aria-describedby={
                errors.currentPassword ? "cp-current-error" : undefined
              }
              disabled={saving}
              className="h-11 border-border-strong bg-card sm:h-9"
            />
            {errors.currentPassword ? (
              <p id="cp-current-error" className="text-xs text-destructive">
                {errors.currentPassword}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="cp-new" className="text-xs font-medium">
              Nueva contraseña (mínimo 8 caracteres)
            </Label>
            <Input
              id="cp-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setErrors((prev) => ({ ...prev, newPassword: undefined }));
              }}
              aria-invalid={Boolean(errors.newPassword)}
              aria-describedby={errors.newPassword ? "cp-new-error" : undefined}
              disabled={saving}
              className="h-11 border-border-strong bg-card sm:h-9"
            />
            {errors.newPassword ? (
              <p id="cp-new-error" className="text-xs text-destructive">
                {errors.newPassword}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="cp-confirm" className="text-xs font-medium">
              Confirmar nueva contraseña
            </Label>
            <Input
              id="cp-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "cp-confirm-error" : undefined
              }
              disabled={saving}
              className="h-11 border-border-strong bg-card sm:h-9"
            />
            {errors.confirmPassword ? (
              <p id="cp-confirm-error" className="text-xs text-destructive">
                {errors.confirmPassword}
              </p>
            ) : null}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 sm:min-h-9"
              onClick={() => handleOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="default"
              className="min-h-11 min-w-[132px] sm:min-h-9"
              disabled={saving}
            >
              {saving ? "Guardando..." : "Guardar clave"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAdminSession();

  const [newRequestsCount, setNewRequestsCount] = React.useState(0);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const loadCounts = () => {
      void apiClient.admin.dashboard
        .getSummary()
        .then((summary) => {
          if (!active) return;
          setNewRequestsCount(summary.newReviewRequestsCount);
        })
        .catch(() => {
          // Mantener último conteo válido si hay fallo transitorio
        });
    };

    loadCounts();
    const unsubscribeMock = subscribeMockStore(loadCounts);
    const unsubscribeCounts = subscribeAdminCountsChanged(loadCounts);
    return () => {
      active = false;
      unsubscribeMock();
      unsubscribeCounts();
    };
  }, [pathname]);

  const pageTitle = resolveAdminPageTitle(pathname);
  const mobilePrimaryItems = React.useMemo(
    () => ADMIN_NAV_ITEMS.filter((item) => item.mobilePrimary),
    []
  );
  const mobileSecondaryItems = React.useMemo(
    () => ADMIN_NAV_ITEMS.filter((item) => !item.mobilePrimary),
    []
  );

  const isSecondaryActive = mobileSecondaryItems.some((item) =>
    isAdminNavActive(pathname, item.href, item.exact)
  );

  const handleQuickSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetHref = buildAdminSearchHref(searchQuery);
    setMobileMenuOpen(false);
    router.push(targetHref);
  };

  return (
    <div className="flex min-h-[100svh] bg-background text-foreground">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 text-sm font-semibold text-primary-foreground"
      >
        Saltar al contenido del panel
      </a>

      {/* SIDEBAR FIJO DESKTOP (240px en >= 1024px) */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col">
        <div className="flex h-14 shrink-0 items-center border-b border-border px-4">
          <Link
            href="/admin"
            aria-label="Panel Administrador SupportTechnical"
            className="inline-flex min-h-10 min-w-0 items-center rounded-md transition-opacity duration-150 hover:opacity-90"
          >
            <BrandLogo
              businessName="SupportTechnical"
              surface="light"
              size="sm"
            />
          </Link>
        </div>

        <nav
          aria-label="Navegación del Panel Administrador"
          className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-2.5 py-3"
        >
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = isAdminNavActive(pathname, item.href, item.exact);
            const showBadge =
              item.key === "requests" && newRequestsCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-9 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-[color,background-color] duration-150 ease-[var(--ease-out)]",
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <AdminNavIcon navKey={item.key} active={active} size={18} />
                  <span className="truncate">{item.label}</span>
                </span>
                {showBadge ? (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-semibold text-primary-foreground tabular-clp">
                    {newRequestsCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-border p-2.5">
          {user ? (
            <div className="mb-1.5 rounded-md bg-muted/60 px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>
          ) : null}

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-9 items-center justify-between gap-2 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <span>Ver Sitio Público</span>
            <ArrowSquareOutIcon size={15} aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setChangePasswordOpen(true)}
            className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <KeyIcon size={15} aria-hidden="true" />
            <span>Cambiar contraseña</span>
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <SignOutIcon size={15} aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* BARRA SUPERIOR COMPACTA (56px + safe-area-inset-top) */}
        <header className="sticky top-0 z-20 border-b border-border bg-card/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-1.5">
              <Link
                href="/admin"
                aria-label="Inicio del Panel Administrador"
                className="-ml-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md lg:hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/logo-st.png"
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  className="size-7 object-contain mix-blend-multiply"
                />
              </Link>
              <h1 className="truncate font-heading text-base font-bold tracking-tight text-brand-slate lg:text-lg">
                {pageTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <form
                onSubmit={handleQuickSearchSubmit}
                role="search"
                aria-label="Buscador rápido de órdenes, clientes o equipos"
                className="relative hidden md:block"
              >
                <MagnifyingGlassIcon
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Buscar orden, cliente o equipo..."
                  aria-label="Buscar por código de orden, cliente o equipo"
                  className="h-9 w-64 border-border-strong bg-background pl-8 text-xs lg:w-72"
                />
              </form>

              <Button
                variant="default"
                size="default"
                className="min-h-11 shrink-0 px-3 text-xs font-semibold sm:min-h-9 sm:text-sm"
                nativeButton={false}
                render={<Link href="/admin/ordenes/nueva" />}
              >
                <PlusIcon size={15} weight="bold" aria-hidden="true" />
                <span className="hidden sm:inline">Nueva Orden</span>
                <span className="sm:hidden">Orden</span>
              </Button>
            </div>
          </div>
        </header>

        {/* CONTENIDO SCROLLEABLE (reserva 64px + safe-area-inset-bottom en móvil) */}
        <main
          id="admin-main-content"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:px-6 lg:pt-5 lg:pb-8"
        >
          {children}
        </main>
      </div>

      {/* BARRA DE NAVEGACIÓN INFERIOR FIJA MÓVIL/TABLET (64px + safe-area en < 1024px) */}
      <nav
        aria-label="Navegación rápida de taller"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm lg:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-stretch">
          {mobilePrimaryItems.map((item) => {
            const active = isAdminNavActive(pathname, item.href, item.exact);
            const showBadge =
              item.key === "requests" && newRequestsCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors active:scale-[0.97]",
                  active
                    ? "font-semibold text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="relative inline-flex">
                  <AdminNavIcon navKey={item.key} active={active} size={20} />
                  {showBadge ? (
                    <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-bold text-primary-foreground tabular-clp">
                      {newRequestsCount > 9 ? "9+" : newRequestsCount}
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate">{item.shortLabel}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-expanded={mobileMenuOpen}
            aria-label="Abrir más secciones del panel"
            className={cn(
              "flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors active:scale-[0.97]",
              isSecondaryActive || mobileMenuOpen
                ? "font-semibold text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ListIcon
              size={20}
              weight={isSecondaryActive || mobileMenuOpen ? "bold" : "regular"}
              aria-hidden="true"
            />
            <span>Más</span>
          </button>
        </div>
      </nav>

      {/* SHEET SECUNDARIO MÓVIL */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="right"
          className="w-[86vw] max-w-sm overflow-y-auto overscroll-contain p-0 pt-[env(safe-area-inset-top,0px)] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
        >
          <SheetHeader className="border-b border-border px-4 py-4 text-left">
            <SheetTitle>
              <BrandLogo
                businessName="SupportTechnical"
                surface="light"
                size="sm"
              />
            </SheetTitle>
            <SheetDescription>
              {user ? `${user.name} · ${user.email}` : "Panel Administrador"}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 p-4">
            <form
              onSubmit={handleQuickSearchSubmit}
              role="search"
              className="space-y-1.5 md:hidden"
            >
              <Label htmlFor="mobile-quick-search" className="text-xs">
                Buscador rápido de órdenes
              </Label>
              <div className="flex gap-2">
                <Input
                  id="mobile-quick-search"
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="ST-2026-0001, cliente o equipo"
                  className="h-11 border-border-strong bg-background"
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="icon"
                  className="size-11 shrink-0"
                  aria-label="Buscar órdenes"
                >
                  <MagnifyingGlassIcon size={17} aria-hidden="true" />
                </Button>
              </div>
            </form>

            <nav aria-label="Secciones secundarias" className="space-y-1">
              <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Más secciones
              </p>
              {mobileSecondaryItems.map((item) => {
                const active = isAdminNavActive(pathname, item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <AdminNavIcon navKey={item.key} active={active} size={19} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-1 border-t border-border pt-3">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <span>Ver Sitio Público</span>
                <ArrowSquareOutIcon size={17} aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setChangePasswordOpen(true);
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <KeyIcon size={18} aria-hidden="true" />
                <span>Cambiar contraseña</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void logout();
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
              >
                <SignOutIcon size={18} aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />
    </div>
  );
}

const emptyHydrationSubscribe = () => () => {};

function useIsHydrated(): boolean {
  return React.useSyncExternalStore(
    emptyHydrationSubscribe,
    () => true,
    () => false
  );
}

export function AdminShellGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useAdminSession();
  const isHydrated = useIsHydrated();

  // Garantiza que SSR y el primer render del cliente produzcan exactamente el mismo árbol DOM.
  const effectiveStatus = isHydrated ? status : "loading";
  const decision = resolveAdminRouteDecision(pathname, effectiveStatus);

  React.useEffect(() => {
    if (!isHydrated) return;
    if (decision === "redirect-to-login") {
      router.replace("/admin/login");
    } else if (decision === "redirect-to-dashboard") {
      router.replace("/admin");
    }
  }, [isHydrated, decision, router]);

  if (decision === "render-login") {
    return <>{children}</>;
  }

  if (decision === "render-shell") {
    return <AdminShell>{children}</AdminShell>;
  }

  return <AdminShellSkeleton />;
}
