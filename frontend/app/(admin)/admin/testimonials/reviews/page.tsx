import Loading from "@/components/layout/loading";
import { Suspense } from "react";
import TestimonialsManager from "@/components/admin/testimonials/testimonials-manager";

export const metadata = { title: "Bewertungen | Admin" };

export default function AdminReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Rezensionen werden geladen..." animation="spinner" />
        </div>
      }
    >
      <TestimonialsManager defaultTab="reviews" />
    </Suspense>
  );
}
