// Reine Eingabe-Validierung für den Kundenstamm.
//
// Bewusst frei von DB-, React- und Framework-Imports (nur `import type`), damit
// `npx tsx lib/customers/__check.ts` sie ohne Datenbank ausführen kann — und
// damit derselbe Code im Formular (sofortiges Feedback) und in der Server
// Action (Trust Boundary) läuft. Die Server Action validiert IMMER selbst.
import { CUSTOMER_KINDS, type CustomerKind } from "./types";

export type CustomerFormValues = {
  kind: CustomerKind;
  name: string;
  companyName: string;
  email: string;
  phone: string;
  billingStreet: string;
  billingPostalCode: string;
  billingCity: string;
  billingCountry: string;
  shippingStreet: string;
  shippingPostalCode: string;
  shippingCity: string;
  shippingCountry: string;
  vatId: string;
  notes: string;
  isActive: boolean;
};

export type NormalizedCustomer = {
  kind: CustomerKind;
  name: string;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  billingStreet: string | null;
  billingPostalCode: string | null;
  billingCity: string | null;
  billingCountry: string | null;
  shippingStreet: string | null;
  shippingPostalCode: string | null;
  shippingCity: string | null;
  shippingCountry: string | null;
  vatId: string | null;
  notes: string | null;
  isActive: boolean;
};

export type CustomerContactFormValues = {
  name: string;
  role: string;
  email: string;
  phone: string;
  notes: string;
};

export type NormalizedCustomerContact = {
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
};

type Validated<T> = { error: string; values: null } | { error: null; values: T };

const fail = (error: string): { error: string; values: null } => ({ error, values: null });

const clean = (value: string, max = 200): string | null => value.trim().slice(0, max) || null;

/**
 * Absichtlich anspruchslos: genau ein `@`, links und rechts etwas dran, kein
 * Whitespace. Strengere Muster lehnen gültige Adressen ab, und die einzige
 * echte Prüfung ist ohnehin eine zugestellte Mail.
 */
export function isPlausibleEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateCustomer(v: CustomerFormValues): Validated<NormalizedCustomer> {
  if (!CUSTOMER_KINDS.includes(v.kind)) {
    return fail("Bitte Privatperson oder Firma auswählen.");
  }

  const name = v.name.trim();
  if (!name) {
    return fail(
      v.kind === "company" ? "Bitte einen Firmennamen angeben." : "Bitte einen Namen angeben.",
    );
  }
  if (name.length > 200) return fail("Der Name ist zu lang (max. 200 Zeichen).");

  const email = v.email.trim();
  if (email && !isPlausibleEmail(email)) {
    return fail("Die E-Mail-Adresse sieht nicht gültig aus.");
  }

  return {
    error: null,
    values: {
      kind: v.kind,
      name,
      // Ein Firmenkunde trägt den Firmennamen schon in `name` — ein zweites
      // Feld daneben wäre die zweite Wahrheit.
      companyName: v.kind === "company" ? null : clean(v.companyName),
      email: email.toLowerCase() || null,
      phone: clean(v.phone, 50),
      billingStreet: clean(v.billingStreet),
      billingPostalCode: clean(v.billingPostalCode, 20),
      billingCity: clean(v.billingCity, 120),
      billingCountry: clean(v.billingCountry, 120),
      shippingStreet: clean(v.shippingStreet),
      shippingPostalCode: clean(v.shippingPostalCode, 20),
      shippingCity: clean(v.shippingCity, 120),
      shippingCountry: clean(v.shippingCountry, 120),
      vatId: clean(v.vatId, 30)?.toUpperCase().replace(/\s+/g, "") ?? null,
      notes: clean(v.notes, 4000),
      isActive: v.isActive,
    },
  };
}

export function validateCustomerContact(
  v: CustomerContactFormValues,
): Validated<NormalizedCustomerContact> {
  const name = v.name.trim();
  if (!name) return fail("Bitte einen Namen für den Ansprechpartner angeben.");

  const email = v.email.trim();
  if (email && !isPlausibleEmail(email)) {
    return fail("Die E-Mail-Adresse sieht nicht gültig aus.");
  }

  return {
    error: null,
    values: {
      name: name.slice(0, 200),
      role: clean(v.role, 120),
      email: email.toLowerCase() || null,
      phone: clean(v.phone, 50),
      notes: clean(v.notes, 2000),
    },
  };
}

/** Leeres Formular für „Neuer Kunde" — auch im Server-Code verwendbar. */
export const EMPTY_CUSTOMER_FORM: CustomerFormValues = {
  kind: "person",
  name: "",
  companyName: "",
  email: "",
  phone: "",
  billingStreet: "",
  billingPostalCode: "",
  billingCity: "",
  billingCountry: "",
  shippingStreet: "",
  shippingPostalCode: "",
  shippingCity: "",
  shippingCountry: "",
  vatId: "",
  notes: "",
  isActive: true,
};
