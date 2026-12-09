import type { Metadata } from "next";
import { Suspense } from "react";
import {
  InventoryManager,
  InventoryManagerSkeleton,
} from "@/components/admin/inventory-manager";

export const instant = false;

export const metadata: Metadata = {
  title: "Inventario",
};

export default function AdminInventoryPage() {
  return (
    <Suspense fallback={<InventoryManagerSkeleton />}>
      <InventoryManager />
    </Suspense>
  );
}
