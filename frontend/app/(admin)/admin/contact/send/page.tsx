import SendMessageForm from "@/components/admin/contact/send-message-form";
import { db } from "@/lib/db/client";
import {
  bookingNumbers,
  contactFormTemplates,
  inviteKeys,
  services,
} from "@/lib/db/schema";
import { asc, desc, eq } from "drizzle-orm";

export const metadata = { title: "Nachricht senden | Admin" };

// The form component types every id as a string (postgrest used to hand back
// bigints as strings); Drizzle returns numbers, so stringify at the boundary.
const id = (value: number | null) => (value === null ? null : String(value));

export default async function AdminContactSendPage() {
  const [formTemplates, keys, numbers, serviceRows] = await Promise.all([
    db
      .select({
        id: contactFormTemplates.id,
        key: contactFormTemplates.key,
        name: contactFormTemplates.name,
      })
      .from(contactFormTemplates)
      .where(eq(contactFormTemplates.isActive, true))
      .orderBy(asc(contactFormTemplates.name)),
    db
      .select({
        id: inviteKeys.id,
        key_code: inviteKeys.keyCode,
        service_id: inviteKeys.serviceId,
        assigned_email: inviteKeys.assignedEmail,
        is_active: inviteKeys.isActive,
      })
      .from(inviteKeys)
      .where(eq(inviteKeys.isActive, true))
      .orderBy(desc(inviteKeys.createdAt))
      .limit(100),
    db
      .select({
        id: bookingNumbers.id,
        code: bookingNumbers.code,
        service_id: bookingNumbers.serviceId,
        assigned_email: bookingNumbers.assignedEmail,
        is_used: bookingNumbers.isUsed,
      })
      .from(bookingNumbers)
      .where(eq(bookingNumbers.isUsed, false))
      .orderBy(desc(bookingNumbers.createdAt))
      .limit(100),
    db
      .select({ id: services.id, name: services.name, slug: services.slug })
      .from(services)
      .where(eq(services.isActive, true))
      .orderBy(asc(services.sortOrder)),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Nachricht senden</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sende eine individuelle Nachricht per E-Mail an einen Empfänger.
        </p>
      </div>

      <SendMessageForm
        contactFormTemplates={formTemplates.map((t) => ({ ...t, id: id(t.id)! }))}
        inviteKeys={keys.map((k) => ({ ...k, id: id(k.id)!, service_id: id(k.service_id) }))}
        bookingNumbers={numbers.map((n) => ({
          ...n,
          id: id(n.id)!,
          service_id: id(n.service_id),
        }))}
        services={serviceRows.map((s) => ({ ...s, id: id(s.id)! }))}
      />
    </main>
  );
}
