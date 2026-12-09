import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ClientsManager,
  ClientsManagerSkeleton,
} from "@/components/admin/clients-manager";

export const instant = false;

export const metadata: Metadata = {
  title: "Clientes y Equipos",
};

export default function AdminClientsPage() {
  return (
    <Suspense fallback={<ClientsManagerSkeleton />}>
      <ClientsManager />
    </Suspense>
  );
}
