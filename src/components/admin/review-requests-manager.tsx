"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowBendUpRightIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  CheckIcon,
  EnvelopeSimpleIcon,
  LockIcon,
  MagnifyingGlassIcon,
  NotePencilIcon,
  PhoneIcon,
  ProhibitIcon,
  TrayIcon,
  UserCheckIcon,
  UserPlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { WhatsappBrandIcon } from "@/components/shared/brand-icons";
import { EquipmentCategoryIcon } from "@/components/shared/domain-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { ListPagination } from "@/components/shared/list-pagination";
import {
  DeliveryModeBadge,
  ReviewRequestStatusBadge,
} from "@/components/shared/status-badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  filterClientsForConversion,
  findMatchingClientForRequest,
  formatDateTimeCl,
  validateConvertRequestInput,
  type ConvertRequestFormErrors,
} from "@/lib/admin/hito4a-helpers";
import { paginateItems } from "@/lib/admin/hito5-cms-helpers";
import { getFirstInvalidFieldId } from "@/lib/auth/admin-session-core";
import { notifyAdminCountsChanged } from "@/lib/admin/admin-sync";
import { apiClient } from "@/lib/api/client";
import { subscribeMockStore } from "@/lib/api/mock-store";
import {
  ApiError,
  type ClientDetailDto,
  type Equipment,
  type OrderType,
  type ReviewRequest,
  type ReviewRequestStatus,
} from "@/lib/api/types";
import {
  DELIVERY_MODE_LABELS,
  EQUIPMENT_CATEGORY_LABELS,
  ORDER_TYPE_LABELS,
  REVIEW_REQUEST_STATUS_LABELS,
} from "@/lib/domain/labels";
import { formatDateCl } from "@/lib/formatters/clp";
import { buildWhatsappUrl } from "@/lib/formatters/whatsapp";
import { cn } from "@/lib/utils";

type StatusFilter = ReviewRequestStatus | "ALL";

const STATUS_FILTER_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Todas" },
  { value: "NEW", label: "Nuevas" },
  { value: "CONTACTED", label: "Contactadas" },
  { value: "CONVERTED", label: "Convertidas" },
  { value: "DISCARDED", label: "Descartadas" },
];

const ORDER_TYPES = Object.keys(ORDER_TYPE_LABELS) as OrderType[];

function isReviewRequestStatus(value: string | null): value is ReviewRequestStatus {
  return (
    value === "NEW" ||
    value === "CONTACTED" ||
    value === "CONVERTED" ||
    value === "DISCARDED"
  );
}

function isInteractiveDescendant(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest("button, a, input, textarea, select, [role='button']")
  );
}

export function ReviewRequestsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-9 w-full sm:w-72" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-20 rounded-full" />
          ))}
        </div>
      </div>
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

function RequestDetailDialog({
  request,
  open,
  onOpenChange,
  updatingStatus,
  onUpdateStatus,
  onNotesSaved,
  onRequestConvert,
}: {
  request: ReviewRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  updatingStatus: boolean;
  onUpdateStatus: (req: ReviewRequest, nextStatus: ReviewRequestStatus) => Promise<void>;
  onNotesSaved: () => void;
  onRequestConvert: (req: ReviewRequest) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && request ? (
        <RequestDetailDialogInner
          key={request.id}
          request={request}
          onOpenChange={onOpenChange}
          updatingStatus={updatingStatus}
          onUpdateStatus={onUpdateStatus}
          onNotesSaved={onNotesSaved}
          onRequestConvert={onRequestConvert}
        />
      ) : null}
    </Dialog>
  );
}

