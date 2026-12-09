import * as React from "react";
import type { Metadata } from "next";
import { CmsView, CmsViewSkeleton } from "@/components/admin/cms/cms-view";

export const instant = false;

export const metadata: Metadata = {
  title: "CMS Sitio Público",
};

export default function AdminCmsPage() {
  return (
    <React.Suspense fallback={<CmsViewSkeleton />}>
      <CmsView />
    </React.Suspense>
  );
}
