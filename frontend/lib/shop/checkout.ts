// Warenkorb → Bestellung → Stripe-Checkout-Session.
//
// TRUST BOUNDARY: Vom Client kommen ausschließlich `productId` und `quantity`.
// Preise, Währung und Verfügbarkeit werden IMMER hier aus der DB geholt — ein
// vom Client mitgeschickter Preis würde den Shop verschenken.
//
// Guards: kein `requireAdminAccess()` — das ist der Kundenpfad. Der Aufrufer
// (Route-Handler / Server Action) validiert nur Rate-Limit und Herkunft.
import { db } from "@/lib/db/client";
import { shopOrderItems, shopOrders } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getStripeInstance } from "@/lib/payments/stripe-server";
import { getStripeConfig } from "@/lib/payments/stripe-store";
import { computeOrderTotals, type PricingItem } from "./pricing";
import { getDiscountByCode, getProductsByIds } from "./repository";

export const MAX_QUANTITY_PER_ITEM = 99;
const MAX_DISTINCT_ITEMS = 50;

export type CheckoutItemInput = { productId: number; quantity: number };

export type CheckoutInput = {
  items: CheckoutItemInput[];
  email: string;
  customerName?: string | null;
  discountCode?: string | null;
  successUrl: string;
  cancelUrl: string;
};

export type CheckoutResult = { url: string; orderNumber: string } | { error: string };

export async function createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
  // 1. Stripe zuerst prüfen — sonst legen wir eine Bestellung an, die nie
  //    bezahlt werden kann.
  const config = await getStripeConfig();
  if (!config.enabled || !config.secretKey) {
    return { error: "Die Bezahlung ist derzeit nicht verfügbar (Stripe ist nicht konfiguriert)." };
  }
  const currency = (config.currency || "EUR").toUpperCase();

  const email = input.email?.trim().toLowerCase() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Bitte eine gültige E-Mail-Adresse angeben." };
  }
  if (!input.successUrl || !input.cancelUrl) {
    return { error: "Erfolgs- und Abbruch-URL fehlen." };
  }

  // 2. Warenkorb normalisieren. Doppelte Produkt-IDs werden addiert, sonst
  //    ließe sich die Bestandsprüfung mit zwei halben Positionen umgehen.
  const wanted = new Map<number, number>();
  for (const raw of input.items ?? []) {
    const productId = Number(raw?.productId);
    const quantity = Number(raw?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) {
      return { error: "Ungültige Produkt-ID im Warenkorb." };
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY_PER_ITEM) {
      return { error: `Die Menge muss zwischen 1 und ${MAX_QUANTITY_PER_ITEM} liegen.` };
    }
    const total = (wanted.get(productId) ?? 0) + quantity;
    if (total > MAX_QUANTITY_PER_ITEM) {
      return { error: `Die Menge muss zwischen 1 und ${MAX_QUANTITY_PER_ITEM} liegen.` };
    }
    wanted.set(productId, total);
  }
  if (wanted.size === 0) return { error: "Der Warenkorb ist leer." };
  if (wanted.size > MAX_DISTINCT_ITEMS) {
    return { error: `Es sind höchstens ${MAX_DISTINCT_ITEMS} verschiedene Positionen möglich.` };
  }

  // 3. Preise und Verfügbarkeit aus der DB.
  const products = await getProductsByIds([...wanted.keys()]);
  const byId = new Map(products.map((p) => [p.id, p]));

  const pricingItems: PricingItem[] = [];
  for (const [productId, quantity] of wanted) {
    const product = byId.get(productId);
    if (!product || !product.isActive) {
      return { error: "Ein Produkt im Warenkorb ist nicht mehr verfügbar." };
    }
    if (product.currency.toUpperCase() !== currency) {
      return { error: `„${product.name}" wird nicht in ${currency} verkauft.` };
    }
    if (product.trackInventory && !product.allowBackorder && product.inventoryCount < quantity) {
      return {
        error:
          product.inventoryCount <= 0
            ? `„${product.name}" ist ausverkauft.`
            : `Von „${product.name}" sind nur noch ${product.inventoryCount} Stück verfügbar.`,
      };
    }
    pricingItems.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      unitPriceCents: product.priceCents,
      quantity,
    });
  }

  // 4. Rabatt.
  const code = input.discountCode?.trim() ?? "";
  const discount = code ? await getDiscountByCode(code) : null;
  if (code && !discount) return { error: `Der Rabattcode „${code}" ist unbekannt.` };

  const totals = computeOrderTotals(pricingItems, discount, currency);
  if (totals.discountError) return { error: totals.discountError };
  if (totals.totalCents <= 0) {
    return { error: "Der Bestellwert muss größer als 0 sein." };
  }

  // 5. Bestellung + Positionen in einer Transaktion. `order_number` kommt aus
  //    dem DB-Default und wird zurückgelesen — der Webhook hängt daran.
  const order = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(shopOrders)
      .values({
        email,
        customerName: input.customerName?.trim() || null,
        currency,
        status: "pending",
        discountCode: discount && totals.discountCents > 0 ? discount.code : null,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        totalCents: totals.totalCents,
      })
      .returning();

    await tx.insert(shopOrderItems).values(
      totals.lineItems.map((line) => ({
        orderId: created.id,
        productId: line.productId,
        productName: line.name,
        productSku: line.sku,
        unitPriceCents: line.unitPriceCents,
        quantity: line.quantity,
        totalPriceCents: line.totalPriceCents,
      })),
    );

    return created;
  });

  // 6. Stripe-Session. Schlägt sie fehl, wird die Bestellung storniert statt
  //    als ewig offene Leiche liegen zu bleiben.
  try {
    const stripe = await getStripeInstance();
    const stripeCurrency = currency.toLowerCase();

    // Rabatt als Einmal-Coupon: Stripe kennt keine negativen Positionen, und so
    // bleiben die Positionen im Checkout einzeln sichtbar.
    const discounts =
      totals.discountCents > 0
        ? [
            {
              coupon: (
                await stripe.coupons.create({
                  amount_off: totals.discountCents,
                  currency: stripeCurrency,
                  duration: "once",
                  name: discount ? `Rabatt ${discount.code}` : "Rabatt",
                })
              ).id,
            },
          ]
        : undefined;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,
      line_items: totals.lineItems.map((line) => ({
        quantity: line.quantity,
        price_data: {
          currency: stripeCurrency,
          unit_amount: line.unitPriceCents,
          product_data: { name: line.name },
        },
      })),
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: { orderNumber: order.orderNumber },
      ...(discounts ? { discounts } : {}),
    });

    if (!session.url) throw new Error("Stripe lieferte keine Checkout-URL.");
    return { url: session.url, orderNumber: order.orderNumber };
  } catch (error) {
    console.error("[shop-checkout] Stripe-Session fehlgeschlagen", error);
    await db
      .update(shopOrders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(shopOrders.id, order.id));
    return { error: "Die Bezahlung konnte nicht gestartet werden. Bitte später erneut versuchen." };
  }
}
