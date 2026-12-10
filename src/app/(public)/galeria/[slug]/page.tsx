import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { GalleryDetailView } from "@/components/public/gallery-detail-view";
import { API_MODE } from "@/lib/api/client";
import {
  fetchPublicGalleryBySlugServer,
  fetchPublicGalleryServer,
  fetchPublicSiteSettingsServer,
} from "@/lib/api/public-server";

const EMPTY_GALLERY_PLACEHOLDER_SLUG = "__placeholder__";

interface GalleryDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const cases = await fetchPublicGalleryServer();
    if (cases.length === 0) {
      return [{ slug: EMPTY_GALLERY_PLACEHOLDER_SLUG }];
    }
    return cases.map((item) => ({ slug: item.slug }));
  } catch {
    return [{ slug: EMPTY_GALLERY_PLACEHOLDER_SLUG }];
  }
}

export async function generateMetadata({
  params,
}: GalleryDetailPageProps): Promise<Metadata> {
  const { slug } = await params;

  if (slug === EMPTY_GALLERY_PLACEHOLDER_SLUG) {
    return {
      title: "Caso no encontrado",
    };
  }

  const galleryCase = await fetchPublicGalleryBySlugServer(slug);
  if (!galleryCase) {
    return {
      title: "Caso no encontrado",
    };
  }
  return {
    title: galleryCase.publicTitle,
    description: galleryCase.technicalSummary,
    openGraph: {
      title: `${galleryCase.publicTitle} | Galería SupportTechnical`,
      description: galleryCase.technicalSummary,
      images: [{ url: galleryCase.coverAfterPhoto.secureUrl }],
    },
  };
}

function GalleryDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 md:px-6 lg:py-14">
      <Skeleton className="mb-6 h-5 w-64" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-6 w-48 rounded-full" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

async function GalleryDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug === EMPTY_GALLERY_PLACEHOLDER_SLUG) {
    notFound();
  }

  const [galleryCase, settings] = await Promise.all([
    fetchPublicGalleryBySlugServer(slug),
    fetchPublicSiteSettingsServer(),
  ]);

  if (!galleryCase && API_MODE === "http") {
    notFound();
  }

  return (
    <GalleryDetailView
      slug={slug}
      initialCase={galleryCase}
      initialSettings={settings}
    />
  );
}

export default function GalleryDetailPage({ params }: GalleryDetailPageProps) {
  return (
    <Suspense fallback={<GalleryDetailSkeleton />}>
      <GalleryDetailContent params={params} />
    </Suspense>
  );
}