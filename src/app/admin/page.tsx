import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DashboardSkeleton,
  DashboardView,
} from "@/components/admin/dashboard-view";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardView />
    </Suspense>
  );
}
