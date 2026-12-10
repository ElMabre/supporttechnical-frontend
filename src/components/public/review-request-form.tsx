"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeftIcon,
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  LockSimpleIcon,
  MapPinIcon,
  ShieldCheckIcon,
  StorefrontIcon,
  TruckIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SocialPlatformIcon,
  WhatsappBrandIcon,
} from "@/components/shared/brand-icons";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type DeliveryMode,
  type EquipmentCategory,
  type PublicServiceDto,
  type PublicSiteSettingsDto,
  type ReviewRequest,
} from "@/lib/api/types";
import {
  DELIVERY_MODE_LABELS,
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
} from "@/lib/domain/labels";
import { buildWhatsAppUrl } from "@/lib/formatters/whatsapp";
import {
  buildReviewRequestPayload,
  isHomeDeliveryMode,
  resolveInitialReviewForm,
  validateReviewRequestForm,
  type ReviewRequestFieldErrors,
  type ReviewRequestFormValues,
} from "@/lib/public/review-request";
import { cn } from "@/lib/utils";

interface ReviewRequestFormProps {
  initialServices: PublicServiceDto[];
  initialSettings: PublicSiteSettingsDto;
}

const DELIVERY_OPTIONS: {
  value: DeliveryMode;
  title: string;
  description: string;
}[] = [
  {
    value: "IN_PERSON",
    title: "Presencial en taller",
    description: "Traes y retiras tu equipo directamente en el taller.",
  },
  {
    value: "PICKUP_ONLY",
    title: "Solo retiro a domicilio",
    description: "Retiramos tu equipo en tu dirección; retiras en taller.",
  },
  {
    value: "DELIVERY_ONLY",
    title: "Solo entrega a domicilio",
    description: "Traes tu equipo al taller y lo entregamos en tu domicilio.",
  },
  {
    value: "PICKUP_AND_DELIVERY",
    title: "Retiro y entrega a domicilio",
    description: "Coordinamos tanto el retiro como la devolución en tu comuna.",
  },
];

const FIELD_LABELS: Record<keyof ReviewRequestFormValues, string> = {
  clientName: "Nombre completo",
  clientEmail: "Correo electrónico",
  clientPhone: "Teléfono o WhatsApp",
  equipmentCategory: "Categoría de equipo",
  serviceId: "Servicio de interés",
  deliveryMode: "Modalidad de entrega",
  serviceAddress: "Dirección o comuna",
  problemDescription: "Descripción del problema",
  website: "Sitio web",
};

export function ReviewRequestForm({
  initialServices,
  initialSettings,
}: ReviewRequestFormProps) {
  const searchParams = useSearchParams();
  const servicioParam = searchParams.get("servicio");
  const categoriaParam = searchParams.get("categoria");
  const queryKey = `${servicioParam ?? ""}|${categoriaParam ?? ""}`;

  return (
    <ReviewRequestFormInner
      key={queryKey}
      initialServices={initialServices}
      initialSettings={initialSettings}
      servicioParam={servicioParam}
      categoriaParam={categoriaParam}
    />
  );
}

