// Die einzige Stelle im Shop, die rechnet. Alles Integer-Cent-Arithmetik.
//
// Bewusst frei von DB- und Framework-Imports (nur `import type`), damit
// `lib/shop/__check.ts` sie ohne Datenbank ausführen kann.
import { formatCents } from "@/lib/money";
import type { ShopDiscount, ShopDiscountType } from "./types";

export type PricingItem = {
  productId: number;
  name: string;
  sku: string | null;
  unitPriceCents: number;
  quantity: number;
};

export type PricedLineItem = PricingItem & { totalPriceCents: number };

export type OrderTotals = {
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  lineItems: PricedLineItem[];
  /** Deutscher Grund, warum ein übergebener Rabatt NICHT gegriffen hat. */
  discountError: string | null;
};

/**
 * Prüft, ob ein Rabatt auf diesen Warenkorb anwendbar ist.
 * Rückgabe: `null` = gültig, sonst der Grund als deutscher Text.
 */
export function checkDiscount(
  discount: ShopDiscount,
  subtotalCents: number,
  currency: string,
  now: Date = new Date(),
): string | null {
  if (!discount.isActive) return `Der Rabattcode „${discount.code}" ist nicht aktiv.`;
  if (discount.startsAt && discount.startsAt.getTime() > now.getTime()) {
    return `Der Rabattcode „${discount.code}" ist noch nicht gültig.`;
  }
  if (discount.endsAt && discount.endsAt.getTime() < now.getTime()) {
    return `Der Rabattcode „${discount.code}" ist abgelaufen.`;
  }
  if (discount.maxRedemptions !== null && discount.redeemedCount >= discount.maxRedemptions) {
    return `Der Rabattcode „${discount.code}" wurde bereits zu oft eingelöst.`;
  }
  if (subtotalCents < discount.minimumOrderCents) {
    return `Der Rabattcode „${discount.code}" gilt erst ab einem Bestellwert von ${formatCents(discount.minimumOrderCents, discount.currency)}.`;
  }
  if (discount.currency.toUpperCase() !== currency.toUpperCase()) {
    return `Der Rabattcode „${discount.code}" gilt nicht für die Währung ${currency.toUpperCase()}.`;
  }
  if (!isDiscountType(discount.discountType)) {
    return `Der Rabattcode „${discount.code}" hat einen unbekannten Rabatttyp.`;
  }
  if (discount.amount <= 0) return `Der Rabattcode „${discount.code}" hat keinen Rabattwert.`;
  return null;
}

/**
 * Zeilensummen, Rabatt und Gesamtsumme. Ein ungültiger Rabatt wird nicht still
 * verschluckt, sondern als `discountError` zurückgemeldet (discountCents = 0).
 */
export function computeOrderTotals(
  items: PricingItem[],
  discount: ShopDiscount | null = null,
  currency = "EUR",
  now: Date = new Date(),
): OrderTotals {
  const lineItems: PricedLineItem[] = items.map((item) => ({
    ...item,
    totalPriceCents: item.unitPriceCents * item.quantity,
  }));

  const subtotalCents = lineItems.reduce((sum, l) => sum + l.totalPriceCents, 0);

  if (!discount) {
    return { subtotalCents, discountCents: 0, totalCents: subtotalCents, lineItems, discountError: null };
  }

  const discountError = checkDiscount(discount, subtotalCents, currency, now);
  if (discountError) {
    return { subtotalCents, discountCents: 0, totalCents: subtotalCents, lineItems, discountError };
  }

  const raw =
    discount.discountType === "percentage"
      ? Math.round((subtotalCents * discount.amount) / 100)
      : discount.amount;

  // Rabatt nie größer als der Warenkorb, Total nie negativ.
  const discountCents = Math.min(Math.max(raw, 0), subtotalCents);

  return {
    subtotalCents,
    discountCents,
    totalCents: subtotalCents - discountCents,
    lineItems,
    discountError: null,
  };
}

function isDiscountType(value: string): value is ShopDiscountType {
  return value === "percentage" || value === "fixed";
}
