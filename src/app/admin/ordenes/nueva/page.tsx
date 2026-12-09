import type { Metadata } from "next";
import { Suspense } from "react";
import {
  NewOrderFormSkeleton,
  NewOrderPageView,
} from "@/components/admin/new-order-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Nueva Orden de Servicio",
};

export default function AdminNewOrderPage() {
  return (
    <Suspense fallback={<NewOrderFormSkeleton />}>
      <NewOrderPageView />
    </Suspense>
  );
}
