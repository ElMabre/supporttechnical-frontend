"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { ListPagination } from "@/components/shared/list-pagination";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  validateClientForm,
  type ClientFormErrors,
} from "@/lib/admin/hito4a-helpers";
import { paginateItems } from "@/lib/admin/hito5-cms-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type Client,
  type ClientDetailDto,
} from "@/lib/api/types";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";

export function ClientsManagerSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-9 w-full sm:w-80" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

export function ClientFormDialog({
  client,
  open,
  onOpenChange,
  onSaved,
}: {
  client: Client | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (saved: Client) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ClientFormDialogInner
          key={client?.id ?? "new"}
          client={client}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function ClientFormDialogInner({
  client,
  onOpenChange,
  onSaved,
}: {
  client: Client | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (saved: Client) => void;
}) {
  const isEditing = Boolean(client);
  const [fullName, setFullName] = React.useState(client?.fullName ?? "");
  const [phone, setPhone] = React.useState(client?.phone ?? "");
  const [email, setEmail] = React.useState(client?.email ?? "");
  const [notes, setNotes] = React.useState(client?.notes ?? "");
  const [errors, setErrors] = React.useState<ClientFormErrors>({});
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateClientForm({ fullName, phone, email });
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["fullName", "cli-name"],
      ["phone", "cli-phone"],
      ["email", "cli-email"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        notes: notes.trim() || null,
      };
      const saved = client
        ? await apiClient.admin.clients.update(client.id, payload)
        : await apiClient.admin.clients.create(payload);

      toast.success(
        isEditing
          ? `Datos de ${saved.fullName} actualizados.`
          : `Cliente ${saved.fullName} creado correctamente.`
      );
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible guardar los datos del cliente."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Editar cliente" : "Nuevo cliente"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Actualiza la información de contacto o notas internas del cliente."
            : "Registra un cliente para asociar equipos y órdenes de servicio."}
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1">
          <Label htmlFor="cli-name" className="text-xs font-medium">
            Nombre completo *
          </Label>
          <Input
            id="cli-name"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              setErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            placeholder="Ej. Matías Fernández"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "cli-name-error" : undefined}
            className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
            disabled={saving}
          />
          {errors.fullName ? (
            <p id="cli-name-error" className="text-xs text-destructive">
              {errors.fullName}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="cli-phone" className="text-xs font-medium">
            Teléfono / WhatsApp *
          </Label>
          <Input
            id="cli-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setErrors((prev) => ({ ...prev, phone: undefined }));
            }}
            placeholder="+56 9 8765 4321"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "cli-phone-error" : undefined}
            className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-xs"
            disabled={saving}
          />
          {errors.phone ? (
            <p id="cli-phone-error" className="text-xs text-destructive">
              {errors.phone}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="cli-email" className="text-xs font-medium">
            Correo electrónico (opcional)
          </Label>
          <Input
            id="cli-email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="cliente@correo.cl"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "cli-email-error" : undefined}
            className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
            disabled={saving}
          />
          {errors.email ? (
            <p id="cli-email-error" className="text-xs text-destructive">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="cli-notes" className="text-xs font-medium">
            Notas internas (opcional)
          </Label>
          <Textarea
            id="cli-notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ej. Prefiere contacto después de las 18:00 hrs..."
            className="border-border-strong bg-card md:text-sm"
            disabled={saving}
          />
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-9"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 sm:min-h-9"
            disabled={saving}
          >
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Crear cliente"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function ClientsManager() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [clients, setClients] = React.useState<ClientDetailDto[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const reqIdRef = React.useRef(0);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const loadClients = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void apiClient.admin.clients
      .list(debouncedQuery)
      .then((list) =>
        Promise.all(
          list.map((client) => apiClient.admin.clients.getById(client.id))
        )
      )
      .then((details) => {
        if (reqId !== reqIdRef.current) return;
        setClients(details);
        setLoadError(null);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setLoadError("No se pudo cargar el directorio de clientes.");
        setClients([]);
      });
  }, [debouncedQuery]);

  React.useEffect(() => {
    loadClients();
    const unsubscribe = subscribeMockStore(() => {
      loadClients();
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [loadClients]);

  if (loadError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
      >
        <span>{loadError}</span>
        <Button type="button" variant="outline" size="sm" onClick={loadClients}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (clients === null) {
    return <ClientsManagerSkeleton />;
  }

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda y CTA */}
      <section
        aria-label="Herramientas de clientes y equipos"
        className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="relative flex-1 sm:max-w-md">
          <MagnifyingGlassIcon
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar por nombre, teléfono, correo o equipo..."
            aria-label="Buscar clientes por nombre, teléfono o equipo"
            className="h-11 border-border-strong bg-background pl-9 md:h-9 md:text-xs"
          />
        </div>

        <Button
          type="button"
          variant="default"
          className="min-h-11 shrink-0 font-semibold sm:min-h-9"
          onClick={() => setCreateOpen(true)}
        >
          <PlusIcon size={15} weight="bold" aria-hidden="true" />
          Nuevo Cliente
        </Button>
      </section>

      {clients.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={<UsersIcon size={22} aria-hidden="true" />}
            title={
              searchQuery
                ? "Sin clientes que coincidan con tu búsqueda"
                : "Aún no hay clientes registrados"
            }
            description={
              searchQuery
                ? "Prueba buscando por otro nombre, número de teléfono o modelo de equipo."
                : "Crea el primer cliente para gestionar sus equipos e historial de órdenes."
            }
            action={
              searchQuery ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                >
                  Limpiar búsqueda
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                >
                  + Nuevo Cliente
                </Button>
              )
            }
          />
        </div>
      ) : (
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]">
          {/* DESKTOP (>= 768px): Tabla */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-4 py-2.5">
                    Cliente
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Contacto
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Equipos registrados
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Órdenes
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginateItems(clients, page, 20).items.map((client) => {
                  const whatsappHref = buildWhatsappUrl(
                    client.phone,
                    `Hola ${client.fullName}, te escribimos desde SupportTechnical.`
                  );

                  return (
                    <tr
                      key={client.id}
                      className="h-12 transition-colors hover:bg-muted/35"
                    >
                      <td className="max-w-[240px] px-4 py-2.5 align-middle">
                        <Link
                          href={`/admin/clientes/${client.id}`}
                          className="font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline break-anywhere"
                        >
                          {client.fullName}
                        </Link>
                        {client.notes ? (
                          <p
                            title={client.notes}
                            className="max-w-[220px] truncate text-xs text-muted-foreground"
                          >
                            {client.notes}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-3 py-2.5 align-middle">
                        <p className="font-mono text-xs text-foreground tabular-clp">
                          {client.phone}
                        </p>
                        <p
                          title={client.email ?? undefined}
                          className="max-w-[220px] truncate text-xs text-muted-foreground"
                        >
                          {client.email ?? "Sin correo"}
                        </p>
                      </td>

                      <td className="max-w-[280px] px-3 py-2.5 align-middle">
                        {client.equipments.length === 0 ? (
                          <span className="text-xs text-muted-foreground">
                            Sin equipos registrados
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {client.equipments.slice(0, 2).map((eq) => (
                              <span
                                key={eq.id}
                                className="inline-flex max-w-[200px] items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs text-foreground"
                              >
                                <EquipmentCategoryIcon
                                  category={eq.category}
                                  className="size-3.5 shrink-0 text-primary"
                                />
                                <span className="truncate">
                                  {eq.brand} {eq.model}
                                </span>
                              </span>
                            ))}
                            {client.equipments.length > 2 ? (
                              <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-clp">
                                +{client.equipments.length - 2} más
                              </span>
                            ) : null}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded bg-muted px-2 font-mono text-xs font-semibold text-foreground tabular-clp">
                          {client.orders.length}
                        </span>
                      </td>

                      <td className="px-4 py-2.5 text-right align-middle whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="whatsapp-outline"
                            size="xs"
                            className="min-h-8 px-2.5"
                            nativeButton={false}
                            render={
                              <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                              />
                            }
                          >
                            <WhatsappBrandIcon className="size-3.5" />
                            WhatsApp
                          </Button>

                          <Button
                            variant="outline"
                            size="xs"
                            className="min-h-8 px-2.5 font-semibold"
                            nativeButton={false}
                            render={<Link href={`/admin/clientes/${client.id}`} />}
                          >
                            Ver ficha
                            <ArrowRightIcon size={13} aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MÓVIL (< 768px): Tarjetas operativas */}
          <ul className="divide-y divide-border md:hidden">
            {paginateItems(clients, page, 20).items.map((client) => (
              <li key={client.id}>
                <Link
                  href={`/admin/clientes/${client.id}`}
                  className="flex flex-col gap-2 px-4 py-3.5 transition-colors active:bg-muted/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {client.fullName}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground tabular-clp">
                        {client.phone}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-clp">
                        {client.orders.length}{" "}
                        {client.orders.length === 1 ? "orden" : "órdenes"}
                      </span>
                      <CaretRightIcon
                        size={14}
                        className="text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {client.equipments.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {client.equipments.map((eq) => (
                        <span
                          key={eq.id}
                          className="inline-flex max-w-full items-center gap-1 rounded border border-border bg-muted/50 px-2 py-0.5 text-xs text-foreground"
                        >
                          <EquipmentCategoryIcon
                            category={eq.category}
                            className="size-3.5 shrink-0 text-primary"
                          />
                          <span className="truncate">
                            {eq.brand} {eq.model}
                          </span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Sin equipos registrados aún
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          {(() => {
            const paged = paginateItems(clients, page, 20);
            return (
              <ListPagination
                currentPage={paged.currentPage}
                totalPages={paged.totalPages}
                startIndex={paged.startIndex}
                endIndex={paged.endIndex}
                total={paged.total}
                singularLabel="cliente"
                pluralLabel="clientes"
                onPageChange={setPage}
              />
            );
          })()}
        </section>
      )}

      <ClientFormDialog
        client={null}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={(created) => {
          router.push(`/admin/clientes/${created.id}`);
        }}
      />
    </div>
  );
}
