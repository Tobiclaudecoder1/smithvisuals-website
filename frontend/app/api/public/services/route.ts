import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { services } from "@/lib/db/schema/appointments";
import { getModuleConfig } from "@/lib/modules/module-store";
import { NextResponse } from "next/server";

export async function GET() {
  const moduleConfig = await getModuleConfig();
  if (!moduleConfig.termine) {
    return NextResponse.json({ error: "Termine module is disabled" }, { status: 404 });
  }

  // Public, unauthenticated: active services only (was RLS services_public_read).
  const rows = await db
    .select({
      id: services.id,
      slug: services.slug,
      name: services.name,
      description: services.description,
      duration_minutes: services.durationMinutes,
      // The Supabase version selected a `price` column that does not exist.
      price_cents: services.priceCents,
      price_label: services.priceLabel,
      location: services.location,
      auth_requirement: services.authRequirement,
      booking_number_required: services.bookingNumberRequired,
    })
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(asc(services.sortOrder));

  return NextResponse.json({ ok: true, data: rows.map((r) => ({ ...r, id: String(r.id) })) });
}
