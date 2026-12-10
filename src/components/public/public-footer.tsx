import Link from "next/link";
import {
  ArrowSquareOutIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  LockSimpleIcon,
  MapPinIcon,
} from "@phosphor-icons/react/dist/ssr";
import {
  SocialPlatformIcon,
  WhatsappBrandIcon,
} from "@/components/shared/brand-icons";
import { BrandLogo, formatBrandDomain } from "@/components/shared/brand-logo";
import type { PublicSiteSettingsDto } from "@/lib/api/types";
import { buildWhatsAppUrl } from "@/lib/formatters/whatsapp";
import { DEFAULT_PORTFOLIO_URL } from "@/lib/public/seo";

interface PublicFooterProps {
  settings: PublicSiteSettingsDto;
}

export function PublicFooter({ settings }: PublicFooterProps) {
  const activeSocialLinks = settings.socialLinks.filter(
    (item) => item.isActive && item.url.trim().length > 0
  );
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );
  const portfolioUrl = settings.portfolioUrl?.trim() || DEFAULT_PORTFOLIO_URL;

  return (
    <footer className="border-t border-slate-800 bg-[#0F172A] text-slate-100">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-5 md:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link
              href="/"
              aria-label={`${formatBrandDomain(settings.businessName)} — Ir al inicio`}
              className="inline-flex items-center rounded-md transition-opacity duration-150 hover:opacity-90"
            >
              <BrandLogo
                businessName={settings.businessName}
                logoUrl={settings.logoUrl}
                surface="dark"
              />
            </Link>

            <p className="max-w-[46ch] text-sm leading-relaxed text-slate-300">
              Mantención preventiva, diagnóstico técnico y reparación de PCs,
              notebooks y consolas con evidencia Antes/Después y presupuesto
              transparente en CLP.
            </p>

            <ul className="space-y-2.5 text-sm text-slate-300">
              {settings.locationLabel ? (
                <li className="flex items-start gap-2.5">
                  <MapPinIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-[#3898FF]"
                    aria-hidden="true"
                  />
                  <span className="break-anywhere">{settings.locationLabel}</span>
                </li>
              ) : null}
              {settings.businessHours ? (
                <li className="flex items-start gap-2.5">
                  <ClockIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-[#3898FF]"
                    aria-hidden="true"
                  />
                  <span className="break-anywhere">{settings.businessHours}</span>
                </li>
              ) : null}
              {settings.contactEmail ? (
                <li className="flex items-start gap-2.5">
                  <EnvelopeSimpleIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-[#3898FF]"
                    aria-hidden="true"
                  />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="break-anywhere text-slate-100 underline-offset-4 transition-colors hover:text-[#3898FF] hover:underline"
                  >
                    {settings.contactEmail}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="font-mono text-xs font-medium tracking-[0.12em] text-slate-400 uppercase">
              Navegación
            </h2>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-9 items-center text-slate-300 transition-colors hover:text-white"
                >
                  Inicio
                </Link>
              </li>
              <li>
                <Link
                  href="/servicios"
                  className="inline-flex min-h-9 items-center text-slate-300 transition-colors hover:text-white"
                >
                  Catálogo de Servicios
                </Link>
              </li>
              <li>
                <Link
                  href="/galeria"
                  className="inline-flex min-h-9 items-center text-slate-300 transition-colors hover:text-white"
                >
                  Galería Antes/Después
                </Link>
              </li>
              <li>
                <Link
                  href="/solicitar-revision"
                  className="inline-flex min-h-9 items-center text-slate-300 transition-colors hover:text-white"
                >
                  Solicitar Revisión
                </Link>
              </li>
              {settings.portfolioSectionEnabled ? (
                <li>
                  <a
                    href={portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
                  >
                    <span>Portafolio de Desarrollo</span>
                    <ArrowSquareOutIcon
                      size={14}
                      aria-hidden="true"
                      className="opacity-70"
                    />
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-4 md:col-span-4">
            <h2 className="font-mono text-xs font-medium tracking-[0.12em] text-slate-400 uppercase">
              Contacto y Redes
            </h2>
            <p className="text-sm text-slate-300">
              ¿Prefieres coordinar directo? Escríbenos por WhatsApp o revisa
              nuestros trabajos recientes en redes.
            </p>

            <div className="flex flex-wrap gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-whatsapp px-3.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97]"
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
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3.5 text-sm font-medium text-slate-200 transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] hover:border-[#3898FF] hover:text-white active:scale-[0.97]"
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

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 break-anywhere">
            © 2026 {formatBrandDomain(settings.businessName)}. Todos los
            derechos reservados · Casos públicos anonimizados.
          </p>
          <Link
            href="/admin/login"
            className="inline-flex min-h-9 items-center gap-1.5 self-start text-xs font-medium text-slate-400 transition-colors hover:text-slate-100 sm:self-auto"
          >
            <LockSimpleIcon size={14} aria-hidden="true" />
            Panel de administración
          </Link>
        </div>
      </div>
    </footer>
  );
}
