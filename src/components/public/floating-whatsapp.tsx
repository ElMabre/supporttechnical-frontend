"use client";

import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";

interface FloatingWhatsappButtonProps {
  whatsappNumber: string;
  defaultMessage: string;
}

export function FloatingWhatsappButton({
  whatsappNumber,
  defaultMessage,
}: FloatingWhatsappButtonProps) {
  const href = buildWhatsappUrl(whatsappNumber, defaultMessage);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-30 pb-[env(safe-area-inset-bottom)]">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Consultar por WhatsApp"
        className="pointer-events-auto inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-whatsapp px-3.5 text-sm font-semibold text-whatsapp-foreground shadow-[var(--shadow-lg)] transition-colors hover:bg-whatsapp-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-4"
      >
        <WhatsappBrandIcon className="size-5 shrink-0" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
