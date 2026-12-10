import type * as React from "react";
import { fetchPublicSiteSettingsServer } from "@/lib/api/public-server";
import { PublicShell } from "@/components/public/public-shell";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteSettings = await fetchPublicSiteSettingsServer();

  return (
    <PublicShell initialSettings={siteSettings}>{children}</PublicShell>
  );
}
