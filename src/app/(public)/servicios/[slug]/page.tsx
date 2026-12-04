import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ServiceDetailView } from "@/components/public/service-detail-view";
import { API_MODE, apiClient } from "@/lib/api/client";
import type { PublicServiceDto } from "@/lib/api/types";

interface ServiceDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const services = await apiClient.public.getServices();
  return services.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: ServiceDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const service = await apiClient.public.getServiceBySlug(slug);
    return {
      title: service.name,
      description: service.shortDescription,
      openGraph: {
        title: `${service.name} | SupportTechnical`,
        description: service.shortDescription,
        images: service.imageUrl ? [{ url: service.imageUrl }] : undefined,
      },
    };
  } catch {
    return {
      title: "Servicio no encontrado",
    };
  }
}

function ServiceDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
      <Skeleton className="mb-6 h-5 w-56" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

async function ServiceDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let service: PublicServiceDto | null = null;
  try {
    service = await apiClient.public.getServiceBySlug(slug);
  } catch {
    if (API_MODE === "http") {
      notFound();
    }
  }

  const [allServices, settings] = await Promise.all([
    apiClient.public.getServices(),
    apiClient.public.getSiteSettings(),
  ]);

  const related = allServices
    .filter((item) => item.slug !== slug)
    .slice(0, 3);

  return (
    <ServiceDetailView
      slug={slug}
      initialService={service}
      initialRelated={related}
      initialSettings={settings}
    />
  );
}

export default function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  return (
    <Suspense fallback={<ServiceDetailSkeleton />}>
      <ServiceDetailContent params={params} />
    </Suspense>
  );
}
