"use client";

import * as React from "react";
import {
  ArrowDownIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  CodeIcon,
  FloppyDiskIcon,
  PlusIcon,
  TrashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BrandLogo } from "@/components/shared/brand-logo";
import { apiClient } from "@/lib/api/client";
import {
  ApiError,
  type ProcessStepItem,
  type SiteSettings,
  type SocialLinkItem,
} from "@/lib/api/types";
import {
  reorderListItem,
  validateSiteInfoForm,
  type SiteInfoFormErrors,
} from "@/lib/admin/hito5-cms-helpers";
import {
  DEFAULT_WHATSAPP_MESSAGE,
  DEFAULT_WHATSAPP_NUMBER,
} from "@/lib/formatters/whatsapp";

interface CmsSiteInfoTabProps {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

const SOCIAL_PLATFORMS = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "github", label: "GitHub" },
  { value: "other", label: "Otra red / Web" },
] as const;

export function CmsSiteInfoTab({ settings, onRefresh }: CmsSiteInfoTabProps) {
  return (
    <CmsSiteInfoInner
      key={settings.updatedAt}
      settings={settings}
      onRefresh={onRefresh}
    />
  );
}

function CmsSiteInfoInner({ settings, onRefresh }: CmsSiteInfoTabProps) {
  const [businessName, setBusinessName] = React.useState(settings.businessName);
  const [logoUrl, setLogoUrl] = React.useState(settings.logoUrl ?? "");
  const [whatsappNumber, setWhatsappNumber] = React.useState(
    settings.whatsappNumber || DEFAULT_WHATSAPP_NUMBER
  );
  const [whatsappDefaultMessage, setWhatsappDefaultMessage] = React.useState(
    settings.whatsappDefaultMessage || DEFAULT_WHATSAPP_MESSAGE
  );
  const [contactEmail, setContactEmail] = React.useState(settings.contactEmail);
  const [businessHours, setBusinessHours] = React.useState(
    settings.businessHours ?? ""
  );
  const [locationLabel, setLocationLabel] = React.useState(
    settings.locationLabel ?? "Santiago, Región Metropolitana"
  );
  const [watermarkText, setWatermarkText] = React.useState(
    settings.watermarkText
  );
  const [socialLinks, setSocialLinks] = React.useState<SocialLinkItem[]>(() =>
    settings.socialLinks.map((item) => ({ ...item }))
  );

  const [heroTitle, setHeroTitle] = React.useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = React.useState(settings.heroSubtitle);
  const [heroCtaText, setHeroCtaText] = React.useState(settings.heroCtaText);
  const [aboutTitle, setAboutTitle] = React.useState(settings.aboutTitle);
  const [aboutBody, setAboutBody] = React.useState(settings.aboutBody);
  const [processSteps, setProcessSteps] = React.useState<ProcessStepItem[]>(
    () => settings.processSteps.map((step) => ({ ...step }))
  );

  const [portfolioSectionEnabled, setPortfolioSectionEnabled] = React.useState(
    settings.portfolioSectionEnabled
  );
  const [portfolioTitle, setPortfolioTitle] = React.useState(
    settings.portfolioTitle ?? ""
  );
  const [portfolioDescription, setPortfolioDescription] = React.useState(
    settings.portfolioDescription ?? ""
  );
  const [portfolioUrl, setPortfolioUrl] = React.useState(
    settings.portfolioUrl ?? ""
  );

  const [errors, setErrors] = React.useState<SiteInfoFormErrors>({});
  const [saving, setSaving] = React.useState(false);

  const updateSocial = <K extends keyof SocialLinkItem>(
    index: number,
    field: K,
    value: SocialLinkItem[K]
  ) => {
    setSocialLinks((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
    setErrors((prev) => ({ ...prev, socialLinks: undefined }));
  };

  const addSocialLink = () => {
    setSocialLinks((prev) => [
      ...prev,
      { platform: "instagram", label: "Instagram", url: "https://", isActive: true },
    ]);
  };

  const removeSocialLink = (index: number) => {
    setSocialLinks((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateStep = <K extends keyof ProcessStepItem>(
    index: number,
    field: K,
    value: ProcessStepItem[K]
  ) => {
    setProcessSteps((prev) =>
      prev.map((step, idx) =>
        idx === index ? { ...step, [field]: value } : step
      )
    );
    setErrors((prev) => ({ ...prev, processSteps: undefined }));
  };

  const addStep = () => {
    setProcessSteps((prev) => [
      ...prev,
      { stepNumber: prev.length + 1, title: "", description: "" },
    ]);
  };

  const moveStep = (index: number, direction: "up" | "down") => {
    setProcessSteps((prev) =>
      reorderListItem(prev, index, direction).map((step, idx) => ({
        ...step,
        stepNumber: idx + 1,
      }))
    );
  };

  const removeStep = (index: number) => {
    setProcessSteps((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((step, idx) => ({ ...step, stepNumber: idx + 1 }))
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validation = validateSiteInfoForm({
      businessName,
      logoUrl,
      whatsappNumber,
      whatsappDefaultMessage,
      contactEmail,
      locationLabel,
      watermarkText,
      heroTitle,
      heroSubtitle,
      heroCtaText,
      aboutTitle,
      aboutBody,
      portfolioSectionEnabled,
      portfolioTitle,
      portfolioDescription,
      portfolioUrl,
      socialLinks,
      processSteps,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      toast.error("Revisa los campos marcados antes de guardar.");
      return;
    }

    setSaving(true);
    try {
      const normalizedSteps = processSteps.map((step, idx) => ({
        stepNumber: idx + 1,
        title: step.title.trim(),
        description: step.description.trim(),
      }));
      const normalizedSocials = socialLinks.map((link) => ({
        platform: link.platform.trim() || "other",
        label: link.label.trim(),
        url: link.url.trim(),
        isActive: link.isActive,
      }));

      await apiClient.admin.siteSettings.update({
        businessName: businessName.trim(),
        logoUrl: logoUrl.trim() || null,
        whatsappNumber: whatsappNumber.replace(/[^\d]/g, ""),
        whatsappDefaultMessage: whatsappDefaultMessage.trim(),
        contactEmail: contactEmail.trim(),
        businessHours: businessHours.trim() || null,
        locationLabel: locationLabel.trim() || null,
        watermarkText: watermarkText.trim(),
        socialLinks: normalizedSocials,
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        heroCtaText: heroCtaText.trim(),
        aboutTitle: aboutTitle.trim(),
        aboutBody: aboutBody.trim(),
        processSteps: normalizedSteps,
        portfolioSectionEnabled,
        portfolioTitle: portfolioTitle.trim() || null,
        portfolioDescription: portfolioDescription.trim() || null,
        portfolioUrl: portfolioUrl.trim() || null,
      });
      await onRefresh();
      toast.success(
        "Información del sitio y portafolio guardada y reflejada en vivo en el Sitio Público."
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible guardar la configuración del sitio."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {Object.keys(errors).length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          <WarningCircleIcon
            size={16}
            weight="fill"
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>
            Hay campos con observaciones. Revisa los mensajes resaltados en rojo
            y vuelve a guardar.
          </span>
        </div>
      ) : null}

      {/* SECCIÓN 1: IDENTIDAD, CONTACTO, HORARIOS Y REDES */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Identidad, Contacto y Redes Sociales
            </h2>
            <p className="text-xs text-muted-foreground">
              Visible en el encabezado, banda técnica, footer, botón flotante de
              WhatsApp y marca de agua para redes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-border bg-background px-3 py-1.5">
              <BrandLogo
                businessName={businessName || "SupportTechnical"}
                logoUrl={logoUrl.trim() || null}
                surface="light"
                size="sm"
              />
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-1.5">
              <BrandLogo
                businessName={businessName || "SupportTechnical"}
                logoUrl={logoUrl.trim() || null}
                surface="dark"
                size="sm"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cms-biz-name" className="text-xs font-medium">
              Nombre comercial <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-biz-name"
              value={businessName}
              maxLength={120}
              onChange={(event) => {
                setBusinessName(event.target.value);
                setErrors((prev) => ({ ...prev, businessName: undefined }));
              }}
              aria-invalid={Boolean(errors.businessName)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.businessName ? (
              <p className="text-xs text-destructive">{errors.businessName}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-logo-url" className="text-xs font-medium">
              URL de logo personalizado (vacío usa logo oficial ST)
            </Label>
            <Input
              id="cms-logo-url"
              value={logoUrl}
              onChange={(event) => {
                setLogoUrl(event.target.value);
                setErrors((prev) => ({ ...prev, logoUrl: undefined }));
              }}
              placeholder="/brand/logo-st.png"
              aria-invalid={Boolean(errors.logoUrl)}
              disabled={saving}
              className="h-11 border-border-strong bg-background font-mono md:h-9 md:text-xs"
            />
            {errors.logoUrl ? (
              <p className="text-xs text-destructive">{errors.logoUrl}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-wa-number" className="text-xs font-medium">
              Teléfono / WhatsApp (formato 569XXXXXXXX){" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-wa-number"
              type="tel"
              value={whatsappNumber}
              onChange={(event) => {
                setWhatsappNumber(event.target.value);
                setErrors((prev) => ({ ...prev, whatsappNumber: undefined }));
              }}
              placeholder={DEFAULT_WHATSAPP_NUMBER}
              aria-invalid={Boolean(errors.whatsappNumber)}
              disabled={saving}
              className="h-11 border-border-strong bg-background font-mono tabular-clp md:h-9 md:text-sm"
            />
            {errors.whatsappNumber ? (
              <p className="text-xs text-destructive">{errors.whatsappNumber}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-contact-email" className="text-xs font-medium">
              Correo público de contacto <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-contact-email"
              type="email"
              value={contactEmail}
              onChange={(event) => {
                setContactEmail(event.target.value);
                setErrors((prev) => ({ ...prev, contactEmail: undefined }));
              }}
              placeholder="contacto@supporttechnical.cl"
              aria-invalid={Boolean(errors.contactEmail)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.contactEmail ? (
              <p className="text-xs text-destructive">{errors.contactEmail}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-location" className="text-xs font-medium">
              Ubicación / Cobertura pública
            </Label>
            <Input
              id="cms-location"
              value={locationLabel}
              maxLength={160}
              onChange={(event) => {
                setLocationLabel(event.target.value);
                setErrors((prev) => ({ ...prev, locationLabel: undefined }));
              }}
              placeholder="Santiago, Región Metropolitana (Presencial y retiro a domicilio)"
              aria-invalid={Boolean(errors.locationLabel)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.locationLabel ? (
              <p className="text-xs text-destructive">{errors.locationLabel}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-hours" className="text-xs font-medium">
              Horarios de atención
            </Label>
            <Input
              id="cms-hours"
              value={businessHours}
              onChange={(event) => setBusinessHours(event.target.value)}
              placeholder="Lunes a Viernes 09:30–19:00 · Sábados 10:00–14:00"
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="cms-wa-msg" className="text-xs font-medium">
              Mensaje predeterminado de WhatsApp{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-wa-msg"
              value={whatsappDefaultMessage}
              placeholder={DEFAULT_WHATSAPP_MESSAGE}
              onChange={(event) => {
                setWhatsappDefaultMessage(event.target.value);
                setErrors((prev) => ({
                  ...prev,
                  whatsappDefaultMessage: undefined,
                }));
              }}
              aria-invalid={Boolean(errors.whatsappDefaultMessage)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.whatsappDefaultMessage ? (
              <p className="text-xs text-destructive">
                {errors.whatsappDefaultMessage}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-watermark" className="text-xs font-medium">
              Texto de marca de agua (Paquete para Redes){" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-watermark"
              value={watermarkText}
              maxLength={80}
              onChange={(event) => {
                setWatermarkText(event.target.value);
                setErrors((prev) => ({ ...prev, watermarkText: undefined }));
              }}
              aria-invalid={Boolean(errors.watermarkText)}
              disabled={saving}
              className="h-11 border-border-strong bg-background font-mono md:h-9 md:text-xs"
            />
            {errors.watermarkText ? (
              <p className="text-xs text-destructive">{errors.watermarkText}</p>
            ) : null}
          </div>
        </div>

        {/* Redes sociales */}
        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-foreground">
                Redes Sociales
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Solo las redes activas con URL válida aparecen en el Footer y en
                /solicitar-revision.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 md:min-h-8"
              onClick={addSocialLink}
              disabled={saving}
            >
              <PlusIcon size={14} aria-hidden="true" />
              Agregar red
            </Button>
          </div>

          {errors.socialLinks ? (
            <p className="text-xs text-destructive">{errors.socialLinks}</p>
          ) : null}

          <div className="space-y-2">
            {socialLinks.map((social, idx) => (
              <div
                key={`social-${idx}`}
                className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/30 p-2.5 md:grid-cols-[140px_150px_1fr_auto] md:items-center"
              >
                <select
                  value={social.platform}
                  aria-label={`Plataforma red social ${idx + 1}`}
                  onChange={(event) =>
                    updateSocial(idx, "platform", event.target.value)
                  }
                  disabled={saving}
                  className="h-11 rounded-md border border-border-strong bg-card px-2.5 text-base text-foreground outline-none md:h-9 md:text-xs"
                >
                  {SOCIAL_PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>

                <Input
                  value={social.label}
                  aria-label={`Etiqueta red social ${idx + 1}`}
                  placeholder="Instagram"
                  onChange={(event) =>
                    updateSocial(idx, "label", event.target.value)
                  }
                  disabled={saving}
                  className="h-11 border-border-strong bg-card md:h-9 md:text-xs"
                />

                <Input
                  value={social.url}
                  aria-label={`URL red social ${idx + 1}`}
                  placeholder="https://instagram.com/supporttechnical.cl"
                  onChange={(event) =>
                    updateSocial(idx, "url", event.target.value)
                  }
                  disabled={saving}
                  className="h-11 border-border-strong bg-card font-mono md:h-9 md:text-xs"
                />

                <div className="flex items-center justify-between gap-2 md:justify-end">
                  <div className="inline-flex items-center gap-1.5">
                    <Switch
                      size="sm"
                      checked={social.isActive}
                      onCheckedChange={(checked) =>
                        updateSocial(idx, "isActive", checked)
                      }
                      aria-label={`Activar red social ${social.label || idx + 1}`}
                      disabled={saving}
                    />
                    <span className="text-[11px] text-muted-foreground md:hidden">
                      Activa
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 text-destructive hover:bg-destructive/10 md:size-8"
                    aria-label={`Quitar red social ${social.label || idx + 1}`}
                    onClick={() => removeSocialLink(idx)}
                    disabled={saving}
                  >
                    <TrashIcon size={15} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECCIÓN 2: TEXTOS DE PORTADA Y CÓMO TRABAJAMOS */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="border-b border-border pb-3">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Textos de Portada y &ldquo;Cómo trabajamos&rdquo;
          </h2>
          <p className="text-xs text-muted-foreground">
            Edita el Hero inicial, los pasos del proceso técnico y la banda de
            respaldo sobre el taller.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="cms-hero-title" className="text-xs font-medium">
              Titular principal (Hero) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-hero-title"
              value={heroTitle}
              onChange={(event) => {
                setHeroTitle(event.target.value);
                setErrors((prev) => ({ ...prev, heroTitle: undefined }));
              }}
              aria-invalid={Boolean(errors.heroTitle)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.heroTitle ? (
              <p className="text-xs text-destructive">{errors.heroTitle}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="cms-hero-sub" className="text-xs font-medium">
              Subtítulo de portada <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cms-hero-sub"
              rows={2}
              value={heroSubtitle}
              onChange={(event) => {
                setHeroSubtitle(event.target.value);
                setErrors((prev) => ({ ...prev, heroSubtitle: undefined }));
              }}
              aria-invalid={Boolean(errors.heroSubtitle)}
              disabled={saving}
              className="border-border-strong bg-background md:text-sm"
            />
            {errors.heroSubtitle ? (
              <p className="text-xs text-destructive">{errors.heroSubtitle}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-hero-cta" className="text-xs font-medium">
              Texto botón principal CTA <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-hero-cta"
              value={heroCtaText}
              onChange={(event) => {
                setHeroCtaText(event.target.value);
                setErrors((prev) => ({ ...prev, heroCtaText: undefined }));
              }}
              aria-invalid={Boolean(errors.heroCtaText)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.heroCtaText ? (
              <p className="text-xs text-destructive">{errors.heroCtaText}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-about-title" className="text-xs font-medium">
              Título banda &ldquo;Sobre SupportTechnical&rdquo;{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cms-about-title"
              value={aboutTitle}
              onChange={(event) => {
                setAboutTitle(event.target.value);
                setErrors((prev) => ({ ...prev, aboutTitle: undefined }));
              }}
              aria-invalid={Boolean(errors.aboutTitle)}
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
            {errors.aboutTitle ? (
              <p className="text-xs text-destructive">{errors.aboutTitle}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="cms-about-body" className="text-xs font-medium">
              Descripción del taller <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cms-about-body"
              rows={3}
              value={aboutBody}
              onChange={(event) => {
                setAboutBody(event.target.value);
                setErrors((prev) => ({ ...prev, aboutBody: undefined }));
              }}
              aria-invalid={Boolean(errors.aboutBody)}
              disabled={saving}
              className="border-border-strong bg-background md:text-sm"
            />
            {errors.aboutBody ? (
              <p className="text-xs text-destructive">{errors.aboutBody}</p>
            ) : null}
          </div>
        </div>

        {/* Editor de pasos "Cómo trabajamos" */}
        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-foreground">
              Pasos de &ldquo;Cómo trabajamos tu equipo&rdquo;
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 md:min-h-8"
              onClick={addStep}
              disabled={saving}
            >
              <PlusIcon size={14} aria-hidden="true" />
              Agregar paso
            </Button>
          </div>

          {errors.processSteps ? (
            <p className="text-xs text-destructive">{errors.processSteps}</p>
          ) : null}

          <div className="space-y-2">
            {processSteps.map((step, idx) => (
              <div
                key={`step-${idx}`}
                className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:flex-row sm:items-start"
              >
                <span className="font-mono text-xs font-semibold text-primary tabular-clp sm:pt-2">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 md:grid-cols-2">
                  <Input
                    value={step.title}
                    aria-label={`Título del paso ${idx + 1}`}
                    placeholder="Título del paso"
                    onChange={(event) =>
                      updateStep(idx, "title", event.target.value)
                    }
                    disabled={saving}
                    className="h-11 border-border-strong bg-card md:h-9 md:text-xs"
                  />
                  <Input
                    value={step.description}
                    aria-label={`Descripción del paso ${idx + 1}`}
                    placeholder="Descripción concisa"
                    onChange={(event) =>
                      updateStep(idx, "description", event.target.value)
                    }
                    disabled={saving}
                    className="h-11 border-border-strong bg-card md:h-9 md:text-xs"
                  />
                </div>
                <div className="flex shrink-0 items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-11 md:size-8"
                    disabled={idx === 0 || saving}
                    aria-label={`Subir paso ${idx + 1}`}
                    onClick={() => moveStep(idx, "up")}
                  >
                    <ArrowUpIcon size={14} aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-11 md:size-8"
                    disabled={idx === processSteps.length - 1 || saving}
                    aria-label={`Bajar paso ${idx + 1}`}
                    onClick={() => moveStep(idx, "down")}
                  >
                    <ArrowDownIcon size={14} aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 text-destructive hover:bg-destructive/10 md:size-8"
                    disabled={saving || processSteps.length <= 1}
                    aria-label={`Eliminar paso ${idx + 1}`}
                    onClick={() => removeStep(idx)}
                  >
                    <TrashIcon size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECCIÓN 3: BLOQUE OSCURO PORTAFOLIO DE DESARROLLO */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Bloque Oscuro — Portafolio de Desarrollo
            </h2>
            <p className="text-xs text-muted-foreground">
              Bloque diferenciado (#0F172A) con enlace externo hacia tus
              proyectos de software.
            </p>
          </div>
          <div className="inline-flex items-center gap-2">
            <span className="text-xs font-medium text-foreground">
              Mostrar bloque en portada
            </span>
            <Switch
              checked={portfolioSectionEnabled}
              onCheckedChange={(checked) => {
                setPortfolioSectionEnabled(checked);
                setErrors((prev) => ({ ...prev, portfolioUrl: undefined }));
              }}
              aria-label="Activar bloque de Portafolio de Desarrollo"
              disabled={saving}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cms-port-title" className="text-xs font-medium">
              Título del bloque
            </Label>
            <Input
              id="cms-port-title"
              value={portfolioTitle}
              onChange={(event) => setPortfolioTitle(event.target.value)}
              placeholder="Ingeniería de Software y Desarrollo Web a Medida"
              disabled={saving}
              className="h-11 border-border-strong bg-background md:h-9 md:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cms-port-url" className="text-xs font-medium">
              URL externa (https://){" "}
              {portfolioSectionEnabled ? (
                <span className="text-destructive">*</span>
              ) : null}
            </Label>
            <Input
              id="cms-port-url"
              type="url"
              value={portfolioUrl}
              onChange={(event) => {
                setPortfolioUrl(event.target.value);
                setErrors((prev) => ({ ...prev, portfolioUrl: undefined }));
              }}
              placeholder="https://portafolio.supporttechnical.cl/"
              aria-invalid={Boolean(errors.portfolioUrl)}
              disabled={saving}
              className="h-11 border-border-strong bg-background font-mono md:h-9 md:text-xs"
            />
            {errors.portfolioUrl ? (
              <p className="text-xs text-destructive">{errors.portfolioUrl}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="cms-port-desc" className="text-xs font-medium">
              Descripción del portafolio
            </Label>
            <Textarea
              id="cms-port-desc"
              rows={2}
              value={portfolioDescription}
              onChange={(event) => setPortfolioDescription(event.target.value)}
              disabled={saving}
              className="border-border-strong bg-background md:text-sm"
            />
          </div>
        </div>

        {/* Vista previa en vivo del bloque oscuro #0F172A */}
        {portfolioSectionEnabled ? (
          <div className="rounded-lg border border-slate-800 bg-[#0F172A] p-4 text-slate-50">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[#3898FF] uppercase">
                  <CodeIcon size={13} aria-hidden="true" />
                  Vista previa · Ingeniería &amp; Desarrollo Web
                </span>
                <p className="font-heading text-base font-bold text-white break-anywhere">
                  {portfolioTitle || "Ingeniería de Software y Desarrollo Web"}
                </p>
                {portfolioDescription ? (
                  <p className="line-clamp-2 text-xs text-slate-300 break-anywhere">
                    {portfolioDescription}
                  </p>
                ) : null}
              </div>
              <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-slate-50 px-3 text-xs font-semibold text-slate-950">
                Ver Portafolio
                <ArrowSquareOutIcon size={14} weight="bold" aria-hidden="true" />
              </span>
            </div>
          </div>
        ) : null}
      </section>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 p-3.5 shadow-[var(--shadow-sm)] backdrop-blur-sm lg:bottom-4">
        <p className="text-xs text-muted-foreground">
          Al guardar, los cambios se propagan en tiempo real al Sitio Público.
        </p>
        <Button
          type="submit"
          variant="default"
          className="min-h-11 min-w-[172px] md:min-h-9"
          disabled={saving}
        >
          <FloppyDiskIcon size={16} weight="bold" aria-hidden="true" />
          {saving ? "Guardando..." : "Guardar configuración"}
        </Button>
      </div>
    </form>
  );
}
