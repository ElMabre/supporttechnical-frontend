"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowSquareOutIcon, ListIcon } from "@phosphor-icons/react";
import { BrandLogo, formatBrandDomain } from "@/components/shared/brand-logo";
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
import type { PublicSiteSettingsDto } from "@/lib/api/types";
import { DEFAULT_PORTFOLIO_URL } from "@/lib/public/seo";
import { cn } from "@/lib/utils";

interface PublicHeaderProps {
  settings: PublicSiteSettingsDto;
}

interface NavItem {
  label: string;
  href: string;
  matchPrefix?: string;
  external?: boolean;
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
      items.push({
        label: "Portafolio",
        href: settings.portfolioUrl?.trim() || DEFAULT_PORTFOLIO_URL,
        external: true,
      });
    }
    return items;
  }, [settings.portfolioSectionEnabled, settings.portfolioUrl]);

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
          aria-label={`${formatBrandDomain(settings.businessName)} — Ir al inicio`}
          className="inline-flex min-h-11 min-w-0 items-center rounded-md pr-1 transition-opacity duration-150 hover:opacity-90"
        >
          <BrandLogo
            businessName={settings.businessName}
            logoUrl={settings.logoUrl}
            surface="light"
          />
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => {
            const active = isNavItemActive(item);
            const itemClassName = cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-[color,background-color] duration-150 ease-[var(--ease-out)]",
              active
                ? "bg-primary/10 text-primary ring-1 ring-inset ring-primary/15"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            );

            if (item.external) {
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={itemClassName}
                >
                  <span>{item.label}</span>
                  <ArrowSquareOutIcon
                    size={14}
                    aria-hidden="true"
                    className="opacity-70"
                  />
                </a>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={itemClassName}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center lg:flex">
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
              <SheetTitle>
                <BrandLogo
                  businessName={settings.businessName}
                  logoUrl={settings.logoUrl}
                  surface="light"
                  size="sm"
                />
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
                  "flex min-h-11 items-center rounded-lg px-3.5 text-base font-medium transition-[color,background-color] duration-150",
                  pathname === "/"
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground hover:bg-muted"
                )}
              >
                Inicio
              </Link>
              {navItems.map((item) => {
                const active = isNavItemActive(item);
                const mobileItemClassName = cn(
                  "flex min-h-11 items-center justify-between gap-2 rounded-lg px-3.5 text-base font-medium transition-[color,background-color] duration-150",
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground hover:bg-muted"
                );

                if (item.external) {
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className={mobileItemClassName}
                    >
                      <span>{item.label}</span>
                      <ArrowSquareOutIcon
                        size={16}
                        aria-hidden="true"
                        className="text-muted-foreground"
                      />
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={mobileItemClassName}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <SheetFooter className="border-t border-border px-4 py-4">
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
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
