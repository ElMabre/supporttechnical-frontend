"use client";

import * as React from "react";
import { NewOrderForm } from "@/components/admin/new-order-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function NewOrderDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (orderId: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nueva Orden de Servicio</DialogTitle>
          <DialogDescription>
            Reutiliza un cliente y equipo existentes o créalos en línea al
            ingresar el equipo al taller.
          </DialogDescription>
        </DialogHeader>

        <NewOrderForm
          compact
          onCreated={(orderId) => {
            onOpenChange(false);
            onCreated(orderId);
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
