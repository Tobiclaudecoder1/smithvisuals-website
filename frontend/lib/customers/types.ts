// Zeilen- und Eingabetypen für den Kundenstamm.
//
// Abgeleitet aus `lib/db/schema/customers.ts` — das Schema ist die Single
// Source of Truth, ein zweiter handgeschriebener Typ läuft ihm nur hinterher.
import type { customers, customerContacts } from "@/lib/db/schema";

export type Customer = typeof customers.$inferSelect;
export type CustomerContact = typeof customerContacts.$inferSelect;

export type CustomerWithContacts = Customer & { contacts: CustomerContact[] };

export const CUSTOMER_KINDS = ["person", "company"] as const;
export type CustomerKind = (typeof CUSTOMER_KINDS)[number];

export const CUSTOMER_KIND_LABELS: Record<CustomerKind, string> = {
  person: "Privatperson",
  company: "Firma",
};

/** Felder, die beim Anlegen gesetzt werden dürfen (id/Zeitstempel macht die DB). */
export type CustomerCreateInput = Omit<
  typeof customers.$inferInsert,
  "id" | "createdAt" | "updatedAt"
>;
export type CustomerUpdateInput = Partial<CustomerCreateInput>;

export type CustomerContactCreateInput = Omit<
  typeof customerContacts.$inferInsert,
  "id" | "createdAt" | "updatedAt"
>;
export type CustomerContactUpdateInput = Partial<Omit<CustomerContactCreateInput, "customerId">>;

/** Zeigt die Adresse an, die tatsächlich gilt — Liefer- vor Rechnungsadresse. */
export function formatAddress(
  street: string | null,
  postalCode: string | null,
  city: string | null,
  country: string | null,
): string {
  const line2 = [postalCode, city].filter(Boolean).join(" ");
  return [street, line2, country].filter(Boolean).join(", ");
}
