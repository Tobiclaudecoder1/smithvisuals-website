// Reine Eingabe-Validierung für den Shop-Admin.
//
// Bewusst frei von DB-, React- und Framework-Imports (nur `import type`), damit
// `npx tsx lib/shop/__check-admin.ts` sie ohne Datenbank ausführen kann — und
// damit derselbe Code im Formular (sofortiges Feedback) und in der Server
// Action (Trust Boundary) läuft. Die Server Action validiert IMMER selbst; die
// Formular-Prüfung ist nur Komfort.
import { SHOP_DISCOUNT_TYPES, type ShopDiscountType } from "./types";

// --------------- Zeit ---------------

/** `<input type="datetime-local">`-Wert aus einem Date (lokale Zeit, ohne Sekunden). */
export function toDateTimeLocal(value: Date | null): string {
  if (!value) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function parseDateTimeLocal(value: string): Date | null {
  const s = value.trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// --------------- Produkte ---------------

export type ProductFormValues = {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  currency: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  vatRate: string;
  inventoryCount: number;
  trackInventory: boolean;
  allowBackorder: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type NormalizedProduct = {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  description: string | null;
  imageUrl: string | null;
  currency: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  vatRate: string;
  inventoryCount: number;
  trackInventory: boolean;
  allowBackorder: boolean;
  isActive: boolean;
  sortOrder: number;
};

type Validated<T> = { error: string; values: null } | { error: null; values: T };

const fail = (error: string): { error: string; values: null } => ({ error, values: null });

function normalizeCurrency(raw: string): string | null {
  const currency = raw.trim().toUpperCase() || "EUR";
  return /^[A-Z]{3}$/.test(currency) ? currency : null;
}

export function validateProduct(v: ProductFormValues): Validated<NormalizedProduct> {
  const name = v.name.trim();
  if (!name) return fail("Bitte einen Produktnamen angeben.");

  const slug = v.slug.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return fail("Der Slug darf nur Kleinbuchstaben, Ziffern und Bindestriche enthalten.");
  }

  const sku = v.sku.trim();
  if (!sku) return fail("Bitte eine SKU (Artikelnummer) angeben.");

  const currency = normalizeCurrency(v.currency);
  if (!currency) return fail("Die Währung muss ein 3-Buchstaben-Code sein (z. B. EUR).");

  if (!Number.isInteger(v.priceCents) || v.priceCents < 0) {
    return fail("Bitte einen gültigen Preis angeben (z. B. 12,99).");
  }
  if (
    v.compareAtPriceCents !== null &&
    (!Number.isInteger(v.compareAtPriceCents) || v.compareAtPriceCents < 0)
  ) {
    return fail("Bitte einen gültigen Streichpreis angeben (z. B. 19,99).");
  }
  if (v.compareAtPriceCents !== null && v.compareAtPriceCents <= v.priceCents) {
    return fail("Der Streichpreis muss über dem Verkaufspreis liegen.");
  }

  const vatRate = v.vatRate.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(vatRate) || parseFloat(vatRate) > 100) {
    return fail("Der Steuersatz muss zwischen 0 und 100 liegen (z. B. 19).");
  }

  if (!Number.isInteger(v.inventoryCount) || v.inventoryCount < 0) {
    return fail("Der Bestand darf nicht negativ sein.");
  }
  if (!Number.isInteger(v.sortOrder)) return fail("Die Sortierung muss eine ganze Zahl sein.");

  return {
    error: null,
    values: {
      name,
      slug,
      sku,
      shortDescription: v.shortDescription.trim() || null,
      description: v.description.trim() || null,
      imageUrl: v.imageUrl.trim() || null,
      currency,
      priceCents: v.priceCents,
      compareAtPriceCents: v.compareAtPriceCents,
      vatRate,
      inventoryCount: v.inventoryCount,
      trackInventory: v.trackInventory,
      allowBackorder: v.allowBackorder,
      isActive: v.isActive,
      sortOrder: v.sortOrder,
    },
  };
}

// --------------- Rabattcodes ---------------

export type DiscountFormValues = {
  code: string;
  discountType: string;
  /** Prozentwert (1..100) oder Cent-Betrag — je nach `discountType`. */
  amount: number;
  currency: string;
  minimumOrderCents: number;
  maxRedemptions: number | null;
  /** `<input type="datetime-local">`-Werte, "" = nicht gesetzt. */
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

export type NormalizedDiscount = {
  code: string;
  discountType: ShopDiscountType;
  amount: number;
  currency: string;
  minimumOrderCents: number;
  maxRedemptions: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
};

export function validateDiscount(v: DiscountFormValues): Validated<NormalizedDiscount> {
  const code = v.code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,40}$/.test(code)) {
    return fail("Der Code darf nur Buchstaben, Ziffern, - und _ enthalten (2–40 Zeichen).");
  }

  if (!SHOP_DISCOUNT_TYPES.includes(v.discountType as ShopDiscountType)) {
    return fail("Unbekannter Rabatttyp.");
  }
  const discountType = v.discountType as ShopDiscountType;

  if (!Number.isInteger(v.amount)) return fail("Der Rabattwert muss eine ganze Zahl sein.");
  if (discountType === "percentage" && (v.amount < 1 || v.amount > 100)) {
    return fail("Ein Prozent-Rabatt muss zwischen 1 und 100 liegen.");
  }
  if (discountType === "fixed" && v.amount <= 0) {
    return fail("Ein fester Rabatt muss größer als 0,00 € sein.");
  }

  const currency = normalizeCurrency(v.currency);
  if (!currency) return fail("Die Währung muss ein 3-Buchstaben-Code sein (z. B. EUR).");

  if (!Number.isInteger(v.minimumOrderCents) || v.minimumOrderCents < 0) {
    return fail("Der Mindestbestellwert darf nicht negativ sein.");
  }
  if (
    v.maxRedemptions !== null &&
    (!Number.isInteger(v.maxRedemptions) || v.maxRedemptions < 1)
  ) {
    return fail("Die maximale Einlösungszahl muss mindestens 1 sein.");
  }

  const startsAt = parseDateTimeLocal(v.startsAt);
  const endsAt = parseDateTimeLocal(v.endsAt);
  if (v.startsAt.trim() && !startsAt) return fail("Das Startdatum ist ungültig.");
  if (v.endsAt.trim() && !endsAt) return fail("Das Enddatum ist ungültig.");
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    return fail("Das Enddatum muss nach dem Startdatum liegen.");
  }

  return {
    error: null,
    values: {
      code,
      discountType,
      amount: v.amount,
      currency,
      minimumOrderCents: v.minimumOrderCents,
      maxRedemptions: v.maxRedemptions,
      startsAt,
      endsAt,
      isActive: v.isActive,
    },
  };
}
