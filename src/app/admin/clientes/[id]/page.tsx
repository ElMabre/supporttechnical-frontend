import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ClientDetailSkeleton,
  ClientDetailView,
} from "@/components/admin/client-detail-view";

export const instant = false;

export const metadata: Metadata = {
  title: "Detalle de Cliente",
};

async function ClientDetailRouteContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ClientDetailView clientId={id} />;
}

export default function AdminClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ClientDetailSkeleton />}>
      <ClientDetailRouteContent params={params} />
    </Suspense>
  );
}
