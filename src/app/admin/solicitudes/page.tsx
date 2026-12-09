import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ReviewRequestsManager,
  ReviewRequestsSkeleton,
} from "@/components/admin/review-requests-manager";

export const instant = false;

export const metadata: Metadata = {
  title: "Solicitudes de Revisión",
};

export default function AdminReviewRequestsPage() {
  return (
    <Suspense fallback={<ReviewRequestsSkeleton />}>
      <ReviewRequestsManager />
    </Suspense>
  );
}
