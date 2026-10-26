// Stripe-Webhook für Shop-Bestellungen.
//
// Die Buchungslogik (Status, Lager, Rabatt-Einlösung) steht bewusst NICHT hier,
// sondern in `lib/shop/fulfillment.ts` — inklusive der Idempotenz, die dieser
// Endpunkt braucht, weil Stripe Events mehrfach zustellt.
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripeInstance } from "@/lib/payments/stripe-server";
import { getStripeConfig } from "@/lib/payments/stripe-store";
import { cancelPendingOrder, markOrderPaid } from "@/lib/shop/fulfillment";
import { db } from "@/lib/db/client";
import { shopOrders } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const config = await getStripeConfig();

    if (!config.webhookSecret) {
      return NextResponse.json(
        { error: "Webhook-Secret ist nicht konfiguriert." },
        { status: 500 },
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json(
        { error: "Stripe-Signatur fehlt." },
        { status: 400 },
      );
    }

    const stripe = await getStripeInstance();
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        config.webhookSecret,
      );
    } catch {
      return NextResponse.json(
        { error: "Ungültige Webhook-Signatur." },
        { status: 400 },
      );
    }

    // Authorization: Stripe's HMAC signature above IS the auth for this route.
    // The legacy code used the service-role client (RLS bypassed) for the same
    // reason — there is no end user session here.
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderNumber = session.metadata?.orderNumber;

        if (orderNumber) {
          const paymentIntent =
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null);

          const outcome = await markOrderPaid(orderNumber, paymentIntent);
          if (outcome === "unknown") {
            // Kein 4xx: Stripe würde sonst ewig neu zustellen. Die Bestellung
            // existiert nicht — das ist ein Datenproblem, kein Zustellfehler.
            console.warn(`[stripe-webhook] unbekannte Bestellnummer ${orderNumber}`);
          }
        }
        break;
      }

      // Bezahlt wurde nie → die Bestellung bliebe sonst ewig `pending` und
      // taucht im Admin als offene Leiche auf.
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderNumber = session.metadata?.orderNumber;
        if (orderNumber) await cancelPendingOrder(orderNumber);
        break;
      }

      // Erstattung bucht das Lager NICHT zurück und macht die
      // Rabatt-Einlösung nicht rückgängig. Eine Rücksendung ist nicht
      // automatisch wieder verkäufliche Ware — den Bestand korrigiert der
      // Admin unter /admin/shop.
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;

        if (paymentIntentId) {
          await db
            .update(shopOrders)
            .set({ status: "refunded", updatedAt: new Date() })
            .where(eq(shopOrders.paymentReference, paymentIntentId));
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[stripe-webhook] handling event failed", error);
    return NextResponse.json(
      { error: "Interner Fehler." },
      { status: 500 },
    );
  }
}
