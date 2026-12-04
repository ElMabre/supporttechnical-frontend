import type * as React from "react";
import { apiClient } from "@/lib/api/client";
import { PublicShell } from "@/components/public/public-shell";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteSettings = await apiClient.public.getSiteSettings();

  return (
    <PublicShell initialSettings={siteSettings}>{children}</PublicShell>
  );
}