function ReviewRequestFormInner({
  initialServices,
  initialSettings,
  servicioParam,
  categoriaParam,
}: ReviewRequestFormProps & {
  servicioParam: string | null;
  categoriaParam: string | null;
}) {
  const [services, setServices] =
    React.useState<PublicServiceDto[]>(initialServices);
  const [settings, setSettings] =
    React.useState<PublicSiteSettingsDto>(initialSettings);

  const initialSelection = React.useMemo(
    () =>
      resolveInitialReviewForm(
        { servicio: servicioParam, categoria: categoriaParam },
        services
      ),
    [servicioParam, categoriaParam, services]
  );

  const [values, setValues] = React.useState<ReviewRequestFormValues>(() => ({
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    equipmentCategory: initialSelection.equipmentCategory,
    serviceId: initialSelection.serviceId,
    deliveryMode: "IN_PERSON",
    serviceAddress: "",
    problemDescription: "",
    website: "",
  }));

  const [errors, setErrors] = React.useState<ReviewRequestFieldErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedRequest, setSubmittedRequest] =
    React.useState<ReviewRequest | null>(null);

  const errorSummaryRef = React.useRef<HTMLDivElement | null>(null);
  const confirmationRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void Promise.all([
        apiClient.public.getServices(),
        apiClient.public.getSiteSettings(),
      ])
        .then(([nextServices, nextSettings]) => {
          if (!active) return;
          setServices(nextServices);
          setSettings(nextSettings);
        })
        .catch(() => {
          // Mantener catálogo SSR inicial si falla la red
        });
    };

    sync();
    const unsubscribe = subscribeMockStore(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const updateField = <K extends keyof ReviewRequestFormValues>(
    field: K,
    value: ReviewRequestFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleServiceChange = (nextServiceId: string) => {
    const selected = services.find((item) => item.id === nextServiceId);
    setValues((prev) => ({
      ...prev,
      serviceId: nextServiceId,
      equipmentCategory: selected ? selected.category : prev.equipmentCategory,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validateReviewRequestForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const payload = buildReviewRequestPayload(values);
      const created = await apiClient.public.createReviewRequest(payload);
      setSubmittedRequest(created);
      requestAnimationFrame(() => {
        confirmationRef.current?.focus();
      });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "No pudimos enviar tu solicitud en este momento. Inténtalo nuevamente o contáctanos por WhatsApp.";
      setSubmitError(message);
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedRequest(null);
    setErrors({});
    setSubmitError(null);
    setValues({
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      equipmentCategory: initialSelection.equipmentCategory,
      serviceId: initialSelection.serviceId,
      deliveryMode: "IN_PERSON",
      serviceAddress: "",
      problemDescription: "",
      website: "",
    });
  };

  const errorEntries = Object.entries(errors) as [
    keyof ReviewRequestFormValues,
    string,
  ][];

  const activeSocialLinks = settings.socialLinks.filter(
    (item) => item.isActive && item.url.trim().length > 0
  );

  const generalWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );

  const showAddressField = isHomeDeliveryMode(values.deliveryMode);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Columna principal: Formulario o Confirmación */}
      <div className="lg:col-span-8">
        {submittedRequest ? (
          <div
            ref={confirmationRef}
            tabIndex={-1}
            role="status"
            aria-live="polite"
            className="space-y-6 rounded-2xl border border-emerald-200 bg-card p-6 shadow-[var(--shadow-sm)] outline-none sm:p-8"
          >
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-success">
                <CheckCircleIcon size={24} weight="fill" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-bold text-brand-slate sm:text-2xl">
                  ¡Solicitud de revisión recibida!
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Gracias,{" "}
                  <span className="font-semibold text-foreground">
                    {submittedRequest.clientName}
                  </span>
                  . Registramos tu solicitud y te contactaremos a la brevedad
                  para confirmar el diagnóstico y horario.
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-background p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Equipo
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {EQUIPMENT_CATEGORY_LABELS[submittedRequest.equipmentCategory]}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Modalidad de entrega
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {DELIVERY_MODE_LABELS[submittedRequest.deliveryMode]}
                </dd>
              </div>
              {submittedRequest.serviceName ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Servicio de interés
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {submittedRequest.serviceName}
                  </dd>
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">
                  Detalle enviado
                </dt>
                <dd className="mt-0.5 whitespace-pre-line text-foreground break-anywhere">
                  {submittedRequest.problemDescription}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                variant="whatsapp"
                size="lg"
                className="min-h-12 w-full sm:w-auto"
                nativeButton={false}
                render={
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsappNumber,
                      `Hola SupportTechnical, acabo de enviar una Solicitud de Revisión a nombre de ${submittedRequest.clientName} (${EQUIPMENT_CATEGORY_LABELS[submittedRequest.equipmentCategory]}). ¿Podemos coordinar por aquí?`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsappBrandIcon className="size-4" />
                Acelerar coordinación por WhatsApp
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="min-h-12 w-full sm:w-auto"
                onClick={handleReset}
              >
                Enviar otra solicitud
              </Button>

              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                <ArrowLeftIcon size={15} aria-hidden="true" />
                Volver al inicio
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-8"
          >
            {/* Resumen de errores enfocable al fallar el envío */}
            {errorEntries.length > 0 || submitError ? (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                role="alert"
                aria-live="assertive"
                className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive outline-none"
              >
                <div className="flex items-start gap-2.5">
                  <WarningCircleIcon
                    size={18}
                    weight="fill"
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-1.5">
                    <p className="font-semibold">
                      {submitError ||
                        "Revisa los campos marcados antes de enviar tu solicitud:"}
                    </p>
                    {errorEntries.length > 0 ? (
                      <ul className="list-disc space-y-1 pl-4">
                        {errorEntries.map(([field, message]) => (
                          <li key={field}>
                            <a
                              href={`#field-${field}`}
                              className="underline underline-offset-2 hover:opacity-80"
                            >
                              {FIELD_LABELS[field]}: {message}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* Campo honeypot anti-spam oculto para usuarios reales */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="field-website">Sitio web</label>
              <input
                id="field-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={values.website}
                onChange={(event) => updateField("website", event.target.value)}
              />
            </div>

            {/* Datos de contacto */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="field-clientName" className="text-sm font-medium">
                  Nombre completo <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="field-clientName"
                  name="clientName"
                  type="text"
                  autoComplete="name"
                  placeholder="Ej. Camila Rojas"
                  value={values.clientName}
                  onChange={(event) =>
                    updateField("clientName", event.target.value)
                  }
                  aria-invalid={Boolean(errors.clientName)}
                  aria-describedby={
                    errors.clientName ? "field-clientName-error" : undefined
                  }
                  className="min-h-11 bg-background"
                />
                {errors.clientName ? (
                  <p
                    id="field-clientName-error"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.clientName}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="field-clientEmail"
                  className="text-sm font-medium"
                >
                  Correo electrónico <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="field-clientEmail"
                  name="clientEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="tu.correo@ejemplo.cl"
                  value={values.clientEmail}
                  onChange={(event) =>
                    updateField("clientEmail", event.target.value)
                  }
                  aria-invalid={Boolean(errors.clientEmail)}
                  aria-describedby={
                    errors.clientEmail ? "field-clientEmail-error" : undefined
                  }
                  className="min-h-11 bg-background"
                />
                {errors.clientEmail ? (
                  <p
                    id="field-clientEmail-error"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.clientEmail}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="field-clientPhone"
                  className="text-sm font-medium"
                >
                  Teléfono / WhatsApp <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="field-clientPhone"
                  name="clientPhone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+56 9 1234 5678"
                  value={values.clientPhone}
                  onChange={(event) =>
                    updateField("clientPhone", event.target.value)
                  }
                  aria-invalid={Boolean(errors.clientPhone)}
                  aria-describedby={
                    errors.clientPhone ? "field-clientPhone-error" : undefined
                  }
                  className="min-h-11 bg-background"
                />
                {errors.clientPhone ? (
                  <p
                    id="field-clientPhone-error"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.clientPhone}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Equipo y servicio opcional */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label
                  htmlFor="field-equipmentCategory"
                  className="text-sm font-medium"
                >
                  Categoría de equipo <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <select
                    id="field-equipmentCategory"
                    name="equipmentCategory"
                    value={values.equipmentCategory}
                    onChange={(event) =>
                      updateField(
                        "equipmentCategory",
                        event.target.value as EquipmentCategory
                      )
                    }
                    className="min-h-11 w-full appearance-none rounded-lg border border-input bg-background py-2 pr-9 pl-3 text-base text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 md:text-sm"
                  >
                    {EQUIPMENT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {EQUIPMENT_CATEGORY_LABELS[category]}
                      </option>
                    ))}
                  </select>
                  <CaretDownIcon
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="field-serviceId" className="text-sm font-medium">
                  Servicio de interés{" "}
                  <span className="font-normal text-muted-foreground">
                    (opcional)
                  </span>
                </Label>
                <div className="relative">
                  <select
                    id="field-serviceId"
                    name="serviceId"
                    value={values.serviceId}
                    onChange={(event) => handleServiceChange(event.target.value)}
                    className="min-h-11 w-full appearance-none rounded-lg border border-input bg-background py-2 pr-9 pl-3 text-base text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 md:text-sm"
                  >
                    <option value="">
                      No estoy seguro / Diagnóstico general
                    </option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                  <CaretDownIcon
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
              </div>
            </div>

            {/* Modalidad de Entrega (Radio-cards accesibles) */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">
                Modalidad de entrega preferida{" "}
                <span className="text-destructive">*</span>
              </legend>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {DELIVERY_OPTIONS.map((option) => {
                  const selected = values.deliveryMode === option.value;
                  const Icon =
                    option.value === "IN_PERSON" ? StorefrontIcon : TruckIcon;

                  return (
                    <label
                      key={option.value}
                      className={cn(
                        "flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-1",
                        selected
                          ? "border-primary bg-primary/5"
                          : "border-border-strong bg-background hover:border-primary/60"
                      )}
                    >
                      <input
                        type="radio"
                        name="deliveryMode"
                        value={option.value}
                        checked={selected}
                        onChange={() =>
                          updateField("deliveryMode", option.value)
                        }
                        className="mt-1 size-4 shrink-0 accent-primary"
                      />
                      <span className="min-w-0 space-y-0.5">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <Icon
                            size={15}
                            className="shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{option.title}</span>
                        </span>
                        <span className="block text-xs leading-snug text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Despliegue progresivo de dirección solo en modalidades a domicilio */}
              {showAddressField ? (
                <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-4">
                  <Label
                    htmlFor="field-serviceAddress"
                    className="text-sm font-medium"
                  >
                    Dirección o comuna de referencia{" "}
                    <span className="font-normal text-muted-foreground">
                      (opcional)
                    </span>
                  </Label>
                  <Input
                    id="field-serviceAddress"
                    name="serviceAddress"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Ej. Ñuñoa, cerca de Metro Chile España"
                    value={values.serviceAddress}
                    onChange={(event) =>
                      updateField("serviceAddress", event.target.value)
                    }
                    aria-describedby="field-serviceAddress-privacy"
                    className="min-h-11 bg-card"
                  />
                  <p
                    id="field-serviceAddress-privacy"
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <LockSimpleIcon
                      size={14}
                      className="shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      Solo para coordinar el traslado; nunca se publica.
                    </span>
                  </p>
                </div>
              ) : null}
            </fieldset>

            {/* Descripción del problema */}
            <div className="space-y-2">
              <Label
                htmlFor="field-problemDescription"
                className="text-sm font-medium"
              >
                Cuéntanos qué problema presenta tu equipo{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="field-problemDescription"
                name="problemDescription"
                rows={4}
                placeholder="Ej. Marca/modelo aproximado, si se calienta, hace ruido, no enciende o necesitas upgrade de SSD/RAM."
                value={values.problemDescription}
                onChange={(event) =>
                  updateField("problemDescription", event.target.value)
                }
                aria-invalid={Boolean(errors.problemDescription)}
                aria-describedby={
                  errors.problemDescription
                    ? "field-problemDescription-error"
                    : "field-problemDescription-hint"
                }
                className="bg-background"
              />
              {errors.problemDescription ? (
                <p
                  id="field-problemDescription-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.problemDescription}
                </p>
              ) : (
                <p
                  id="field-problemDescription-hint"
                  className="text-xs text-muted-foreground"
                >
                  Mientras más detalle nos entregues, más rápida será la
                  evaluación inicial.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheckIcon
                  size={15}
                  className="shrink-0 text-success"
                  aria-hidden="true"
                />
                <span>
                  Sin compromiso de compra · Presupuesto claro en CLP.
                </span>
              </p>

              <Button
                type="submit"
                variant="cta"
                size="lg"
                disabled={isSubmitting}
                className="min-h-12 w-full sm:w-auto sm:min-w-[236px]"
              >
                {isSubmitting
                  ? "Enviando solicitud..."
                  : "Enviar Solicitud de Revisión"}
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Columna lateral (inferior en móvil): Vías alternativas */}
      <aside className="space-y-5 lg:col-span-4">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-heading text-lg font-semibold text-brand-slate">
            ¿Prefieres escribir directo?
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Si tienes una duda rápida o quieres enviarnos una foto del problema,
            escríbenos directo por WhatsApp.
          </p>

          <Button
            variant="whatsapp-outline"
            size="lg"
            className="min-h-12 w-full"
            nativeButton={false}
            render={
              <a
                href={generalWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <WhatsappBrandIcon className="size-4" />
            Consultar por WhatsApp
          </Button>

          <div className="space-y-3 border-t border-border pt-4 text-sm text-muted-foreground">
            {settings.businessHours ? (
              <div className="flex items-start gap-2.5">
                <ClockIcon
                  size={16}
                  className="mt-0.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="break-anywhere">{settings.businessHours}</span>
              </div>
            ) : null}

            {settings.locationLabel ? (
              <div className="flex items-start gap-2.5">
                <MapPinIcon
                  size={16}
                  className="mt-0.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="break-anywhere">{settings.locationLabel}</span>
              </div>
            ) : null}

            {settings.contactEmail ? (
              <div className="flex items-start gap-2.5">
                <EnvelopeSimpleIcon
                  size={16}
                  className="mt-0.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="break-anywhere text-foreground underline-offset-4 hover:text-primary hover:underline"
                >
                  {settings.contactEmail}
                </a>
              </div>
            ) : null}
          </div>

          {activeSocialLinks.length > 0 ? (
            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Redes sociales
              </p>
              <div className="flex flex-wrap gap-2">
                {activeSocialLinks.map((social) => (
                  <a
                    key={`${social.platform}-${social.url}`}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-strong bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <SocialPlatformIcon
                      platform={social.platform}
                      className="size-3.5"
                    />
                    <span>{social.label}</span>
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
