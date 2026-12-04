import Link from "next/link";
import {
  ClockIcon,
  EnvelopeSimpleIcon,
  LockSimpleIcon,
  MapPinIcon,
  WrenchIcon,
} from "@phosphor-icons/react/dist/ssr";
import {
  SocialPlatformIcon,
  WhatsappBrandIcon,
} from "@/components/shared/brand-icons";
import type { PublicSiteSettingsDto } from "@/lib/api/types";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";

interface PublicFooterProps {
  settings: PublicSiteSettingsDto;
}

export function PublicFooter({ settings }: PublicFooterProps) {
  const activeSocialLinks = settings.socialLinks.filter(
    (item) => item.isActive && item.url.trim().length > 0
  );
  const whatsappUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );

  return (
    <footer className="border-t border-border bg-card text-foreground">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-5 md:px-6 lg:pb-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-brand-slate"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-slate text-slate-50">
                <WrenchIcon size={18} weight="bold" aria-hidden="true" />
              </span>
              <span className="font-heading text-lg font-bold tracking-tight">
                {settings.businessName}
              </span>
            </Link>

            <p className="max-w-[46ch] text-sm leading-relaxed text-muted-foreground">
              Mantención preventiva, diagnóstico técnico y reparación de PCs,
              notebooks y consolas con evidencia Antes/Después y presupuesto
              transparente en CLP.
            </p>

            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {settings.locationLabel ? (
                <li className="flex items-start gap-2.5">
                  <MapPinIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="break-anywhere">{settings.locationLabel}</span>
                </li>
              ) : null}
              {settings.businessHours ? (
                <li className="flex items-start gap-2.5">
                  <ClockIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="break-anywhere">{settings.businessHours}</span>
                </li>
              ) : null}
              {settings.contactEmail ? (
                <li className="flex items-start gap-2.5">
                  <EnvelopeSimpleIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="break-anywhere text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                  >
                    {settings.contactEmail}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="font-heading text-sm font-semibold tracking-wide text-foreground uppercase">
              Navegación
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-9 items-center text-muted-foreground transition-colors hover:text-primary"
                >
                  Inicio
                </Link>
              </li>
              <li>
                <Link
                  href="/servicios"
                  className="inline-flex min-h-9 items-center text-muted-foreground transition-colors hover:text-primary"
                >
                  Catálogo de Servicios
                </Link>
              </li>
              <li>
                <Link
                  href="/galeria"
                  className="inline-flex min-h-9 items-center text-muted-foreground transition-colors hover:text-primary"
                >
                  Galería Antes/Después
                </Link>
              </li>
              <li>
                <Link
                  href="/solicitar-revision"
                  className="inline-flex min-h-9 items-center text-muted-foreground transition-colors hover:text-primary"
                >
                  Solicitar Revisión
                </Link>
              </li>
              {settings.portfolioSectionEnabled ? (
                <li>
                  <Link
                    href="/#portafolio"
                    className="inline-flex min-h-9 items-center text-muted-foreground transition-colors hover:text-primary"
                  >
                    Portafolio de Desarrollo
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-4 md:col-span-4">
            <h2 className="font-heading text-sm font-semibold tracking-wide text-foreground uppercase">
              Contacto y Redes
            </h2>
            <p className="text-sm text-muted-foreground">
              ¿Prefieres coordinar directo? Escríbenos por WhatsApp o revisa
              nuestros trabajos recientes en redes.
            </p>

            <div className="flex flex-wrap gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-whatsapp bg-card px-3.5 text-sm font-semibold text-whatsapp transition-colors hover:bg-[#f0fdf4]"
              >
                <WhatsappBrandIcon className="size-4" />
                WhatsApp directo
              </a>

              {activeSocialLinks.map((social) => (
                <a
                  key={`${social.platform}-${social.url}`}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <SocialPlatformIcon
                    platform={social.platform}
                    className="size-4"
                  />
                  <span>{social.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 {settings.businessName}. Todos los derechos reservados ·
            Casos públicos anonimizados.
          </p>
          <Link
            href="/admin/login"
            className="inline-flex min-h-9 items-center gap-1.5 self-start text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:self-auto"
          >
            <LockSimpleIcon size={14} aria-hidden="true" />
            Panel de administración
          </Link>
        </div>
      </div>
    </footer>
  );
}
