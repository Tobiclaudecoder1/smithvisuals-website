// Gemeinsame Formen zwischen `/api/public/shop/*` und der Shop-Oberfläche.
//
// Absichtlich NICHT `ShopProduct` aus lib/shop/types.ts nach außen geben: die
// Zeile enthält interne Felder (metadata, sortOrder, vatRate, Zeitstempel,
// Bestandsflags), die öffentlich nichts zu suchen haben. Die Projektion hier
// ist der öffentliche Vertrag — und `toPublicProduct` die einzige Stelle, an
// der die „Ausverkauft"-Regel steht.
//
// Nur `import type` aus lib/ — die Datei bleibt damit client-bundle-tauglich.
import type { ShopProduct } from "@/lib/shop/types";

/** Spiegelt `MAX_QUANTITY_PER_ITEM` / `MAX_DISTINCT_ITEMS` aus lib/shop/checkout.ts. */
export const MAX_QUANTITY = 99;
export const MAX_ITEMS = 50;

export type PublicProduct = {
  id: number;
  slug: string;
  name: string;
  shortDescription: string | null;
  imageUrl: string | null;
  currency: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  /** trackInventory && !allowBackorder && inventoryCount <= 0 */
  soldOut: boolean;
  /** Obergrenze für die Mengenwahl (Bestand bzw. MAX_QUANTITY). */
  maxQuantity: number;
};

/** Was im localStorage liegt — NIEMALS Preise. */
export type CartItem = { productId: number; quantity: number };

export function toPublicProduct(product: ShopProduct): PublicProduct {
  const limited = product.trackInventory && !product.allowBackorder;
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    shortDescription: product.shortDescription,
    imageUrl: product.imageUrl,
    currency: product.currency,
    priceCents: product.priceCents,
    compareAtPriceCents: product.compareAtPriceCents,
    soldOut: limited && product.inventoryCount <= 0,
    maxQuantity: limited
      ? Math.min(Math.max(product.inventoryCount, 1), MAX_QUANTITY)
      : MAX_QUANTITY,
  };
}
