"use client";

import * as React from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EyeIcon,
  EyeSlashIcon,
  PencilSimpleIcon,
  PlusIcon,
  QuestionIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { apiClient } from "@/lib/api/client";
import { ApiError, type FaqItem, type SiteSettings } from "@/lib/api/types";
import {
  formatCountEs,
  reorderListItem,
  validateFaqItem,
  type FaqItemFormErrors,
} from "@/lib/admin/hito5-cms-helpers";
import { cn } from "@/lib/utils";

interface CmsFaqTabProps {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

function FaqEditorDialog({
  open,
  initialItem,
  editIndex,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  initialItem: FaqItem | null;
  editIndex: number | null;
  onOpenChange: (open: boolean) => void;
  onSave: (item: FaqItem, editIndex: number | null) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <FaqEditorInner
          key={editIndex === null ? "new-faq" : `faq-${editIndex}`}
          initialItem={initialItem}
          editIndex={editIndex}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      ) : null}
    </Dialog>
  );
}

function FaqEditorInner({
  initialItem,
  editIndex,
  onClose,
  onSave,
}: {
  initialItem: FaqItem | null;
  editIndex: number | null;
  onClose: () => void;
  onSave: (item: FaqItem, editIndex: number | null) => Promise<void>;
}) {
  const [question, setQuestion] = React.useState(initialItem?.question ?? "");
  const [answer, setAnswer] = React.useState(initialItem?.answer ?? "");
  const [isActive, setIsActive] = React.useState(
    initialItem ? initialItem.isActive !== false : true
  );
  const [errors, setErrors] = React.useState<FaqItemFormErrors>({});
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateFaqItem({ question, answer });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          question: question.trim(),
          answer: answer.trim(),
          isActive,
        },
        editIndex
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          {editIndex === null
            ? "Nueva pregunta frecuente"
            : "Editar pregunta frecuente"}
        </DialogTitle>
        <DialogDescription>
          Las preguntas activas se muestran en el acordeón de la portada (/).
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="cms-faq-question" className="text-xs font-medium">
            Pregunta <span className="text-destructive">*</span>
          </Label>
          <Input
            id="cms-faq-question"
            value={question}
            maxLength={240}
            onChange={(event) => {
              setQuestion(event.target.value);
              setErrors((prev) => ({ ...prev, question: undefined }));
            }}
            placeholder="Ej. ¿Entregan garantía por las mantenciones?"
            aria-invalid={Boolean(errors.question)}
            disabled={saving}
            className="h-11 border-border-strong bg-card md:h-9 md:text-sm"
          />
          {errors.question ? (
            <p className="text-xs text-destructive">{errors.question}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cms-faq-answer" className="text-xs font-medium">
            Respuesta <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="cms-faq-answer"
            rows={4}
            maxLength={1500}
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
              setErrors((prev) => ({ ...prev, answer: undefined }));
            }}
            placeholder="Respuesta clara y directa para tus clientes."
            aria-invalid={Boolean(errors.answer)}
            disabled={saving}
            className="border-border-strong bg-card md:text-sm"
          />
          {errors.answer ? (
            <p className="text-xs text-destructive">{errors.answer}</p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Visible en el Sitio Público
            </p>
            <p className="text-[11px] text-muted-foreground">
              Puedes desactivarla temporalmente sin eliminarla.
            </p>
          </div>
          <Switch
            checked={isActive}
            onCheckedChange={setIsActive}
            aria-label="Activar pregunta frecuente"
            disabled={saving}
          />
        </div>

        <DialogFooter className="pt-1">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 md:min-h-9"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="default"
            className="min-h-11 min-w-[140px] md:min-h-9"
            disabled={saving}
          >
            {saving
              ? "Guardando..."
              : editIndex === null
                ? "Agregar FAQ"
                : "Guardar cambios"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function CmsFaqTab({ settings, onRefresh }: CmsFaqTabProps) {
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editIndex, setEditIndex] = React.useState<number | null>(null);
  const [deletingIndex, setDeletingIndex] = React.useState<number | null>(null);
  const [busy, setBusy] = React.useState(false);

  const faqItems = settings.faqItems;
  const activeCount = React.useMemo(
    () => faqItems.filter((item) => item.isActive !== false).length,
    [faqItems]
  );

  const persistFaqs = async (nextItems: FaqItem[], successMessage: string) => {
    setBusy(true);
    try {
      await apiClient.admin.siteSettings.update({ faqItems: nextItems });
      await onRefresh();
      toast.success(successMessage);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "No fue posible guardar las preguntas frecuentes."
      );
      throw error;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFaq = async (item: FaqItem, targetIndex: number | null) => {
    const next = [...faqItems];
    if (targetIndex === null) {
      next.push(item);
      await persistFaqs(next, "Pregunta frecuente agregada y sincronizada.");
    } else {
      next[targetIndex] = item;
      await persistFaqs(next, "Pregunta frecuente actualizada.");
    }
  };

  const handleToggleActive = async (index: number, nextActive: boolean) => {
    const next = faqItems.map((item, idx) =>
      idx === index ? { ...item, isActive: nextActive } : item
    );
    await persistFaqs(
      next,
      nextActive
        ? "Pregunta activada en la portada pública."
        : "Pregunta ocultada de la portada pública."
    );
  };

  const handleReorder = async (index: number, direction: "up" | "down") => {
    const next = reorderListItem(faqItems, index, direction);
    await persistFaqs(next, "Orden de Preguntas Frecuentes actualizado.");
  };

  const handleConfirmDelete = async () => {
    if (deletingIndex === null) return;
    const next = faqItems.filter((_, idx) => idx !== deletingIndex);
    setDeletingIndex(null);
    await persistFaqs(next, "Pregunta frecuente eliminada.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-semibold text-foreground">
            Acordeón de Preguntas Frecuentes en portada (/)
          </p>
          <p className="font-mono text-xs text-muted-foreground tabular-clp">
            {formatCountEs(activeCount, "visible", "visibles")} de{" "}
            {formatCountEs(faqItems.length, "pregunta", "preguntas")}
          </p>
        </div>

        <Button
          type="button"
          variant="default"
          className="min-h-11 shrink-0 md:min-h-9"
          disabled={busy}
          onClick={() => {
            setEditIndex(null);
            setEditorOpen(true);
          }}
        >
          <PlusIcon size={15} weight="bold" aria-hidden="true" />
          Nueva Pregunta
        </Button>
      </div>

      {faqItems.length === 0 ? (
        <EmptyState
          icon={<QuestionIcon size={22} aria-hidden="true" />}
          title="No hay preguntas frecuentes configuradas"
          description="Agrega respuestas sobre tiempos, retiro a domicilio, privacidad y garantía para reducir dudas repetitivas."
          action={
            <Button
              type="button"
              variant="default"
              className="min-h-11 md:min-h-9"
              onClick={() => {
                setEditIndex(null);
                setEditorOpen(true);
              }}
            >
              <PlusIcon size={15} weight="bold" aria-hidden="true" />
              Agregar primera pregunta
            </Button>
          }
        />
      ) : (
        <ol className="space-y-2.5">
          {faqItems.map((faq, index) => {
            const isActive = faq.isActive !== false;
            return (
              <li
                key={`${index}-${faq.question}`}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between",
                  !isActive && "bg-muted/30 opacity-80"
                )}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-primary tabular-clp">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground break-anywhere">
                        {faq.question}
                      </h3>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
                          isActive
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-border bg-muted text-muted-foreground"
                        )}
                      >
                        {isActive ? (
                          <>
                            <EyeIcon size={11} aria-hidden="true" />
                            Activa
                          </>
                        ) : (
                          <>
                            <EyeSlashIcon size={11} aria-hidden="true" />
                            Oculta
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground break-anywhere">
                      {faq.answer}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 sm:border-t-0 sm:pt-0">
                  <div className="inline-flex items-center gap-2">
                    <Switch
                      size="sm"
                      checked={isActive}
                      disabled={busy}
                      onCheckedChange={(checked) =>
                        void handleToggleActive(index, checked)
                      }
                      aria-label={`Activar o desactivar pregunta ${index + 1}`}
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 md:size-8"
                      disabled={index === 0 || busy}
                      aria-label={`Subir pregunta ${index + 1}`}
                      onClick={() => void handleReorder(index, "up")}
                    >
                      <ArrowUpIcon size={14} aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 md:size-8"
                      disabled={index === faqItems.length - 1 || busy}
                      aria-label={`Bajar pregunta ${index + 1}`}
                      onClick={() => void handleReorder(index, "down")}
                    >
                      <ArrowDownIcon size={14} aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 md:size-8"
                      disabled={busy}
                      aria-label={`Editar pregunta ${index + 1}`}
                      onClick={() => {
                        setEditIndex(index);
                        setEditorOpen(true);
                      }}
                    >
                      <PencilSimpleIcon size={14} aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 border-destructive/30 text-destructive hover:bg-destructive/10 md:size-8"
                      disabled={busy}
                      aria-label={`Eliminar pregunta ${index + 1}`}
                      onClick={() => setDeletingIndex(index)}
                    >
                      <TrashIcon size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <FaqEditorDialog
        open={editorOpen}
        initialItem={editIndex !== null ? faqItems[editIndex] ?? null : null}
        editIndex={editIndex}
        onOpenChange={setEditorOpen}
        onSave={handleSaveFaq}
      />

      <AlertDialog
        open={deletingIndex !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingIndex(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar pregunta frecuente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta pregunta dejará de aparecer en el CMS y en la portada del
              Sitio Público.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 md:min-h-9">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11 md:min-h-9"
              onClick={() => void handleConfirmDelete()}
            >
              Eliminar pregunta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
