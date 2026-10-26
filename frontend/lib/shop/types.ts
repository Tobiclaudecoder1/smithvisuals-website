// Zeilen- und Eingabetypen für den Shop.
//
// Die Zeilentypen werden aus `lib/db/schema/shop.ts` abgeleitet statt von Hand
// dupliziert — das Schema ist die Single Source of Truth, ein zweiter
// handgeschriebener Typ läuft ihm nur hinterher.
// Keine snake_case-Mapper wie in lib/qr-codes/types.ts — die gab es
// dort nur, um bestehende Supabase-Konsumenten nicht anzufassen. Der Shop hat
// noch keine, also bleibt es bei Drizzles camelCase.
import type {
  shopProducts,
  shopDiscounts,
  shopOrders,
  shopOrderItems,
} from "@/lib/db/schema";

/** Alle Geldbeträge sind Cent-Integer (nie Float, nie "12,99"). */
export type ShopProduct = typeof shopProducts.$inferSelect;
export type ShopDiscount = typeof shopDiscounts.$inferSelect;
export type ShopOrder = typeof shopOrders.$inferSelect;
export type ShopOrderItem = typeof shopOrderItems.$inferSelect;

export type ShopOrderWithItems = ShopOrder & { items: ShopOrderItem[] };

export const SHOP_ORDER_STATUSES = [
  "pending",
  "paid",
  "fulfilled",
  "cancelled",
  "refunded",
] as const;
export type ShopOrderStatus = (typeof SHOP_ORDER_STATUSES)[number];

export const SHOP_ORDER_STATUS_LABELS: Record<ShopOrderStatus, string> = {
  pending: "Offen",
  paid: "Bezahlt",
  fulfilled: "Versendet",
  cancelled: "Storniert",
  refunded: "Erstattet",
};

export const SHOP_DISCOUNT_TYPES = ["percentage", "fixed"] as const;
export type ShopDiscountType = (typeof SHOP_DISCOUNT_TYPES)[number];

export const SHOP_DISCOUNT_TYPE_LABELS: Record<ShopDiscountType, string> = {
  percentage: "Prozent",
  fixed: "Fester Betrag",
};

/** Felder, die beim Anlegen gesetzt werden dürfen (id/Zeitstempel macht die DB). */
export type ShopProductCreateInput = Omit<
  typeof shopProducts.$inferInsert,
  "id" | "createdAt" | "updatedAt"
>;
export type ShopProductUpdateInput = Partial<ShopProductCreateInput>;

export type ShopDiscountCreateInput = Omit<
  typeof shopDiscounts.$inferInsert,
  "id" | "createdAt" | "updatedAt" | "redeemedCount"
>;
export type ShopDiscountUpdateInput = Partial<ShopDiscountCreateInput>;
