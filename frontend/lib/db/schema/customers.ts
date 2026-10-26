// Kundenstamm — generische Stammdaten, per Modul-Toggle abschaltbar
// (Default aus).
//
// Ein Kunde ist eine Person ODER eine Firma und braucht keinen Login: der
// Handwerkskunde meldet sich nie an, bekommt aber eine Rechnung. `authUserId`
// ist deshalb nullable und nur die optionale Brücke ins Portal.
//
// Kein `tenant_id` — eine Instanz pro Projekt, das Template wird geklont.
import { pgTable, bigint, text, boolean, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const customers = pgTable("customers", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  kind: text("kind").notNull().default("person"), // person | company
  /** Anzeigename: bei `person` der Personenname, bei `company` der Firmenname. */
  name: text("name").notNull(),
  /** Nur bei `kind = 'person'` gefüllt, wenn die Person zu einer Firma gehört. */
  companyName: text("company_name"),
  email: text("email"),
  phone: text("phone"),

  billingStreet: text("billing_street"),
  billingPostalCode: text("billing_postal_code"),
  billingCity: text("billing_city"),
  billingCountry: text("billing_country"),

  /** Abweichende Liefer-/Einsatzadresse; leer = identisch mit der Rechnungsadresse. */
  shippingStreet: text("shipping_street"),
  shippingPostalCode: text("shipping_postal_code"),
  shippingCity: text("shipping_city"),
  shippingCountry: text("shipping_country"),

  vatId: text("vat_id"),
  notes: text("notes"),

  /** Optionale Verknüpfung zum Portal-Login. Nie Pflicht. */
  authUserId: uuid("auth_user_id").references(() => user.id, { onDelete: "set null" }),

  /** Kein hartes Löschen — an Kunden hängen später Belege. */
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Ansprechpartner bei Firmenkunden. */
export const customerContacts = pgTable("customer_contacts", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  customerId: bigint("customer_id", { mode: "number" })
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role"),
  email: text("email"),
  phone: text("phone"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
