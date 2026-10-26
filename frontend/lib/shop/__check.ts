// Selbstcheck der Preis-Logik: `npx tsx lib/shop/__check.ts`
// Keine DB, kein Framework, keine Fixtures — pricing.ts ist bewusst reine
// Arithmetik, damit genau das hier möglich ist.
import assert from "node:assert/strict";
import { computeOrderTotals, type PricingItem } from "./pricing";
import type { ShopDiscount } from "./types";

const NOW = new Date("2026-07-28T12:00:00Z");

function discount(overrides: Partial<ShopDiscount>): ShopDiscount {
  return {
    id: 1,
    code: "TEST",
    discountType: "fixed",
    amount: 100,
    currency: "EUR",
    minimumOrderCents: 0,
    maxRedemptions: null,
    redeemedCount: 0,
    startsAt: null,
    endsAt: null,
    isActive: true,
    metadata: {},
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

const item = (unitPriceCents: number, quantity: number, id = 1): PricingItem => ({
  productId: id,
  name: `Produkt ${id}`,
  sku: `SKU-${id}`,
  unitPriceCents,
  quantity,
});

// --- Zeilensummen ohne Rabatt ---
{
  const t = computeOrderTotals([item(1999, 3), item(500, 2, 2)], null, "EUR", NOW);
  assert.equal(t.subtotalCents, 1999 * 3 + 500 * 2);
  assert.equal(t.discountCents, 0);
  assert.equal(t.totalCents, t.subtotalCents);
  assert.equal(t.lineItems[0].totalPriceCents, 5997);
  assert.equal(t.discountError, null);
}

// --- Rabatt größer als Subtotal: gedeckelt, Total nie negativ ---
{
  const t = computeOrderTotals([item(1000, 1)], discount({ amount: 5000 }), "EUR", NOW);
  assert.equal(t.discountCents, 1000);
  assert.equal(t.totalCents, 0);
  assert.equal(t.discountError, null);
}

// --- Prozentualer Rundungsfall: 10 % von 1999 = 199,9 → 200 ---
{
  const t = computeOrderTotals(
    [item(1999, 1)],
    discount({ discountType: "percentage", amount: 10 }),
    "EUR",
    NOW,
  );
  assert.equal(t.discountCents, 200);
  assert.equal(t.totalCents, 1799);
  // 100 % räumt den Warenkorb, bleibt aber bei 0 stehen.
  const full = computeOrderTotals(
    [item(1999, 1)],
    discount({ discountType: "percentage", amount: 100 }),
    "EUR",
    NOW,
  );
  assert.equal(full.totalCents, 0);
}

// --- Abgelaufener Code: greift nicht, wird aber begründet ---
{
  const t = computeOrderTotals(
    [item(1000, 1)],
    discount({ code: "ALT", endsAt: new Date("2026-01-01T00:00:00Z") }),
    "EUR",
    NOW,
  );
  assert.equal(t.discountCents, 0);
  assert.equal(t.totalCents, 1000);
  assert.match(t.discountError ?? "", /abgelaufen/);
}

// --- Mindestbestellwert unterschritten ---
{
  const t = computeOrderTotals(
    [item(1000, 1)],
    discount({ code: "AB50", minimumOrderCents: 5000 }),
    "EUR",
    NOW,
  );
  assert.equal(t.discountCents, 0);
  assert.match(t.discountError ?? "", /Bestellwert/);
}

// --- Weitere Ungültigkeitsgründe melden statt still zu schlucken ---
{
  const inactive = computeOrderTotals([item(1000, 1)], discount({ isActive: false }), "EUR", NOW);
  assert.match(inactive.discountError ?? "", /nicht aktiv/);

  const used = computeOrderTotals(
    [item(1000, 1)],
    discount({ maxRedemptions: 5, redeemedCount: 5 }),
    "EUR",
    NOW,
  );
  assert.match(used.discountError ?? "", /zu oft/);

  const wrongCurrency = computeOrderTotals([item(1000, 1)], discount({ currency: "USD" }), "EUR", NOW);
  assert.match(wrongCurrency.discountError ?? "", /Währung/);

  const notYet = computeOrderTotals(
    [item(1000, 1)],
    discount({ startsAt: new Date("2027-01-01T00:00:00Z") }),
    "EUR",
    NOW,
  );
  assert.match(notYet.discountError ?? "", /noch nicht gültig/);
}

// --- Leerer Warenkorb ---
{
  const t = computeOrderTotals([], null, "EUR", NOW);
  assert.deepEqual(
    { s: t.subtotalCents, d: t.discountCents, tot: t.totalCents, n: t.lineItems.length },
    { s: 0, d: 0, tot: 0, n: 0 },
  );
  // Fester Rabatt auf leeren Warenkorb darf kein Guthaben erzeugen.
  const withCode = computeOrderTotals([], discount({ amount: 500 }), "EUR", NOW);
  assert.equal(withCode.discountCents, 0);
  assert.equal(withCode.totalCents, 0);
}

console.log("lib/shop/pricing.ts: alle Checks grün");
