import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { shopDiscounts, shopOrderItems, shopOrders, shopProducts } from "@/lib/db/schema";
import type {
  ShopDiscount,
  ShopDiscountCreateInput,
  ShopDiscountUpdateInput,
  ShopOrder,
  ShopOrderStatus,
  ShopOrderWithItems,
  ShopProduct,
  ShopProductCreateInput,
  ShopProductUpdateInput,
} from "./types";

/**
 * Reiner Datenzugriff — KEINE Guards hier drin (wie lib/qr-codes/repository.ts).
 * Autorisierung sitzt im Aufrufer: `requireAdminAccess()` in Server Actions und
 * Admin-Pages, `requireAdminApiAuth()` in `/api/admin/*`.
 *
 * Der einzige öffentliche Pfad ist `listProducts({ activeOnly: true })` /
 * `getProductBySlug` — die liefern nur aktive Produkte.
 */

// --------------- Produkte ---------------

export async function listProducts(
  { activeOnly = false }: { activeOnly?: boolean } = {},
): Promise<ShopProduct[]> {
  return db
    .select()
    .from(shopProducts)
    .where(activeOnly ? eq(shopProducts.isActive, true) : undefined)
    .orderBy(asc(shopProducts.sortOrder), asc(shopProducts.name));
}

/** Öffentlicher Pfad: liefert inaktive Produkte nur mit `includeInactive`. */
export async function getProductBySlug(
  slug: string,
  { includeInactive = false }: { includeInactive?: boolean } = {},
): Promise<ShopProduct | null> {
  const [row] = await db
    .select()
    .from(shopProducts)
    .where(
      includeInactive
        ? eq(shopProducts.slug, slug)
        : and(eq(shopProducts.slug, slug), eq(shopProducts.isActive, true)),
    )
    .limit(1);
  return row ?? null;
}

export async function getProductById(id: number): Promise<ShopProduct | null> {
  const [row] = await db.select().from(shopProducts).where(eq(shopProducts.id, id)).limit(1);
  return row ?? null;
}

/** Mehrere Produkte auf einmal — für den Checkout, der den ganzen Warenkorb prüft. */
export async function getProductsByIds(ids: number[]): Promise<ShopProduct[]> {
  if (ids.length === 0) return [];
  return db.select().from(shopProducts).where(inArray(shopProducts.id, ids));
}

export async function createProduct(input: ShopProductCreateInput): Promise<ShopProduct> {
  const [row] = await db.insert(shopProducts).values(input).returning();
  return row;
}

export async function updateProduct(
  id: number,
  updates: ShopProductUpdateInput,
): Promise<ShopProduct> {
  const [row] = await db
    .update(shopProducts)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(shopProducts.id, id))
    .returning();
  if (!row) throw new Error(`Produkt ${id} nicht gefunden.`);
  return row;
}

export async function deleteProduct(id: number): Promise<void> {
  await db.delete(shopProducts).where(eq(shopProducts.id, id));
}

// --------------- Rabatte ---------------

export async function listDiscounts(): Promise<ShopDiscount[]> {
  return db.select().from(shopDiscounts).orderBy(desc(shopDiscounts.createdAt));
}

/** Codes werden case-insensitiv nachgeschlagen — Kunden tippen "sommer10". */
export async function getDiscountByCode(code: string): Promise<ShopDiscount | null> {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return null;
  const [row] = await db
    .select()
    .from(shopDiscounts)
    .where(eq(sql`lower(${shopDiscounts.code})`, normalized))
    .limit(1);
  return row ?? null;
}

export async function createDiscount(input: ShopDiscountCreateInput): Promise<ShopDiscount> {
  const [row] = await db
    .insert(shopDiscounts)
    .values({ ...input, code: input.code.trim() })
    .returning();
  return row;
}

export async function updateDiscount(
  id: number,
  updates: ShopDiscountUpdateInput,
): Promise<ShopDiscount> {
  const [row] = await db
    .update(shopDiscounts)
    .set({
      ...updates,
      ...(updates.code !== undefined ? { code: updates.code.trim() } : {}),
      updatedAt: new Date(),
    })
    .where(eq(shopDiscounts.id, id))
    .returning();
  if (!row) throw new Error(`Rabattcode ${id} nicht gefunden.`);
  return row;
}

export async function deleteDiscount(id: number): Promise<void> {
  await db.delete(shopDiscounts).where(eq(shopDiscounts.id, id));
}

// --------------- Bestellungen ---------------

export async function listOrders({
  status,
  limit = 50,
  offset = 0,
}: { status?: ShopOrderStatus; limit?: number; offset?: number } = {}): Promise<ShopOrder[]> {
  return db
    .select()
    .from(shopOrders)
    .where(status ? eq(shopOrders.status, status) : undefined)
    .orderBy(desc(shopOrders.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getOrderById(id: number): Promise<ShopOrderWithItems | null> {
  const [row] = await db.select().from(shopOrders).where(eq(shopOrders.id, id)).limit(1);
  return row ? { ...row, items: await getOrderItems(row.id) } : null;
}

export async function getOrderByNumber(orderNumber: string): Promise<ShopOrderWithItems | null> {
  const [row] = await db
    .select()
    .from(shopOrders)
    .where(eq(shopOrders.orderNumber, orderNumber))
    .limit(1);
  return row ? { ...row, items: await getOrderItems(row.id) } : null;
}

async function getOrderItems(orderId: number) {
  return db
    .select()
    .from(shopOrderItems)
    .where(eq(shopOrderItems.orderId, orderId))
    .orderBy(asc(shopOrderItems.id));
}

export async function updateOrderStatus(
  id: number,
  status: ShopOrderStatus,
): Promise<ShopOrder> {
  const [row] = await db
    .update(shopOrders)
    .set({ status, updatedAt: new Date() })
    .where(eq(shopOrders.id, id))
    .returning();
  if (!row) throw new Error(`Bestellung ${id} nicht gefunden.`);
  return row;
}
