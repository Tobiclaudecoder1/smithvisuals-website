import Loading from "@/components/layout/loading";
import { Suspense } from "react";
import TestimonialsManager from "@/components/admin/testimonials/testimonials-manager";

export const metadata = { title: "Testimonials | Admin" };

export default function AdminTestimonialsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Testimonials werden geladen..." animation="spinner" />
        </div>
      }
    >
      <TestimonialsManager />
    </Suspense>
  );
}
