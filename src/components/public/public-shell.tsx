"use client";

import * as React from "react";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import type { PublicSiteSettingsDto } from "@/lib/api/types";
import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";
import { FloatingWhatsappButton } from "./floating-whatsapp";

interface PublicShellProps {
  initialSettings: PublicSiteSettingsDto;
  children: React.ReactNode;
}

export function PublicShell({ initialSettings, children }: PublicShellProps) {
  const [settings, setSettings] =
    React.useState<PublicSiteSettingsDto>(initialSettings);

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      void apiClient.public
        .getSiteSettings()
        .then((next) => {
          if (active) setSettings(next);
        })
        .catch(() => {
          // Mantener configuración inicial SSR si falla la red
        });
    };

    sync();
    const unsubscribe = subscribeMockStore(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      <PublicHeader settings={settings} />
      <main id="contenido-principal" className="flex-1">
        {children}
      </main>
      <PublicFooter settings={settings} />
      <FloatingWhatsappButton
        whatsappNumber={settings.whatsappNumber}
        defaultMessage={settings.whatsappDefaultMessage}
      />
    </div>
  );
}
