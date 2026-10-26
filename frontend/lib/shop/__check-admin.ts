// Selbstcheck der Admin-Eingabevalidierung: `npx tsx lib/shop/__check-admin.ts`
// Keine DB, kein Framework — admin-validation.ts ist bewusst rein.
import assert from "node:assert/strict";
import { formatCentsForInput, parseEuroToCents } from "../money";
import {
  validateDiscount,
  validateProduct,
  type DiscountFormValues,
  type ProductFormValues,
} from "./admin-validation";

// --- Euro → Cent: der Fehlerherd ---
assert.equal(parseEuroToCents("12,99"), 1299);
assert.equal(parseEuroToCents("12.99"), 1299);
assert.equal(parseEuroToCents("12"), 1200);
assert.equal(parseEuroToCents(" 1.299,00 € "), 129900);
assert.equal(parseEuroToCents("0"), 0);
assert.equal(parseEuroToCents("0,05"), 5);
// 19,99 * 100 = 1998.9999… in Float — Math.round rettet das.
assert.equal(parseEuroToCents("19,99"), 1999);
assert.equal(parseEuroToCents("0,07"), 7);
assert.equal(parseEuroToCents(""), null);
assert.equal(parseEuroToCents("-5"), null);
assert.equal(parseEuroToCents("abc"), null);
assert.equal(parseEuroToCents("12,999"), null);

// Round-Trip Formular → DB → Formular
for (const cents of [0, 5, 999, 1299, 129900]) {
  assert.equal(parseEuroToCents(formatCentsForInput(cents)), cents);
}

// --- Produkte ---
const product = (o: Partial<ProductFormValues> = {}): ProductFormValues => ({
  name: "Testprodukt",
  slug: "testprodukt",
  sku: "SKU-1",
  shortDescription: "",
  description: "",
  imageUrl: "",
  currency: "eur",
  priceCents: 1299,
  compareAtPriceCents: null,
  vatRate: "19",
  inventoryCount: 5,
  trackInventory: true,
  allowBackorder: false,
  isActive: true,
  sortOrder: 0,
  ...o,
});

{
  const ok = validateProduct(product());
  assert.equal(ok.error, null);
  assert.equal(ok.values?.currency, "EUR");
  assert.equal(ok.values?.shortDescription, null);
}
assert.match(validateProduct(product({ name: "  " })).error ?? "", /Produktnamen/);
assert.match(validateProduct(product({ slug: "Mit Leerzeichen" })).error ?? "", /Slug/);
assert.match(validateProduct(product({ sku: "" })).error ?? "", /SKU/);
assert.match(validateProduct(product({ priceCents: 12.5 })).error ?? "", /Preis/);
assert.match(validateProduct(product({ priceCents: -1 })).error ?? "", /Preis/);
assert.match(
  validateProduct(product({ compareAtPriceCents: 999 })).error ?? "",
  /Streichpreis/,
);
assert.match(validateProduct(product({ vatRate: "120" })).error ?? "", /Steuersatz/);
assert.match(validateProduct(product({ inventoryCount: -1 })).error ?? "", /Bestand/);
assert.equal(validateProduct(product({ vatRate: "7,5" })).values?.vatRate, "7.5");

// --- Rabattcodes ---
const discount = (o: Partial<DiscountFormValues> = {}): DiscountFormValues => ({
  code: "sommer10",
  discountType: "percentage",
  amount: 10,
  currency: "EUR",
  minimumOrderCents: 0,
  maxRedemptions: null,
  startsAt: "",
  endsAt: "",
  isActive: true,
  ...o,
});

assert.equal(validateDiscount(discount()).values?.code, "SOMMER10");
assert.match(validateDiscount(discount({ code: "a" })).error ?? "", /Code/);
assert.match(validateDiscount(discount({ code: "MIT LEER" })).error ?? "", /Code/);
assert.match(validateDiscount(discount({ discountType: "bogo" })).error ?? "", /Rabatttyp/);
assert.match(validateDiscount(discount({ amount: 0 })).error ?? "", /1 und 100/);
assert.match(validateDiscount(discount({ amount: 101 })).error ?? "", /1 und 100/);
assert.match(
  validateDiscount(discount({ discountType: "fixed", amount: 0 })).error ?? "",
  /größer als/,
);
assert.equal(validateDiscount(discount({ discountType: "fixed", amount: 500 })).error, null);
assert.match(validateDiscount(discount({ maxRedemptions: 0 })).error ?? "", /Einlösungszahl/);
assert.match(
  validateDiscount(discount({ minimumOrderCents: -1 })).error ?? "",
  /Mindestbestellwert/,
);
assert.match(
  validateDiscount(discount({ startsAt: "2026-08-01T10:00", endsAt: "2026-07-01T10:00" })).error ??
    "",
  /Enddatum/,
);
// Gleicher Zeitpunkt ist ebenfalls ungültig — "nach", nicht "ab".
assert.match(
  validateDiscount(discount({ startsAt: "2026-08-01T10:00", endsAt: "2026-08-01T10:00" })).error ??
    "",
  /Enddatum/,
);
assert.equal(
  validateDiscount(discount({ startsAt: "2026-07-01T10:00", endsAt: "2026-08-01T10:00" })).error,
  null,
);
// Nur ein Ende ohne Start ist erlaubt.
assert.equal(validateDiscount(discount({ endsAt: "2026-08-01T10:00" })).error, null);

console.log("lib/shop/admin-validation.ts: alle Checks grün");
