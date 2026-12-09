"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowSquareOutIcon,
  CameraIcon,
  GlobeIcon,
  QuestionIcon,
  WarningCircleIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CmsFaqTab } from "@/components/admin/cms/cms-faq-tab";
import { CmsGalleryTab } from "@/components/admin/cms/cms-gallery-tab";
import { CmsServicesTab } from "@/components/admin/cms/cms-services-tab";
import { CmsSiteInfoTab } from "@/components/admin/cms/cms-site-info-tab";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type AdminGalleryCaseDto,
  type AdminServiceDto,
  type SiteSettings,
} from "@/lib/api/types";

type CmsTabKey = "servicios" | "galeria" | "faq" | "sitio";

const VALID_TABS: readonly CmsTabKey[] = [
  "servicios",
  "galeria",
  "faq",
  "sitio",
];

function resolveTabParam(raw: string | null): CmsTabKey {
  if (raw && (VALID_TABS as readonly string[]).includes(raw)) {
    return raw as CmsTabKey;
  }
  return "servicios";
}

export function CmsViewSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-9 w-40" />
      </div>
      <Skeleton className="h-11 w-full max-w-2xl rounded-lg" />
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

export function CmsView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const activeTab = resolveTabParam(searchParams.get("tab"));

  const [settings, setSettings] = React.useState<SiteSettings | null>(null);
  const [services, setServices] = React.useState<AdminServiceDto[]>([]);
  const [galleryCases, setGalleryCases] = React.useState<AdminGalleryCaseDto[]>(
    []
  );
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const reqIdRef = React.useRef(0);

  const loadAll = React.useCallback((): Promise<void> => {
    const reqId = ++reqIdRef.current;
    return Promise.all([
      apiClient.admin.siteSettings.get(),
      apiClient.admin.services.list(),
      apiClient.admin.gallery.list(),
    ])
      .then(([nextSettings, nextServices, nextGallery]) => {
        if (reqId !== reqIdRef.current) return;
        setSettings(nextSettings);
        setServices(nextServices);
        setGalleryCases(nextGallery);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (reqId !== reqIdRef.current) return;
        setLoadError(
          error instanceof ApiError
            ? error.message
            : "No fue posible cargar los datos del CMS."
        );
      })
      .finally(() => {
        if (reqId === reqIdRef.current) {
          setLoading(false);
        }
      });
  }, []);

  React.useEffect(() => {
    void loadAll();
    return subscribeMockStore(() => {
      void loadAll();
    });
  }, [loadAll]);

  const handleTabChange = (value: string) => {
    const nextTab = resolveTabParam(value);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  if (loading) {
    return <CmsViewSkeleton />;
  }

  if (loadError || !settings) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive"
      >
        <div className="flex items-center gap-2 font-semibold">
          <WarningCircleIcon size={18} weight="fill" aria-hidden="true" />
          <span>{loadError ?? "No se encontró la configuración del sitio."}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 bg-card text-foreground md:min-h-9"
          onClick={() => {
            setLoading(true);
            void loadAll();
          }}
        >
          Reintentar carga
        </Button>
      </div>
    );
  }

  const activeFaqCount = settings.faqItems.filter(
    (item) => item.isActive !== false
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <h2 className="font-heading text-lg font-bold tracking-tight text-brand-slate sm:text-xl">
            CMS del Sitio Público
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Administra servicios, galería Antes/Después, FAQ e información de{" "}
            <span className="font-mono font-medium text-foreground">
              supporttechnical.cl
            </span>{" "}
            con sincronización inmediata.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 md:min-h-9"
            nativeButton={false}
            render={
              <a href="/" target="_blank" rel="noopener noreferrer" />
            }
          >
            Ver Sitio Público
            <ArrowSquareOutIcon size={15} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-4"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="h-auto min-h-11 w-max min-w-full justify-start gap-1 p-1 sm:w-fit sm:min-w-0 md:min-h-9">
            <TabsTrigger
              value="servicios"
              className="min-h-9 flex-none gap-1.5 px-3 text-xs font-medium md:min-h-8 md:text-[13px]"
            >
              <WrenchIcon size={15} aria-hidden="true" />
              <span>Servicios</span>
              <span className="rounded-full bg-muted-foreground/15 px-1.5 py-0.5 font-mono text-[11px] tabular-clp">
                {services.length}
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="galeria"
              className="min-h-9 flex-none gap-1.5 px-3 text-xs font-medium md:min-h-8 md:text-[13px]"
            >
              <CameraIcon size={15} aria-hidden="true" />
              <span>Galería Antes/Después</span>
              <span className="rounded-full bg-muted-foreground/15 px-1.5 py-0.5 font-mono text-[11px] tabular-clp">
                {galleryCases.length}
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="faq"
              className="min-h-9 flex-none gap-1.5 px-3 text-xs font-medium md:min-h-8 md:text-[13px]"
            >
              <QuestionIcon size={15} aria-hidden="true" />
              <span>Preguntas Frecuentes (FAQ)</span>
              <span className="rounded-full bg-muted-foreground/15 px-1.5 py-0.5 font-mono text-[11px] tabular-clp">
                {activeFaqCount}
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="sitio"
              className="min-h-9 flex-none gap-1.5 px-3 text-xs font-medium md:min-h-8 md:text-[13px]"
            >
              <GlobeIcon size={15} aria-hidden="true" />
              <span>Información del Sitio y Portafolio</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="servicios" className="mt-0">
          <CmsServicesTab services={services} onRefresh={loadAll} />
        </TabsContent>

        <TabsContent value="galeria" className="mt-0">
          <CmsGalleryTab cases={galleryCases} onRefresh={loadAll} />
        </TabsContent>

        <TabsContent value="faq" className="mt-0">
          <CmsFaqTab settings={settings} onRefresh={loadAll} />
        </TabsContent>

        <TabsContent value="sitio" className="mt-0">
          <CmsSiteInfoTab settings={settings} onRefresh={loadAll} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
