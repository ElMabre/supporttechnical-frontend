import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AdminShellGate,
  AdminShellSkeleton,
} from "@/components/admin/admin-shell";
import { AdminSessionProvider } from "@/lib/auth/admin-session";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Panel Administrador · SupportTechnical",
    template: "%s · Admin SupportTechnical",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminSessionProvider>
      <Suspense fallback={<AdminShellSkeleton />}>
        <AdminShellGate>{children}</AdminShellGate>
      </Suspense>
    </AdminSessionProvider>
  );
}
