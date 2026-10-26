import type { Metadata } from "next";
import TestimonialsPageClient from "@/components/testimonials/testimonials-page-client";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/testimonials");
  return await buildMetadata(seo, {
    route: "/testimonials",
    keywords: ["Testimonials", "Kundenstimmen", "Rezensionen"],
    fallback: {
      title: "Testimonials & Rezensionen",
      description: "Kundenstimmen und Rezensionen im Überblick.",
    },
  });
}

// Data comes from /api/public/testimonials + /api/public/reviews, which already
// filter to is_active = true / status = 'approved' (the app-level replacement
// for the removed testimonials_public_read + reviews_public_read RLS policies).
export default function TestimonialsPage() {
  return (
    <div className="bg-background">
      <TestimonialsPageClient />
    </div>
  );
}
