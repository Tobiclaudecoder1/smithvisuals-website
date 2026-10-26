// ---------------------------------------------------------------------------
// Selbstcheck für die Zahlungs-Nachbuchung (lib/shop/fulfillment.ts).
//
//   npx tsx lib/shop/__check-fulfillment.ts
//
// Prüft genau das, was bei einer Stripe-Mehrfachzustellung still kaputtgeht:
//   a) bezahlt → Status, Lagerabbuchung (über beide Positionen summiert) und
//      Rabatt-Einlösung passieren genau einmal,
//   b) derselbe Aufruf ein zweites Mal bucht NICHTS nach (`already`),
//   c) `track_inventory = false` bleibt unangetastet, Bestand wird nie negativ,
//   d) `cancelPendingOrder` greift nur aus `pending` heraus,
//   e) unbekannte Bestellnummer → `unknown`, kein Absturz.
//
// Läuft gegen die Dev-DB mit eigenen zz-check-Zeilen und räumt im `finally`
// wieder auf.
//
// Kein Test-Framework, ein Assert-Skript reicht.
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "../../scripts/load-env";

loadProjectEnv();

const TAG = "zz-check-fulfillment";

async function main() {
  const { db } = await import("../db/client");
  const { eq, inArray } = await import("drizzle-orm");
  const { shopProducts, shopDiscounts, shopOrders, shopOrderItems } = await import(
    "../db/schema/shop"
  );
  const { markOrderPaid, cancelPendingOrder } = await import("./fulfillment");

  const productIds: number[] = [];
  const orderIds: number[] = [];
  let discountId: number | null = null;

  try {
    // --- Aufbau ------------------------------------------------------------
    const [tracked] = await db
      .insert(shopProducts)
      .values({
        slug: `${TAG}-tracked`,
        sku: `${TAG}-TRACKED`,
        name: "Check: mit Bestandsführung",
        priceCents: 1000,
        inventoryCount: 5,
        trackInventory: true,
      })
      .returning();
    const [untracked] = await db
      .insert(shopProducts)
      .values({
        slug: `${TAG}-untracked`,
        sku: `${TAG}-UNTRACKED`,
        name: "Check: ohne Bestandsführung",
        priceCents: 1000,
        inventoryCount: 7,
        trackInventory: false,
      })
      .returning();
    const [scarce] = await db
      .insert(shopProducts)
      .values({
        slug: `${TAG}-scarce`,
        sku: `${TAG}-SCARCE`,
        name: "Check: knapper Bestand",
        priceCents: 1000,
        inventoryCount: 1,
        trackInventory: true,
        allowBackorder: true,
      })
      .returning();
    productIds.push(tracked.id, untracked.id, scarce.id);

    const [discount] = await db
      .insert(shopDiscounts)
      .values({
        code: `${TAG.toUpperCase()}-10`,
        discountType: "percentage",
        amount: 10,
        maxRedemptions: 1,
      })
      .returning();
    discountId = discount.id;

    async function makeOrder(
      items: Array<{ productId: number; quantity: number }>,
      withDiscount: boolean,
    ) {
      const [order] = await db
        .insert(shopOrders)
        .values({
          email: `${TAG}@example.invalid`,
          status: "pending",
          discountCode: withDiscount ? discount.code : null,
          subtotalCents: 1000,
          discountCents: 0,
          totalCents: 1000,
        })
        .returning();
      orderIds.push(order.id);
      await db.insert(shopOrderItems).values(
        items.map((i) => ({
          orderId: order.id,
          productId: i.productId,
          productName: "Check",
          unitPriceCents: 1000,
          quantity: i.quantity,
          totalPriceCents: 1000 * i.quantity,
        })),
      );
      return order;
    }

    const readProduct = async (id: number) =>
      (await db.select().from(shopProducts).where(eq(shopProducts.id, id)))[0];
    const readOrder = async (id: number) =>
      (await db.select().from(shopOrders).where(eq(shopOrders.id, id)))[0];
    const readDiscount = async () =>
      (await db.select().from(shopDiscounts).where(eq(shopDiscounts.id, discount.id)))[0];

    // --- (a) Erstzustellung bucht ------------------------------------------
    // Zwei Positionen mit DERSELBEN Produkt-ID: 1 + 2 müssen als 3 abgebucht
    // werden, nicht zweimal einzeln überschrieben.
    const paidOrder = await makeOrder(
      [
        { productId: tracked.id, quantity: 1 },
        { productId: tracked.id, quantity: 2 },
        { productId: untracked.id, quantity: 4 },
      ],
      true,
    );

    assert.equal(await markOrderPaid(paidOrder.orderNumber, "pi_check"), "applied");
    assert.equal((await readOrder(paidOrder.id)).status, "paid", "Status nicht auf paid");
    assert.equal(
      (await readOrder(paidOrder.id)).paymentReference,
      "pi_check",
      "payment_reference nicht gesetzt",
    );
    assert.equal(
      (await readProduct(tracked.id)).inventoryCount,
      2,
      "Positionen mit gleicher Produkt-ID wurden nicht summiert (5 - 3 = 2 erwartet)",
    );
    assert.equal(
      (await readProduct(untracked.id)).inventoryCount,
      7,
      "Produkt ohne Bestandsführung wurde abgebucht",
    );
    assert.equal((await readDiscount()).redeemedCount, 1, "Rabatt nicht eingelöst");

    // --- (b) Zweitzustellung bucht NICHT nach ------------------------------
    assert.equal(await markOrderPaid(paidOrder.orderNumber, "pi_check"), "already");
    assert.equal(
      (await readProduct(tracked.id)).inventoryCount,
      2,
      "Lager wurde bei der zweiten Zustellung erneut abgebucht",
    );
    assert.equal(
      (await readDiscount()).redeemedCount,
      1,
      "Rabatt wurde bei der zweiten Zustellung erneut eingelöst",
    );

    // --- (c) Bestand wird nie negativ --------------------------------------
    const scarceOrder = await makeOrder([{ productId: scarce.id, quantity: 5 }], false);
    assert.equal(await markOrderPaid(scarceOrder.orderNumber, null), "applied");
    assert.equal(
      (await readProduct(scarce.id)).inventoryCount,
      0,
      "Bestand wurde negativ statt bei 0 zu bleiben",
    );

    // --- (d) Stornierung nur aus pending -----------------------------------
    const openOrder = await makeOrder([{ productId: tracked.id, quantity: 1 }], false);
    assert.equal(await cancelPendingOrder(openOrder.orderNumber), "applied");
    assert.equal((await readOrder(openOrder.id)).status, "cancelled");
    assert.equal(await cancelPendingOrder(openOrder.orderNumber), "already");
    assert.equal(
      (await readProduct(tracked.id)).inventoryCount,
      2,
      "Stornierung hat Lager angefasst",
    );
    // Bereits bezahlte Bestellung darf ein spätes expired-Event nicht kippen.
    assert.equal(await cancelPendingOrder(paidOrder.orderNumber), "already");
    assert.equal((await readOrder(paidOrder.id)).status, "paid", "paid wurde zu cancelled");

    // --- (e) Unbekannte Bestellnummer --------------------------------------
    assert.equal(await markOrderPaid("SO-000000-gibt-es-nicht", null), "unknown");
    assert.equal(await cancelPendingOrder("SO-000000-gibt-es-nicht"), "unknown");

    console.log("lib/shop/fulfillment: alle Checks bestanden ✓");
  } finally {
    if (orderIds.length) {
      // shop_order_items hängt per ON DELETE CASCADE dran.
      await db.delete(shopOrders).where(inArray(shopOrders.id, orderIds));
    }
    if (discountId !== null) {
      await db.delete(shopDiscounts).where(eq(shopDiscounts.id, discountId));
    }
    if (productIds.length) {
      await db.delete(shopProducts).where(inArray(shopProducts.id, productIds));
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
