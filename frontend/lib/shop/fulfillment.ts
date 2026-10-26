// Was nach der Zahlung passiert: Bestellung auf `paid`, Lager abbuchen,
// Rabattcode als eingelöst zählen. Aufgerufen wird das ausschließlich vom
// Stripe-Webhook — `createCheckout()` tut nichts davon, weil dort die Zahlung
// noch offen ist.
//
// IDEMPOTENZ ist hier keine Kür: Stripe stellt Events mehrfach zu. Jeder
// Statuswechsel läuft deshalb als bedingtes UPDATE (`WHERE status = 'pending'`)
// mit `RETURNING`. Die zweite Zustellung trifft auf 0 Zeilen und bucht weder
// Lager noch Rabatt ein zweites Mal. Bei zwei gleichzeitigen Zustellungen
// sperrt Postgres die Zeile, die zweite sieht `paid` — gleiches Ergebnis.
//
// Guards: keine. Autorisierung ist die HMAC-Signatur im Webhook-Handler; hier
// gibt es keine Session und keinen Aufruf von außen.
import { db } from "@/lib/db/client";
import { shopDiscounts, shopOrders } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";

/** `applied` = dieser Aufruf hat gebucht, `already` = war schon durch, `unknown` = Bestellnummer gibt es nicht. */
export type FulfillmentOutcome = "applied" | "already" | "unknown";

async function orderExists(orderNumber: string): Promise<boolean> {
  const [row] = await db
    .select({ id: shopOrders.id })
    .from(shopOrders)
    .where(eq(shopOrders.orderNumber, orderNumber))
    .limit(1);
  return Boolean(row);
}

/**
 * Bestellung auf `paid` setzen und die Folgebuchungen ausführen.
 * Alles in einer Transaktion — eine bezahlte Bestellung ohne Lagerabbuchung
 * (oder umgekehrt) darf es nicht geben.
 */
export async function markOrderPaid(
  orderNumber: string,
  paymentReference: string | null,
): Promise<FulfillmentOutcome> {
  const outcome = await db.transaction(async (tx) => {
    const claimed = await tx
      .update(shopOrders)
      .set({ status: "paid", paymentReference })
      .where(and(eq(shopOrders.orderNumber, orderNumber), eq(shopOrders.status, "pending")))
      .returning({ id: shopOrders.id, discountCode: shopOrders.discountCode });

    const order = claimed[0];
    if (!order) return null;

    // Lager abbuchen: eine Anweisung für alle Positionen, gruppiert, damit
    // dieselbe Produkt-ID in zwei Positionen nicht doppelt zählt. `GREATEST`
    // hält den Bestand bei 0 — ein negativer Zähler wäre im Admin nur verwirrend.
    //
    // Abgebucht wird erst bei bezahlt, nicht beim Checkout. Zwischen
    // Warenkorb und Zahlung kann derselbe letzte Artikel zweimal verkauft
    // werden. Wenn das stört, gehört ein reservierendes
    // `UPDATE … SET inventory_count = inventory_count - $1
    //  WHERE id = $2 AND inventory_count >= $1` in die Checkout-Transaktion —
    // plus Rückbuchung bei `checkout.session.expired` und `cancelled`.
    await tx.execute(sql`
      UPDATE shop_products AS p
         SET inventory_count = GREATEST(0, p.inventory_count - i.qty)
        FROM (
              SELECT product_id, SUM(quantity) AS qty
                FROM shop_order_items
               WHERE order_id = ${order.id}
                 AND product_id IS NOT NULL
            GROUP BY product_id
             ) AS i
       WHERE p.id = i.product_id
         AND p.track_inventory
    `);

    // Rabattcode einlösen. Ohne diesen Schritt greift `max_redemptions` nie,
    // weil `redeemed_count` sonst dauerhaft 0 bleibt.
    if (order.discountCode) {
      await tx
        .update(shopDiscounts)
        .set({ redeemedCount: sql`${shopDiscounts.redeemedCount} + 1` })
        .where(eq(shopDiscounts.code, order.discountCode));
    }

    return "applied" as const;
  });

  if (outcome) return outcome;
  return (await orderExists(orderNumber)) ? "already" : "unknown";
}

/**
 * Abgelaufene oder abgebrochene Checkout-Session → Bestellung stornieren.
 * Nur aus `pending` heraus, damit ein spät zugestelltes `expired`-Event eine
 * bereits bezahlte Bestellung nicht kaputtmacht.
 */
export async function cancelPendingOrder(orderNumber: string): Promise<FulfillmentOutcome> {
  const cancelled = await db
    .update(shopOrders)
    .set({ status: "cancelled" })
    .where(and(eq(shopOrders.orderNumber, orderNumber), eq(shopOrders.status, "pending")))
    .returning({ id: shopOrders.id });

  if (cancelled[0]) return "applied";
  return (await orderExists(orderNumber)) ? "already" : "unknown";
}
