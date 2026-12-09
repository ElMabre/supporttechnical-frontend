import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersList, OrdersListSkeleton } from "@/components/admin/orders-list";

export const instant = false;

export const metadata: Metadata = {
  title: "Órdenes de Servicio",
};

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<OrdersListSkeleton />}>
      <OrdersList />
    </Suspense>
  );
}