function RequestDetailDialogInner({
  request,
  onOpenChange,
  updatingStatus,
  onUpdateStatus,
  onNotesSaved,
  onRequestConvert,
}: {
  request: ReviewRequest;
  onOpenChange: (open: boolean) => void;
  updatingStatus: boolean;
  onUpdateStatus: (req: ReviewRequest, nextStatus: ReviewRequestStatus) => Promise<void>;
  onNotesSaved: () => void;
  onRequestConvert: (req: ReviewRequest) => void;
}) {
  const [notes, setNotes] = React.useState(request.internalNotes ?? "");
  const [syncedNotes, setSyncedNotes] = React.useState(request.internalNotes ?? "");
  const [savingNotes, setSavingNotes] = React.useState(false);

  const serverNotes = request.internalNotes ?? "";
  if (serverNotes !== syncedNotes) {
    setSyncedNotes(serverNotes);
    setNotes(serverNotes);
  }

  const isConverted =
    request.status === "CONVERTED" || Boolean(request.convertedOrderId);
  const notesDirty = notes.trim() !== serverNotes.trim();

  const whatsappHref = buildWhatsappUrl(
    request.clientPhone,
    `Hola ${request.clientName}, te escribimos desde SupportTechnical respecto a tu solicitud de revisión (${EQUIPMENT_CATEGORY_LABELS[request.equipmentCategory]}).`
  );

  const handleSaveNotes = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingNotes(true);
    try {
      await apiClient.admin.reviewRequests.update(request.id, {
        internalNotes: notes.trim() || null,
      });
      toast.success("Notas internas guardadas.");
      onNotesSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No se pudieron guardar las notas internas."
      );
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-xl">
      <DialogHeader className="space-y-2 text-left">
        <div className="flex flex-wrap items-center gap-2 pr-8">
          <DialogTitle className="font-heading text-lg font-bold text-brand-slate">
            {request.clientName}
          </DialogTitle>
          <ReviewRequestStatusBadge status={request.status} />
        </div>
        <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1 font-mono tabular-clp">
            <CalendarBlankIcon size={13} aria-hidden="true" />
            Recibida el {formatDateTimeCl(request.createdAt)}
          </span>
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {/* Datos de contacto del cliente */}
        <section
          aria-label="Datos del cliente"
          className="rounded-lg border border-border bg-muted/35 p-3.5 text-xs"
        >
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Datos del cliente
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2 text-foreground">
              <PhoneIcon
                size={14}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="font-mono font-medium tabular-clp break-anywhere">
                {request.clientPhone}
              </span>
            </div>
            <div className="flex items-center gap-2 text-foreground">
              <EnvelopeSimpleIcon
                size={14}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="break-anywhere">
                {request.clientEmail || "Sin correo registrado"}
              </span>
            </div>
          </div>
        </section>

        {/* Equipo, servicio consultado y descripción completa */}
        <section
          aria-label="Equipo y problema reportado"
          className="space-y-2 rounded-lg border border-border bg-card p-3.5 text-xs"
        >
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Equipo y descripción del problema
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2 py-1 font-medium text-foreground whitespace-nowrap">
              <EquipmentCategoryIcon
                category={request.equipmentCategory}
                className="size-3.5 shrink-0 text-primary"
              />
              {EQUIPMENT_CATEGORY_LABELS[request.equipmentCategory]}
            </span>
            {request.serviceName ? (
              <span className="text-muted-foreground">
                Servicio consultado:{" "}
                <strong className="font-medium text-foreground">
                  {request.serviceName}
                </strong>
              </span>
            ) : null}
          </div>
          <p className="pt-1 text-sm leading-relaxed whitespace-pre-wrap text-foreground break-anywhere">
            {request.problemDescription}
          </p>
        </section>

        {/* Modalidad de entrega y dirección */}
        <section
          aria-label="Modalidad de entrega"
          className="space-y-2 rounded-lg border border-border bg-card p-3.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              Modalidad de entrega
            </p>
            <DeliveryModeBadge mode={request.deliveryMode} />
          </div>
          <p className="font-medium text-foreground">
            {DELIVERY_MODE_LABELS[request.deliveryMode]}
          </p>
          {request.serviceAddress ? (
            <div className="rounded-md bg-muted/45 px-3 py-2 text-xs text-foreground">
              <p className="mb-0.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <LockIcon size={12} aria-hidden="true" />
                Dirección de retiro/entrega (solo visible en Panel Admin)
              </p>
              <p className="break-anywhere">{request.serviceAddress}</p>
            </div>
          ) : null}
        </section>

        {/* Notas internas editables */}
        <form
          noValidate
          onSubmit={handleSaveNotes}
          className="space-y-2 rounded-lg border border-border bg-card p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="detail-internal-notes"
              className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
            >
              Notas internas
            </Label>
            {request.updatedAt !== request.createdAt ? (
              <span className="font-mono text-[11px] text-muted-foreground tabular-clp">
                Actualizada: {formatDateTimeCl(request.updatedAt)}
              </span>
            ) : null}
          </div>
          <Textarea
            id="detail-internal-notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Sin notas aún. Registra aquí coordinación de horario, presupuesto preliminar o comentarios..."
            className="border-border-strong bg-background md:text-sm"
            disabled={savingNotes}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={savingNotes || !notesDirty}
              className="min-h-11 sm:min-h-8"
            >
              <NotePencilIcon size={14} aria-hidden="true" />
              {savingNotes ? "Guardando..." : "Guardar nota"}
            </Button>
          </div>
        </form>
      </div>

      {/* Acciones directas en el pie del modal */}
      <DialogFooter className="flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="whatsapp-outline"
            size="sm"
            className="min-h-11 flex-1 sm:min-h-9 sm:flex-none"
            nativeButton={false}
            render={
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <WhatsappBrandIcon className="size-4" />
            WhatsApp
          </Button>

          {!isConverted && request.status !== "CONTACTED" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 flex-1 sm:min-h-9 sm:flex-none"
              disabled={updatingStatus}
              onClick={() => void onUpdateStatus(request, "CONTACTED")}
            >
              <CheckIcon size={14} aria-hidden="true" />
              Contactada
            </Button>
          ) : null}

          {!isConverted && request.status !== "DISCARDED" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 text-muted-foreground hover:text-destructive sm:min-h-9"
              disabled={updatingStatus}
              onClick={() => void onUpdateStatus(request, "DISCARDED")}
            >
              <ProhibitIcon size={14} aria-hidden="true" />
              Descartar
            </Button>
          ) : null}

          {!isConverted && request.status === "DISCARDED" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 sm:min-h-9"
              disabled={updatingStatus}
              onClick={() => void onUpdateStatus(request, "NEW")}
            >
              Reabrir
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {!isConverted ? (
            <Button
              type="button"
              variant="default"
              size="sm"
              className="min-h-11 w-full font-semibold sm:min-h-9 sm:w-auto"
              onClick={() => {
                onOpenChange(false);
                onRequestConvert(request);
              }}
            >
              <ArrowBendUpRightIcon size={15} weight="bold" aria-hidden="true" />
              Convertir a Orden
            </Button>
          ) : request.convertedOrderId ? (
            <Button
              variant="default"
              size="sm"
              className="min-h-11 w-full font-semibold sm:min-h-9 sm:w-auto"
              nativeButton={false}
              render={<Link href={`/admin/ordenes/${request.convertedOrderId}`} />}
            >
              Ver Orden
              <ArrowRightIcon size={15} aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </DialogFooter>
    </DialogContent>
  );
}

function NotesDialog({
  request,
  open,
  onOpenChange,
  onSaved,
}: {
  request: ReviewRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && request ? (
        <NotesDialogInner
          key={request.id}
          request={request}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function NotesDialogInner({
  request,
  onOpenChange,
  onSaved,
}: {
  request: ReviewRequest;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [notes, setNotes] = React.useState(request.internalNotes ?? "");
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiClient.admin.reviewRequests.update(request.id, {
        internalNotes: notes.trim() || null,
      });
      toast.success("Notas internas guardadas.");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No se pudieron guardar las notas internas."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Notas internas — {request.clientName}</DialogTitle>
        <DialogDescription>
          Visibles únicamente en el Panel Administrador para coordinar la revisión.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-1 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">Problema reportado:</p>
          <p className="break-anywhere">{request.problemDescription}</p>
          {request.serviceAddress ? (
            <p className="pt-1 text-foreground">
              <span className="font-medium">Dirección traslado:</span>{" "}
              <span className="break-anywhere">{request.serviceAddress}</span>
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="req-internal-notes" className="text-xs font-medium">
            Notas de seguimiento
          </Label>
          <Textarea
            id="req-internal-notes"
            rows={4}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ej. Coordinado retiro para mañana 18:00 hrs por WhatsApp..."
            className="border-border-strong bg-card md:text-sm"
            disabled={saving}
          />
        </div>

        <DialogFooter>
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
            {saving ? "Guardando..." : "Guardar notas"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function ConvertRequestDialog({
  request,
  open,
  onOpenChange,
  onConverted,
}: {
  request: ReviewRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConverted: (orderId: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && request ? (
        <ConvertRequestDialogInner
          key={request.id}
          request={request}
          onOpenChange={onOpenChange}
          onConverted={onConverted}
        />
      ) : null}
    </Dialog>
  );
}

function ConvertRequestDialogInner({
  request,
  onOpenChange,
  onConverted,
}: {
  request: ReviewRequest;
  onOpenChange: (open: boolean) => void;
  onConverted: (orderId: string) => void;
}) {
  const [clients, setClients] = React.useState<ClientDetailDto[]>([]);
  const [loadingClients, setLoadingClients] = React.useState(true);
  const [matchedClient, setMatchedClient] =
    React.useState<ClientDetailDto | null>(null);
  const [clientMode, setClientMode] = React.useState<"reuse" | "create">("create");
  const [clientSearch, setClientSearch] = React.useState("");
  const [selectedClientId, setSelectedClientId] = React.useState<string>("");
  const [clientEquipments, setClientEquipments] = React.useState<Equipment[]>([]);
  const [equipmentMode, setEquipmentMode] = React.useState<"reuse" | "create">("create");
  const [selectedEquipmentId, setSelectedEquipmentId] = React.useState<string>("");

  const [equipmentBrand, setEquipmentBrand] = React.useState("");
  const [equipmentModel, setEquipmentModel] = React.useState("");
  const [equipmentSerialNumber, setEquipmentSerialNumber] = React.useState("");
  const [orderType, setOrderType] = React.useState<OrderType>("MAINTENANCE");
  const [errors, setErrors] = React.useState<ConvertRequestFormErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const selectClientDetail = React.useCallback((client: ClientDetailDto) => {
    setSelectedClientId(client.id);
    setClientEquipments(client.equipments);
    if (client.equipments.length > 0) {
      setEquipmentMode("reuse");
      setSelectedEquipmentId(client.equipments[0].id);
    } else {
      setEquipmentMode("create");
      setSelectedEquipmentId("");
    }
    setErrors((prev) => ({
      ...prev,
      existingClientId: undefined,
      equipmentBrand: undefined,
      equipmentModel: undefined,
    }));
  }, []);

  React.useEffect(() => {
    let active = true;
    void apiClient.admin.clients
      .list()
      .then((list) =>
        Promise.all(
          list.map((client) => apiClient.admin.clients.getById(client.id))
        )
      )
      .then((details) => {
        if (!active) return;
        setClients(details);
        setLoadingClients(false);
        const found = findMatchingClientForRequest(details, request);
        setMatchedClient(found);
        if (found) {
          setClientMode("reuse");
          selectClientDetail(found);
        } else {
          setClientMode("create");
          setSelectedClientId("");
          setClientEquipments([]);
          setEquipmentMode("create");
          setSelectedEquipmentId("");
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadingClients(false);
        setServerError("No se pudo cargar el listado de clientes.");
      });

    return () => {
      active = false;
    };
  }, [request, selectClientDetail]);

  const filteredClients = React.useMemo(
    () => filterClientsForConversion(clients, clientSearch),
    [clients, clientSearch]
  );

  const selectedClient = React.useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  );

  const effectiveExistingEqId =
    clientMode === "reuse" && equipmentMode === "reuse"
      ? selectedEquipmentId
      : "";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validateConvertRequestInput({
      clientMode,
      existingClientId: selectedClientId,
      existingEquipmentId: effectiveExistingEqId,
      equipmentBrand,
      equipmentModel,
      orderType,
    });
    setErrors(validationErrors);
    const firstInvalidId = getFirstInvalidFieldId(validationErrors, [
      ["existingClientId", "conv-client-search"],
      ["equipmentBrand", "conv-brand"],
      ["equipmentModel", "conv-model"],
      ["orderType", "conv-order-type"],
    ]);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    const chosenEquipment = clientEquipments.find(
      (eq) => eq.id === effectiveExistingEqId
    );

    setSubmitting(true);
    try {
      const order = await apiClient.admin.reviewRequests.convert(request.id, {
        existingClientId:
          clientMode === "reuse" && selectedClientId
            ? selectedClientId
            : undefined,
        existingEquipmentId: effectiveExistingEqId || undefined,
        equipmentBrand: chosenEquipment
          ? chosenEquipment.brand
          : equipmentBrand.trim(),
        equipmentModel: chosenEquipment
          ? chosenEquipment.model
          : equipmentModel.trim(),
        equipmentSerialNumber: chosenEquipment
          ? chosenEquipment.serialNumber
          : equipmentSerialNumber.trim() || null,
        orderType,
      });

      toast.success(`Solicitud convertida en Orden ${order.code}.`);
      onOpenChange(false);
      onConverted(order.id);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "No fue posible convertir la solicitud en Orden de Servicio.";
      setServerError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Convertir en Orden de Servicio</DialogTitle>
        <DialogDescription>
          Precarga automáticamente cliente, equipo, modalidad y descripción del
          problema desde la solicitud.
        </DialogDescription>
      </DialogHeader>

      {serverError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {serverError}
        </p>
      ) : null}

      <div className="space-y-1 rounded-md border border-border bg-muted/40 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-foreground">
            {request.clientName} · {request.clientPhone}
          </span>
          <DeliveryModeBadge mode={request.deliveryMode} />
        </div>
        <p className="text-muted-foreground">
          Categoría:{" "}
          <strong className="font-medium text-foreground">
            {EQUIPMENT_CATEGORY_LABELS[request.equipmentCategory]}
          </strong>
          {request.serviceName ? ` · Servicio: ${request.serviceName}` : ""}
        </p>
        <p className="text-muted-foreground break-anywhere">
          {request.problemDescription}
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {/* 1. Cliente */}
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            1. Cliente asociado
          </legend>

          {matchedClient ? (
            <div className="flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-foreground">
              <UserCheckIcon
                size={16}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                Cliente recurrente detectado:{" "}
                <strong>{matchedClient.fullName}</strong> ({matchedClient.phone})
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setClientMode("reuse")}
              disabled={clients.length === 0 || submitting}
              aria-pressed={clientMode === "reuse"}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors active:scale-[0.97] sm:min-h-9",
                clientMode === "reuse"
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              <UserCheckIcon size={15} aria-hidden="true" />
              Reutilizar cliente
            </button>
            <button
              type="button"
              onClick={() => {
                setClientMode("create");
                setSelectedClientId("");
                setClientEquipments([]);
                setEquipmentMode("create");
                setSelectedEquipmentId("");
                setErrors((prev) => ({ ...prev, existingClientId: undefined }));
              }}
              disabled={submitting}
              aria-pressed={clientMode === "create"}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors active:scale-[0.97] sm:min-h-9",
                clientMode === "create"
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              <UserPlusIcon size={15} aria-hidden="true" />
              Crear cliente nuevo
            </button>
          </div>

          {clientMode === "reuse" ? (
            <div className="space-y-2">
              <Label
                htmlFor="conv-client-search"
                className="text-xs font-medium"
              >
                Buscar cliente existente *
              </Label>

              <div className="relative">
                <MagnifyingGlassIcon
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="conv-client-search"
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  value={clientSearch}
                  onChange={(event) => setClientSearch(event.target.value)}
                  placeholder="Buscar cliente por nombre, teléfono o correo..."
                  aria-invalid={Boolean(errors.existingClientId)}
                  aria-describedby={
                    errors.existingClientId ? "conv-client-error" : undefined
                  }
                  disabled={submitting || loadingClients}
                  className="h-11 border-border-strong bg-card pr-9 pl-9 sm:h-9 md:text-xs"
                />
                {clientSearch ? (
                  <button
                    type="button"
                    onClick={() => setClientSearch("")}
                    aria-label="Limpiar búsqueda de cliente"
                    className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <XIcon size={14} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {selectedClient ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-primary/35 bg-primary/8 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      Seleccionado: {selectedClient.fullName}
                    </p>
                    <p className="truncate font-mono text-[11px] text-muted-foreground tabular-clp">
                      {selectedClient.phone} ·{" "}
                      {selectedClient.equipments.length}{" "}
                      {selectedClient.equipments.length === 1
                        ? "equipo"
                        : "equipos"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClientId("");
                      setClientEquipments([]);
                      setEquipmentMode("create");
                      setSelectedEquipmentId("");
                    }}
                    className="min-h-8 shrink-0 rounded-md px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                  >
                    Cambiar
                  </button>
                </div>
              ) : null}

              {loadingClients ? (
                <div className="space-y-2 rounded-lg border border-border p-2.5">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : filteredClients.length === 0 ? (
                <div className="space-y-2 rounded-lg border border-dashed border-border bg-muted/30 p-3.5 text-center text-xs">
                  <p className="text-muted-foreground">
                    No se encontraron clientes para{" "}
                    <strong className="text-foreground">
                      &ldquo;{clientSearch}&rdquo;
                    </strong>
                    .
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="min-h-9 px-3 sm:min-h-8"
                      onClick={() => setClientSearch("")}
                    >
                      Limpiar búsqueda
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      size="xs"
                      className="min-h-9 px-3 sm:min-h-8"
                      onClick={() => {
                        setClientMode("create");
                        setSelectedClientId("");
                        setClientEquipments([]);
                        setEquipmentMode("create");
                        setSelectedEquipmentId("");
                        setErrors((prev) => ({
                          ...prev,
                          existingClientId: undefined,
                        }));
                      }}
                    >
                      Crear cliente nuevo
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  role="listbox"
                  aria-label="Clientes disponibles"
                  className="max-h-52 divide-y divide-border overflow-y-auto overscroll-contain rounded-lg border border-border bg-background"
                >
                  {filteredClients.map((client) => {
                    const isSelected = client.id === selectedClientId;
                    const eqCount = client.equipments.length;
                    return (
                      <button
                        key={client.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={submitting}
                        onClick={() => selectClientDetail(client)}
                        className={cn(
                          "flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors active:scale-[0.99]",
                          isSelected
                            ? "bg-primary/10 ring-1 ring-inset ring-primary/35"
                            : "hover:bg-muted/50"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "truncate text-xs font-semibold",
                                isSelected ? "text-primary" : "text-foreground"
                              )}
                            >
                              {client.fullName}
                            </span>
                            {isSelected ? (
                              <CheckIcon
                                size={13}
                                weight="bold"
                                className="shrink-0 text-primary"
                                aria-hidden="true"
                              />
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            <span className="font-mono tabular-clp">
                              {client.phone}
                            </span>
                            {client.email ? ` · ${client.email}` : ""}
                          </p>
                        </div>

                        <span
                          className={cn(
                            "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap tabular-clp",
                            isSelected
                              ? "border-primary/30 bg-primary/15 text-primary"
                              : "border-border bg-muted text-muted-foreground"
                          )}
                        >
                          {eqCount === 0
                            ? "Sin equipos"
                            : `${eqCount} ${eqCount === 1 ? "equipo" : "equipos"}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {errors.existingClientId ? (
                <p id="conv-client-error" className="text-xs text-destructive">
                  {errors.existingClientId}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Se creará un nuevo cliente con <strong>{request.clientName}</strong>{" "}
              ({request.clientPhone}).
            </p>
          )}
        </fieldset>

        {/* 2. Equipo */}
        <fieldset className="space-y-2 border-t border-border pt-3">
          <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            2. Equipo a ingresar (
            {EQUIPMENT_CATEGORY_LABELS[request.equipmentCategory]})
          </legend>

          {clientMode === "reuse" && clientEquipments.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEquipmentMode("reuse")}
                aria-pressed={equipmentMode === "reuse"}
                disabled={submitting}
                className={cn(
                  "flex min-h-11 items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors active:scale-[0.97] sm:min-h-9",
                  equipmentMode === "reuse"
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted"
                )}
              >
                Equipo registrado ({clientEquipments.length})
              </button>
              <button
                type="button"
                onClick={() => setEquipmentMode("create")}
                aria-pressed={equipmentMode === "create"}
                disabled={submitting}
                className={cn(
                  "flex min-h-11 items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors active:scale-[0.97] sm:min-h-9",
                  equipmentMode === "create"
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted"
                )}
              >
                + Equipo nuevo
              </button>
            </div>
          ) : null}

          {clientMode === "reuse" &&
          equipmentMode === "reuse" &&
          clientEquipments.length > 0 ? (
            <div className="space-y-1">
              <Label htmlFor="conv-equipment" className="text-xs font-medium">
                Seleccionar equipo
              </Label>
              <Select
                value={selectedEquipmentId}
                onValueChange={(val) => setSelectedEquipmentId(val ?? "")}
                disabled={submitting}
              >
                <SelectTrigger
                  id="conv-equipment"
                  className="h-11 w-full border-border-strong bg-card sm:h-9"
                >
                  <SelectValue placeholder="Elegir equipo...">
                    {(() => {
                      const eq = clientEquipments.find(
                        (item) => item.id === selectedEquipmentId
                      );
                      return eq
                        ? `${eq.brand} ${eq.model} (${EQUIPMENT_CATEGORY_LABELS[eq.category]})`
                        : undefined;
                    })()}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {clientEquipments.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.brand} {eq.model} (
                      {EQUIPMENT_CATEGORY_LABELS[eq.category]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="conv-brand" className="text-xs font-medium">
                  Marca *
                </Label>
                <Input
                  id="conv-brand"
                  value={equipmentBrand}
                  onChange={(event) => {
                    setEquipmentBrand(event.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      equipmentBrand: undefined,
                    }));
                  }}
                  placeholder="Ej. Lenovo, ASUS, Sony"
                  aria-invalid={Boolean(errors.equipmentBrand)}
                  aria-describedby={
                    errors.equipmentBrand ? "conv-brand-error" : undefined
                  }
                  className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
                  disabled={submitting}
                />
                {errors.equipmentBrand ? (
                  <p id="conv-brand-error" className="text-xs text-destructive">
                    {errors.equipmentBrand}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="conv-model" className="text-xs font-medium">
                  Modelo *
                </Label>
                <Input
                  id="conv-model"
                  value={equipmentModel}
                  onChange={(event) => {
                    setEquipmentModel(event.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      equipmentModel: undefined,
                    }));
                  }}
                  placeholder="Ej. Legion 5, PS5 Slim"
                  aria-invalid={Boolean(errors.equipmentModel)}
                  aria-describedby={
                    errors.equipmentModel ? "conv-model-error" : undefined
                  }
                  className="h-11 border-border-strong bg-card sm:h-9 md:text-sm"
                  disabled={submitting}
                />
                {errors.equipmentModel ? (
                  <p id="conv-model-error" className="text-xs text-destructive">
                    {errors.equipmentModel}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="conv-serial" className="text-xs font-medium">
                  Número de serie (opcional)
                </Label>
                <Input
                  id="conv-serial"
                  value={equipmentSerialNumber}
                  onChange={(event) =>
                    setEquipmentSerialNumber(event.target.value)
                  }
                  placeholder="Ej. PF3K892L"
                  className="h-11 border-border-strong bg-card font-mono sm:h-9 md:text-xs"
                  disabled={submitting}
                />
              </div>
            </div>
          )}
        </fieldset>

        {/* 3. Tipo de trabajo */}
        <div className="space-y-1 border-t border-border pt-3">
          <Label htmlFor="conv-order-type" className="text-xs font-medium">
            3. Tipo de trabajo
          </Label>
          <Select
            value={orderType}
            onValueChange={(val) => {
              if (val) setOrderType(val as OrderType);
            }}
            disabled={submitting}
          >
            <SelectTrigger
              id="conv-order-type"
              aria-invalid={Boolean(errors.orderType)}
              aria-describedby={
                errors.orderType ? "conv-order-type-error" : undefined
              }
              className="h-11 w-full border-border-strong bg-card sm:h-9"
            >
              <SelectValue>{ORDER_TYPE_LABELS[orderType]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {ORDER_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {ORDER_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.orderType ? (
            <p id="conv-order-type-error" className="text-xs text-destructive">
              {errors.orderType}
            </p>
          ) : null}
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-9"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 min-w-44 font-semibold sm:min-h-9"
            disabled={submitting}
          >
            {submitting ? "Convirtiendo..." : "Crear Orden de Servicio"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function ReviewRequestsManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatusParam = searchParams.get("status");
  const focusId = searchParams.get("focus");
  const statusFilter: StatusFilter = isReviewRequestStatus(initialStatusParam)
    ? initialStatusParam
    : "ALL";

  const [searchQuery, setSearchQuery] = React.useState("");
  const [requests, setRequests] = React.useState<ReviewRequest[] | null>(null);
  const [allRequests, setAllRequests] = React.useState<ReviewRequest[]>([]);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [allCounts, setAllCounts] = React.useState<Record<StatusFilter, number>>({
    ALL: 0,
    NEW: 0,
    CONTACTED: 0,
    CONVERTED: 0,
    DISCARDED: 0,
  });
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const [detailTargetId, setDetailTargetId] = React.useState<string | null>(null);
  const [notesTarget, setNotesTarget] = React.useState<ReviewRequest | null>(null);
  const [convertTarget, setConvertTarget] = React.useState<ReviewRequest | null>(null);
  const reqIdRef = React.useRef(0);

  const loadData = React.useCallback(() => {
    const reqId = ++reqIdRef.current;
    void Promise.all([
      apiClient.admin.reviewRequests.list({
        status: statusFilter,
        query: searchQuery,
      }),
      apiClient.admin.reviewRequests.list(),
    ])
      .then(([filtered, fullList]) => {
        if (reqId !== reqIdRef.current) return;
        setRequests(filtered);
        setAllRequests(fullList);
        setLoadError(null);
        const nextCounts: Record<StatusFilter, number> = {
          ALL: fullList.length,
          NEW: 0,
          CONTACTED: 0,
          CONVERTED: 0,
          DISCARDED: 0,
        };
        for (const item of fullList) {
          nextCounts[item.status] += 1;
        }
        setAllCounts(nextCounts);
      })
      .catch(() => {
        if (reqId !== reqIdRef.current) return;
        setLoadError("No se pudo cargar la bandeja de solicitudes.");
        setRequests([]);
      });
  }, [statusFilter, searchQuery]);

  React.useEffect(() => {
    loadData();
    const unsubscribe = subscribeMockStore(() => {
      loadData();
      notifyAdminCountsChanged();
    });
    return () => {
      reqIdRef.current += 1;
      unsubscribe();
    };
  }, [loadData]);

  const handleStatusFilterChange = (nextStatus: StatusFilter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextStatus === "ALL") {
      params.delete("status");
    } else {
      params.set("status", nextStatus);
    }
    params.delete("focus");
    const qs = params.toString();
    router.replace(qs ? `/admin/solicitudes?${qs}` : "/admin/solicitudes", {
      scroll: false,
    });
  };

  const handleQuickStatusUpdate = async (
    req: ReviewRequest,
    nextStatus: ReviewRequestStatus
  ) => {
    setUpdatingId(req.id);
    try {
      await apiClient.admin.reviewRequests.update(req.id, { status: nextStatus });
      toast.success(
        `Solicitud de ${req.clientName} marcada como ${REVIEW_REQUEST_STATUS_LABELS[nextStatus]}.`
      );
      loadData();
      notifyAdminCountsChanged();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "No fue posible actualizar el estado."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const activeDetailRequest = React.useMemo(() => {
    if (!detailTargetId) return null;
    return allRequests.find((item) => item.id === detailTargetId) ?? null;
  }, [detailTargetId, allRequests]);

  if (loadError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
      >
        <span>{loadError}</span>
        <Button type="button" variant="outline" size="sm" onClick={loadData}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (requests === null) {
    return <ReviewRequestsSkeleton />;
  }

  return (
    <div className="space-y-4">
      {/* Barra de herramientas unificada */}
      <section
        aria-label="Filtros de solicitudes de revisión"
        className="space-y-3 rounded-lg border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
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
              placeholder="Buscar por nombre, teléfono, correo o problema..."
              aria-label="Buscar solicitudes de revisión"
              className="h-11 border-border-strong bg-background pl-9 md:h-9 md:text-xs"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar por estado de solicitud"
            className="flex flex-wrap items-center gap-2"
          >
            {STATUS_FILTER_OPTIONS.map((option) => {
              const active = statusFilter === option.value;
              const count = allCounts[option.value];
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleStatusFilterChange(option.value)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors active:scale-[0.97] md:min-h-8",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  <span>{option.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-clp",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-muted text-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Listado */}
      {(() => {
        const pagedRequests = paginateItems(requests, page, 20);
        if (requests.length === 0) {
          return (
            <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-xs)]">
              <EmptyState
                icon={<TrayIcon size={22} aria-hidden="true" />}
                title="No hay solicitudes que coincidan con tu filtro"
                description="Prueba cambiando el estado seleccionado o limpiando el término de búsqueda."
                action={
                  statusFilter !== "ALL" || searchQuery ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchQuery("");
                        setPage(1);
                        handleStatusFilterChange("ALL");
                      }}
                    >
                      Ver todas las solicitudes
                    </Button>
                  ) : undefined
                }
              />
            </div>
          );
        }
        return (
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-xs)]">
          {/* DESKTOP (>= 768px): Tabla operativa con filas clickeables */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-4 py-2.5">
                    Cliente y contacto
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Equipo y problema
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Modalidad
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Estado y fecha
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedRequests.items.map((req) => {
                  const isFocused = focusId === req.id;
                  const isConverted =
                    req.status === "CONVERTED" || Boolean(req.convertedOrderId);
                  const whatsappHref = buildWhatsappUrl(
                    req.clientPhone,
                    `Hola ${req.clientName}, te escribimos desde SupportTechnical respecto a tu solicitud de revisión (${EQUIPMENT_CATEGORY_LABELS[req.equipmentCategory]}).`
                  );

                  return (
                    <tr
                      key={req.id}
                      tabIndex={0}
                      onClick={() => setDetailTargetId(req.id)}
                      onKeyDown={(event) => {
                        if (isInteractiveDescendant(event.target)) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setDetailTargetId(req.id);
                        }
                      }}
                      aria-label={`Ver detalle completo de la solicitud de ${req.clientName}`}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-muted/45 focus-visible:bg-muted/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        isFocused && "bg-primary/5 ring-1 ring-inset ring-primary/30"
                      )}
                    >
                      <td className="max-w-[220px] px-4 py-3 align-top">
                        <p className="font-semibold text-foreground break-anywhere">
                          {req.clientName}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground tabular-clp">
                          {req.clientPhone}
                        </p>
                        <p
                          title={req.clientEmail}
                          className="max-w-[200px] truncate text-xs text-muted-foreground"
                        >
                          {req.clientEmail}
                        </p>
                      </td>

                      <td className="max-w-[320px] px-3 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-foreground">
                          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                            <EquipmentCategoryIcon
                              category={req.equipmentCategory}
                              className="size-3.5 shrink-0 text-primary"
                            />
                            <span>
                              {EQUIPMENT_CATEGORY_LABELS[req.equipmentCategory]}
                            </span>
                          </span>
                          {req.serviceName ? (
                            <span className="min-w-0 truncate text-muted-foreground">
                              · {req.serviceName}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground break-anywhere">
                          {req.problemDescription}
                        </p>
                        {req.internalNotes ? (
                          <p className="mt-1.5 rounded bg-muted/70 px-2 py-1 text-[11px] text-foreground break-anywhere">
                            <span className="font-semibold">Nota:</span>{" "}
                            {req.internalNotes}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-3 py-3 align-top">
                        <DeliveryModeBadge mode={req.deliveryMode} />
                        {req.serviceAddress ? (
                          <p className="mt-1 max-w-[180px] text-[11px] text-muted-foreground break-anywhere">
                            {req.serviceAddress}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <ReviewRequestStatusBadge status={req.status} />
                          <span className="font-mono text-[11px] text-muted-foreground tabular-clp">
                            {formatDateCl(req.createdAt)}
                          </span>
                        </div>
                      </td>

                      <td
                        className="px-4 py-3 text-right align-top"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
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
                                onClick={(event) => event.stopPropagation()}
                              />
                            }
                          >
                            <WhatsappBrandIcon className="size-3.5" />
                            WhatsApp
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            className="min-h-8 px-2"
                            onClick={(event) => {
                              event.stopPropagation();
                              setNotesTarget(req);
                            }}
                            title="Editar notas internas"
                          >
                            <NotePencilIcon size={14} aria-hidden="true" />
                            Notas
                          </Button>

                          {!isConverted ? (
                            <>
                              {req.status !== "CONTACTED" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  className="min-h-8 px-2"
                                  disabled={updatingId === req.id}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleQuickStatusUpdate(req, "CONTACTED");
                                  }}
                                >
                                  <CheckIcon size={13} aria-hidden="true" />
                                  Contactada
                                </Button>
                              ) : null}

                              {req.status !== "DISCARDED" ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  className="min-h-8 px-2 text-muted-foreground hover:text-destructive"
                                  disabled={updatingId === req.id}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleQuickStatusUpdate(req, "DISCARDED");
                                  }}
                                >
                                  <ProhibitIcon size={13} aria-hidden="true" />
                                  Descartar
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  className="min-h-8 px-2"
                                  disabled={updatingId === req.id}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleQuickStatusUpdate(req, "NEW");
                                  }}
                                >
                                  Reabrir
                                </Button>
                              )}

                              <Button
                                type="button"
                                variant="default"
                                size="xs"
                                className="min-h-8 px-2.5 font-semibold"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setConvertTarget(req);
                                }}
                              >
                                <ArrowBendUpRightIcon
                                  size={13}
                                  weight="bold"
                                  aria-hidden="true"
                                />
                                Convertir
                              </Button>
                            </>
                          ) : req.convertedOrderId ? (
                            <Button
                              variant="outline"
                              size="xs"
                              className="min-h-8 border-primary/30 px-2.5 font-semibold text-primary hover:bg-primary/10"
                              nativeButton={false}
                              render={
                                <Link
                                  href={`/admin/ordenes/${req.convertedOrderId}`}
                                  onClick={(event) => event.stopPropagation()}
                                />
                              }
                            >
                              Ver Orden
                              <ArrowRightIcon size={13} aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MÓVIL (< 768px): Tarjetas operativas clickeables sin scroll horizontal */}
          <ul className="divide-y divide-border md:hidden">
            {pagedRequests.items.map((req) => {
              const isFocused = focusId === req.id;
              const isConverted =
                req.status === "CONVERTED" || Boolean(req.convertedOrderId);
              const whatsappHref = buildWhatsappUrl(
                req.clientPhone,
                `Hola ${req.clientName}, te escribimos desde SupportTechnical respecto a tu solicitud de revisión (${EQUIPMENT_CATEGORY_LABELS[req.equipmentCategory]}).`
              );

              return (
                <li
                  key={req.id}
                  tabIndex={0}
                  onClick={() => setDetailTargetId(req.id)}
                  onKeyDown={(event) => {
                    if (isInteractiveDescendant(event.target)) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setDetailTargetId(req.id);
                    }
                  }}
                  aria-label={`Ver detalle completo de la solicitud de ${req.clientName}`}
                  className={cn(
                    "cursor-pointer space-y-2.5 p-4 transition-colors active:bg-muted/50",
                    isFocused && "bg-primary/5 ring-1 ring-inset ring-primary/30"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p
                        title={req.clientName}
                        className="truncate text-sm font-semibold text-foreground"
                      >
                        {req.clientName}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground tabular-clp">
                        {req.clientPhone} · {formatDateCl(req.createdAt)}
                      </p>
                    </div>
                    <ReviewRequestStatusBadge status={req.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-foreground whitespace-nowrap">
                      <EquipmentCategoryIcon
                        category={req.equipmentCategory}
                        className="size-3.5 text-primary"
                      />
                      {EQUIPMENT_CATEGORY_LABELS[req.equipmentCategory]}
                    </span>
                    <DeliveryModeBadge mode={req.deliveryMode} />
                  </div>

                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground break-anywhere">
                    {req.problemDescription}
                  </p>

                  {req.serviceAddress ? (
                    <p className="text-xs text-foreground break-anywhere">
                      <span className="font-medium text-muted-foreground">
                        Dirección:{" "}
                      </span>
                      {req.serviceAddress}
                    </p>
                  ) : null}

                  {req.internalNotes ? (
                    <p className="rounded bg-muted/70 px-2.5 py-1.5 text-xs text-foreground break-anywhere">
                      <span className="font-semibold">Nota:</span>{" "}
                      {req.internalNotes}
                    </p>
                  ) : null}

                  <div
                    className="flex flex-wrap items-center gap-2 pt-1"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button
                      variant="whatsapp-outline"
                      size="sm"
                      className="min-h-11 flex-1"
                      nativeButton={false}
                      render={
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(event) => event.stopPropagation()}
                        />
                      }
                    >
                      <WhatsappBrandIcon className="size-4" />
                      WhatsApp
                    </Button>

                    {!isConverted ? (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        className="min-h-11 flex-1 font-semibold"
                        onClick={(event) => {
                          event.stopPropagation();
                          setConvertTarget(req);
                        }}
                      >
                        <ArrowBendUpRightIcon
                          size={15}
                          weight="bold"
                          aria-hidden="true"
                        />
                        Convertir
                      </Button>
                    ) : req.convertedOrderId ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11 flex-1 border-primary/30 font-semibold text-primary"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/admin/ordenes/${req.convertedOrderId}`}
                            onClick={(event) => event.stopPropagation()}
                          />
                        }
                      >
                        Ver Orden
                        <ArrowRightIcon size={15} aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 flex-1 text-xs"
                      onClick={(event) => {
                        event.stopPropagation();
                        setNotesTarget(req);
                      }}
                    >
                      <NotePencilIcon size={15} aria-hidden="true" />
                      Notas
                    </Button>

                    {!isConverted && req.status !== "CONTACTED" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11 flex-1 text-xs"
                        disabled={updatingId === req.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleQuickStatusUpdate(req, "CONTACTED");
                        }}
                      >
                        <CheckIcon size={14} aria-hidden="true" />
                        Contactada
                      </Button>
                    ) : null}

                    {!isConverted && req.status !== "DISCARDED" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-11 text-xs text-muted-foreground hover:text-destructive"
                        disabled={updatingId === req.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleQuickStatusUpdate(req, "DISCARDED");
                        }}
                      >
                        <ProhibitIcon size={14} aria-hidden="true" />
                        Descartar
                      </Button>
                    ) : null}

                    {!isConverted && req.status === "DISCARDED" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-11 text-xs"
                        disabled={updatingId === req.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleQuickStatusUpdate(req, "NEW");
                        }}
                      >
                        Reabrir
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <ListPagination
            currentPage={pagedRequests.currentPage}
            totalPages={pagedRequests.totalPages}
            startIndex={pagedRequests.startIndex}
            endIndex={pagedRequests.endIndex}
            total={pagedRequests.total}
            singularLabel="solicitud"
            pluralLabel="solicitudes"
            onPageChange={setPage}
          />
        </section>
        );
      })()}

      <RequestDetailDialog
        request={activeDetailRequest}
        open={Boolean(activeDetailRequest)}
        onOpenChange={(open) => {
          if (!open) setDetailTargetId(null);
        }}
        updatingStatus={
          Boolean(activeDetailRequest) && updatingId === activeDetailRequest?.id
        }
        onUpdateStatus={handleQuickStatusUpdate}
        onNotesSaved={loadData}
        onRequestConvert={(req) => setConvertTarget(req)}
      />

      <NotesDialog
        request={notesTarget}
        open={Boolean(notesTarget)}
        onOpenChange={(open) => {
          if (!open) setNotesTarget(null);
        }}
        onSaved={loadData}
      />

      <ConvertRequestDialog
        request={convertTarget}
        open={Boolean(convertTarget)}
        onOpenChange={(open) => {
          if (!open) setConvertTarget(null);
        }}
        onConverted={(orderId) => {
          notifyAdminCountsChanged();
          router.push(`/admin/ordenes/${orderId}`);
        }}
      />
    </div>
  );
}
