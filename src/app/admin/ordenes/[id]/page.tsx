import type { Metadata } from "next";
import { Suspense } from "react";
import {
  OrderDetailSkeleton,
  OrderDetailView,
} from "@/components/admin/order-detail/order-detail-view";

export const instant = false;

export const metadata: Metadata = {
  title: "Detalle de Orden",
};

async function OrderDetailRouteContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailView orderId={id} />;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetailRouteContent params={params} />
    </Suspense>
  );
}
