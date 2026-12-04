"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListIcon, WrenchIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import type { PublicSiteSettingsDto } from "@/lib/api/types";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";
import { cn } from "@/lib/utils";

interface PublicHeaderProps {
  settings: PublicSiteSettingsDto;
}

interface NavItem {
  label: string;
  href: string;
  matchPrefix?: string;
}

export function PublicHeader({ settings }: PublicHeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems = React.useMemo<NavItem[]>(() => {
    const items: NavItem[] = [
      { label: "Servicios", href: "/servicios", matchPrefix: "/servicios" },
      {
        label: "Galería Antes/Después",
        href: "/galeria",
        matchPrefix: "/galeria",
      },
      { label: "Cómo trabajamos", href: "/#como-trabajamos" },
    ];
    if (settings.portfolioSectionEnabled) {
      items.push({ label: "Portafolio", href: "/#portafolio" });
    }
    return items;
  }, [settings.portfolioSectionEnabled]);

  const whatsappUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    settings.whatsappDefaultMessage
  );

  const isNavItemActive = (item: NavItem) => {
    if (!item.matchPrefix) return false;
    return (
      pathname === item.matchPrefix ||
      pathname.startsWith(`${item.matchPrefix}/`)
    );
  };

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-border bg-card/95 backdrop-blur-sm">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Saltar al contenido principal
      </a>

      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-5 md:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-md pr-1 text-brand-slate transition-colors hover:text-primary"
        >
          {settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={settings.logoUrl}
              alt={settings.businessName}
              className="size-8 shrink-0 rounded-lg object-contain"
            />
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-slate text-slate-50">
              <WrenchIcon size={18} weight="bold" aria-hidden="true" />
            </span>
          )}
          <span className="truncate font-heading text-lg font-bold tracking-tight">
            {settings.businessName}
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => {
            const active = isNavItemActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Button
            variant="whatsapp-outline"
            size="default"
            nativeButton={false}
            render={
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <WhatsappBrandIcon className="size-4" />
            WhatsApp
          </Button>
          <Button
            variant="cta"
            size="default"
            nativeButton={false}
            render={<Link href="/solicitar-revision" />}
          >
            Solicitar Revisión
          </Button>
        </div>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="icon-lg"
                className="min-h-11 min-w-11 lg:hidden"
                aria-label="Abrir menú de navegación"
              />
            }
          >
            <ListIcon size={22} weight="bold" aria-hidden="true" />
          </SheetTrigger>

          <SheetContent side="right" className="w-[86vw] max-w-sm p-0">
            <SheetHeader className="border-b border-border px-5 py-4 text-left">
              <SheetTitle className="font-heading text-lg font-bold text-brand-slate">
                {settings.businessName}
              </SheetTitle>
              <SheetDescription>
                Mantención y reparación técnica de PCs, notebooks y consolas.
              </SheetDescription>
            </SheetHeader>

            <nav
              aria-label="Navegación móvil"
              className="flex flex-col gap-1.5 px-4 py-4"
            >
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={pathname === "/" ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3.5 text-base font-medium transition-colors",
                  pathname === "/"
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground hover:bg-muted"
                )}
              >
                Inicio
              </Link>
              {navItems.map((item) => {
                const active = isNavItemActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-lg px-3.5 text-base font-medium transition-colors",
                      active
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <SheetFooter className="gap-2.5 border-t border-border px-4 py-4">
              <Button
                variant="cta"
                size="lg"
                className="min-h-11 w-full"
                nativeButton={false}
                onClick={() => setMobileMenuOpen(false)}
                render={<Link href="/solicitar-revision" />}
              >
                Solicitar Revisión
              </Button>
              <Button
                variant="whatsapp-outline"
                size="lg"
                className="min-h-11 w-full"
                nativeButton={false}
                onClick={() => setMobileMenuOpen(false)}
                render={
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsappBrandIcon className="size-4" />
                Consultar por WhatsApp
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
