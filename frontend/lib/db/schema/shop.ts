// Shop-Tabellen — Grundlage für ein späteres E-Commerce-Feature.
//
// ABSICHTLICH OHNE UI: Es gibt (noch) keine Shop-Seiten und keinen Admin-Bereich
// dafür. Diese Tabellen, `lib/payments/*` und `app/api/webhooks/stripe/route.ts`
// werden bewusst vorgehalten — sie sind NICHT kaputt und NICHT vergessen.
// Wer hier landet, weil "der Shop nicht geht": der Shop existiert noch nicht.
import { pgTable, pgSequence, bigint, text, integer, numeric, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/** Backs the human-readable shop_orders.order_number default ("SO-001000", …). */
export const shopOrderNumberSeq = pgSequence("shop_order_number_seq", { startWith: 1000 });

export const shopProducts = pgTable("shop_products", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  slug: text("slug").notNull().unique(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  shortDescription: text("short_description"),
  description: text("description"),
  imageUrl: text("image_url"),
  currency: text("currency").notNull().default("EUR"),
  priceCents: integer("price_cents").notNull(),
  compareAtPriceCents: integer("compare_at_price_cents"),
  vatRate: numeric("vat_rate", { precision: 5, scale: 2 }).notNull().default("19.00"),
  inventoryCount: integer("inventory_count").notNull().default(0),
  trackInventory: boolean("track_inventory").notNull().default(true),
  allowBackorder: boolean("allow_backorder").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shopDiscounts = pgTable("shop_discounts", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  code: text("code").notNull().unique(),
  discountType: text("discount_type").notNull(), // percentage | fixed
  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("EUR"),
  minimumOrderCents: integer("minimum_order_cents").notNull().default(0),
  maxRedemptions: integer("max_redemptions"),
  redeemedCount: integer("redeemed_count").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shopOrders = pgTable("shop_orders", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  orderNumber: text("order_number").notNull().unique().default(sql`('SO-'::text || to_char(nextval('public.shop_order_number_seq'::regclass), 'FM000000'::text))`),
  email: text("email").notNull(),
  customerName: text("customer_name"),
  currency: text("currency").notNull().default("EUR"),
  status: text("status").notNull().default("pending"), // pending | paid | fulfilled | cancelled | refunded
  paymentProvider: text("payment_provider").notNull().default("stripe"),
  paymentReference: text("payment_reference"),
  discountCode: text("discount_code"),
  subtotalCents: integer("subtotal_cents").notNull(),
  discountCents: integer("discount_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  billingAddress: jsonb("billing_address").notNull().default({}),
  shippingAddress: jsonb("shipping_address").notNull().default({}),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shopOrderItems = pgTable("shop_order_items", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  orderId: bigint("order_id", { mode: "number" })
    .notNull()
    .references(() => shopOrders.id, { onDelete: "cascade" }),
  productId: bigint("product_id", { mode: "number" }).references(() => shopProducts.id, {
    onDelete: "set null",
  }),
  productName: text("product_name").notNull(),
  productSku: text("product_sku"),
  unitPriceCents: integer("unit_price_cents").notNull(),
  quantity: integer("quantity").notNull(),
  totalPriceCents: integer("total_price_cents").notNull(),
  metadata: jsonb("metadata").notNull().default({}),
});
