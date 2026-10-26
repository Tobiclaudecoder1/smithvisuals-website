import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { services } from "@/lib/db/schema/appointments";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import BookingPageClient from "@/components/booking/booking-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/booking");
  return await buildMetadata(seo, {
    route: "/booking",
    keywords: ["Termin", "Buchung", "Terminbuchung"],
    fallback: {
      title: "Termin buchen",
      description: "Service auswählen, freien Termin wählen und direkt online buchen.",
    },
  });
}

export default async function BookingPage() {
  // Same gate as the three /api/public/* termine routes: module off -> 404.
  const [moduleConfig, user] = await Promise.all([getModuleConfig(), getCurrentUser()]);
  if (!moduleConfig.termine) notFound();

  // Public, unauthenticated: active services only (mirrors GET /api/public/services).
  const rows = await db
    .select({
      id: services.id,
      slug: services.slug,
      name: services.name,
      description: services.description,
      durationMinutes: services.durationMinutes,
      priceCents: services.priceCents,
      location: services.location,
      authRequirement: services.authRequirement,
      bookingNumberRequired: services.bookingNumberRequired,
    })
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(asc(services.sortOrder));

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 md:py-20">
      <header className="mb-10 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Termin buchen</h1>
        <p className="max-w-2xl text-muted-foreground">
          Wähle einen Service, ein freies Zeitfenster und schließe die Buchung ab.
        </p>
      </header>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">
          Derzeit sind keine Services buchbar. Bitte schaue später noch einmal vorbei.
        </p>
      ) : (
        <BookingPageClient
          isAuthenticated={Boolean(user)}
          services={rows.map((r) => ({
            id: String(r.id),
            slug: r.slug,
            name: r.name,
            description: r.description,
            duration_minutes: r.durationMinutes,
            // Price_label is ignored here, add if a service ever needs
            // a non-numeric price ("auf Anfrage").
            price: r.priceCents != null ? r.priceCents / 100 : null,
            location: r.location,
            auth_requirement: r.authRequirement,
            booking_number_required: r.bookingNumberRequired,
          }))}
        />
      )}
    </div>
  );
}
