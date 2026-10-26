// Reiner Datenzugriff auf den Kundenstamm — KEINE Guards hier drin (wie
// lib/shop/repository.ts). Autorisierung sitzt im Aufrufer:
// `requireAdminAccess()` in Server Actions und Admin-Pages.
//
// Es gibt hier bewusst keinen öffentlichen Pfad: Kundenstammdaten sind
// vollständig admin-intern. Ein späteres Kundenportal bekommt eigene
// Funktionen, die auf `auth_user_id = session.user.id` filtern — nicht
// diese hier mit einem Extra-Parameter.
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { customerContacts, customers } from "@/lib/db/schema";
import type {
  Customer,
  CustomerContact,
  CustomerContactCreateInput,
  CustomerContactUpdateInput,
  CustomerCreateInput,
  CustomerUpdateInput,
  CustomerWithContacts,
} from "./types";

export async function listCustomers({
  search = "",
  includeInactive = false,
}: { search?: string; includeInactive?: boolean } = {}): Promise<Customer[]> {
  const term = search.trim();
  // ilike-Sonderzeichen escapen, sonst wird eine Suche nach "50%" zum Platzhalter.
  const pattern = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

  const filters = [
    includeInactive ? undefined : eq(customers.isActive, true),
    term
      ? or(
          ilike(customers.name, pattern),
          ilike(customers.companyName, pattern),
          ilike(customers.email, pattern),
          ilike(customers.billingCity, pattern),
        )
      : undefined,
  ].filter(Boolean);

  return db
    .select()
    .from(customers)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(asc(customers.name))
    .limit(500);
}

export async function getCustomerById(id: number): Promise<CustomerWithContacts | null> {
  const [row] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!row) return null;

  const contacts = await db
    .select()
    .from(customerContacts)
    .where(eq(customerContacts.customerId, id))
    .orderBy(asc(customerContacts.name));

  return { ...row, contacts };
}

export async function createCustomer(input: CustomerCreateInput): Promise<Customer> {
  const [row] = await db.insert(customers).values(input).returning();
  return row;
}

export async function updateCustomer(
  id: number,
  updates: CustomerUpdateInput,
): Promise<Customer> {
  const [row] = await db
    .update(customers)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(customers.id, id))
    .returning();
  if (!row) throw new Error(`Kunde ${id} nicht gefunden.`);
  return row;
}

/**
 * Kein `DELETE`: an einem Kunden hängen Belege und Aufträge.
 * Archivieren heißt `is_active = false`.
 */
export async function setCustomerActive(id: number, isActive: boolean): Promise<Customer> {
  return updateCustomer(id, { isActive });
}

export async function countCustomers(): Promise<{ active: number; archived: number }> {
  const [row] = await db
    .select({
      active: sql<number>`count(*) filter (where ${customers.isActive})::int`,
      archived: sql<number>`count(*) filter (where not ${customers.isActive})::int`,
    })
    .from(customers);
  return row ?? { active: 0, archived: 0 };
}

// --------------- Ansprechpartner ---------------

export async function createCustomerContact(
  input: CustomerContactCreateInput,
): Promise<CustomerContact> {
  const [row] = await db.insert(customerContacts).values(input).returning();
  return row;
}

export async function updateCustomerContact(
  id: number,
  updates: CustomerContactUpdateInput,
): Promise<CustomerContact> {
  const [row] = await db
    .update(customerContacts)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(customerContacts.id, id))
    .returning();
  if (!row) throw new Error(`Ansprechpartner ${id} nicht gefunden.`);
  return row;
}

/** Ansprechpartner hängen an keinem Beleg — hier ist ein echtes DELETE richtig. */
export async function deleteCustomerContact(id: number): Promise<void> {
  await db.delete(customerContacts).where(eq(customerContacts.id, id));
}
