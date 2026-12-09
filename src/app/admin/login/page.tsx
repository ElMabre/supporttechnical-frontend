"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyIcon,
  LockSimpleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_MODE } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { useAdminSession } from "@/lib/auth/admin-session";
import {
  DEMO_ADMIN_CREDENTIALS,
  getFirstInvalidFieldId,
  validateLoginForm,
  type LoginFormErrors,
} from "@/lib/auth/admin-session-core";

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, status } = useAdminSession();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<LoginFormErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const errorBannerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (status === "authenticated") {
      router.replace("/admin");
    }
  }, [status, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validateLoginForm(email, password);
    setFieldErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["email", "admin-email"],
      ["password", "admin-password"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace("/admin");
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "No fue posible iniciar sesión. Intenta nuevamente.";
      setFormError(message);
      requestAnimationFrame(() => {
        errorBannerRef.current?.focus();
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoFill = () => {
    setEmail(DEMO_ADMIN_CREDENTIALS.email);
    setPassword(DEMO_ADMIN_CREDENTIALS.password);
    setFieldErrors({});
    setFormError(null);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandLogo businessName="SupportTechnical" surface="light" size="md" />
          <p className="text-xs font-medium text-muted-foreground">
            Panel Administrador · Gestión de Taller
          </p>
        </div>

        <main className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
          <div className="mb-5 space-y-1">
            <h1 className="font-heading text-xl font-bold tracking-tight text-brand-slate">
              Iniciar sesión
            </h1>
            <p className="text-xs text-muted-foreground">
              Acceso exclusivo para administración del taller.
            </p>
          </div>

          {formError ? (
            <div
              ref={errorBannerRef}
              tabIndex={-1}
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs font-medium text-destructive outline-none"
            >
              <WarningCircleIcon
                size={16}
                weight="fill"
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email" className="text-xs font-medium">
                Correo electrónico
              </Label>
              <Input
                id="admin-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="next"
                placeholder="admin@supporttechnical.cl"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "admin-email-error" : undefined
                }
                disabled={submitting}
                className="h-11 border-border-strong bg-card md:h-10"
              />
              {fieldErrors.email ? (
                <p
                  id="admin-email-error"
                  className="text-xs font-medium text-destructive"
                >
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password" className="text-xs font-medium">
                Contraseña
              </Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="go"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? "admin-password-error" : undefined
                  }
                  disabled={submitting}
                  className="h-11 border-border-strong bg-card pr-11 md:h-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeSlashIcon size={17} aria-hidden="true" />
                  ) : (
                    <EyeIcon size={17} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p
                  id="admin-password-error"
                  className="text-xs font-medium text-destructive"
                >
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              variant="default"
              size="lg"
              disabled={submitting}
              className="min-h-11 w-full font-semibold"
            >
              <LockSimpleIcon size={16} weight="bold" aria-hidden="true" />
              {submitting ? "Verificando acceso..." : "Iniciar sesión"}
            </Button>
          </form>

          {API_MODE !== "http" ? (
            <div className="mt-5 rounded-md border border-border bg-muted/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <KeyIcon size={13} className="text-primary" aria-hidden="true" />
                  Modo demo (mock)
                </p>
                <button
                  type="button"
                  onClick={handleQuickDemoFill}
                  disabled={submitting}
                  className="min-h-11 rounded px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 disabled:opacity-50 sm:min-h-8 sm:px-2"
                >
                  Completar
                </button>
              </div>
              <dl className="mt-2 space-y-1 font-mono text-xs text-foreground">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Correo:</dt>
                  <dd className="select-all break-anywhere">
                    {DEMO_ADMIN_CREDENTIALS.email}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Clave:</dt>
                  <dd className="select-all">{DEMO_ADMIN_CREDENTIALS.password}</dd>
                </div>
              </dl>
            </div>
          ) : null}
        </main>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeftIcon size={14} aria-hidden="true" />
            Volver al Sitio Público
          </Link>
        </div>
      </div>
    </div>
  );
}
