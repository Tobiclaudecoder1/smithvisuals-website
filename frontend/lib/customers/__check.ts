// Selbstcheck der Kunden-Validierung: `npx tsx lib/customers/__check.ts`
// Keine DB, kein Framework, keine Fixtures — admin-validation.ts ist bewusst
// frei von Laufzeit-Imports, damit genau das hier möglich ist.
import assert from "node:assert/strict";
import {
  EMPTY_CUSTOMER_FORM,
  isPlausibleEmail,
  validateCustomer,
  validateCustomerContact,
  type CustomerFormValues,
} from "./admin-validation";

const form = (overrides: Partial<CustomerFormValues> = {}): CustomerFormValues => ({
  ...EMPTY_CUSTOMER_FORM,
  name: "Erika Mustermann",
  ...overrides,
});

// --- Name ist Pflicht, Fehlertext hängt an der Art ---
{
  assert.equal(validateCustomer(form({ name: "   " })).error, "Bitte einen Namen angeben.");
  assert.equal(
    validateCustomer(form({ kind: "company", name: "" })).error,
    "Bitte einen Firmennamen angeben.",
  );
}

// --- Leere Felder werden zu NULL, nicht zu "" ---
{
  const { error, values } = validateCustomer(form({ phone: "  ", billingCity: "" }));
  assert.equal(error, null);
  assert.equal(values.phone, null);
  assert.equal(values.billingCity, null);
  assert.equal(values.name, "Erika Mustermann");
}

// --- E-Mail: optional, aber wenn da, dann plausibel und kleingeschrieben ---
{
  assert.equal(validateCustomer(form({ email: "" })).error, null);
  assert.equal(validateCustomer(form({ email: "kein-at-zeichen" })).error !== null, true);
  assert.equal(validateCustomer(form({ email: "  Erika@Example.COM " })).values?.email,
    "erika@example.com");
  assert.equal(isPlausibleEmail("a@b.de"), true);
  assert.equal(isPlausibleEmail("a@b"), false);
  assert.equal(isPlausibleEmail("a b@c.de"), false);
}

// --- USt-IdNr.: normalisiert (Großbuchstaben, keine Leerzeichen) ---
{
  const { values } = validateCustomer(form({ vatId: " de 123 456 789 " }));
  assert.equal(values?.vatId, "DE123456789");
}

// --- Firmenkunde trägt den Namen in `name`, companyName bleibt leer ---
{
  const { values } = validateCustomer(
    form({ kind: "company", name: "Muster GmbH", companyName: "Irgendwas" }),
  );
  assert.equal(values?.name, "Muster GmbH");
  assert.equal(values?.companyName, null);
}

// --- Person darf eine Firmenzugehörigkeit tragen ---
{
  const { values } = validateCustomer(form({ kind: "person", companyName: "Muster GmbH" }));
  assert.equal(values?.companyName, "Muster GmbH");
}

// --- Überlange Eingaben werden gekappt, nicht abgelehnt (außer name) ---
{
  const { values } = validateCustomer(form({ notes: "x".repeat(5000) }));
  assert.equal(values?.notes?.length, 4000);
  assert.equal(validateCustomer(form({ name: "x".repeat(201) })).error !== null, true);
}

// --- Ansprechpartner ---
{
  assert.equal(validateCustomerContact({ name: "", role: "", email: "", phone: "", notes: "" })
    .error !== null, true);
  const { error, values } = validateCustomerContact({
    name: " Max Muster ",
    role: " Einkauf ",
    email: "MAX@example.com",
    phone: "",
    notes: "",
  });
  assert.equal(error, null);
  assert.equal(values.name, "Max Muster");
  assert.equal(values.role, "Einkauf");
  assert.equal(values.email, "max@example.com");
  assert.equal(values.phone, null);
}

console.log("lib/customers/__check.ts: alle Checks bestanden");
