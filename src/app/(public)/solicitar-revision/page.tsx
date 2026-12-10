import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ReviewRequestForm } from "@/components/public/review-request-form";
import {
  fetchPublicServicesServer,
  fetchPublicSiteSettingsServer,
} from "@/lib/api/public-server";

export const metadata: Metadata = {
  title: "Solicitar Revisión",
  description:
    "Solicita una evaluación o mantención técnica para tu PC, notebook o consola en SupportTechnical. Atención presencial o retiro a domicilio.",
};

function ReviewRequestFormSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-5 rounded-2xl border border-border bg-card p-6 lg:col-span-8">
        <Skeleton className="h-11 w-full" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
        <Skeleton className="h-28 w-full" />
        <Skeleton className="ml-auto h-12 w-56" />
      </div>
      <div className="lg:col-span-4">
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default async function ReviewRequestPage() {
  const [services, settings] = await Promise.all([
    fetchPublicServicesServer(),
    fetchPublicSiteSettingsServer(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
      <header className="mb-8 space-y-2">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Evaluación Técnica
        </p>
        <h1 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-brand-slate sm:text-4xl">
          Solicitar Revisión
        </h1>
        <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
          Completa los datos de tu equipo y te responderemos con disponibilidad
          y pasos a seguir. El presupuesto siempre se confirma en CLP antes de
          intervenir.
        </p>
      </header>

      <Suspense fallback={<ReviewRequestFormSkeleton />}>
        <ReviewRequestForm
          initialServices={services}
          initialSettings={settings}
        />
      </Suspense>
    </div>
  );
}
