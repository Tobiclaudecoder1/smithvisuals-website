import Stripe from "stripe";
import { getStripeConfig } from "./stripe-store";

let stripeInstance: Stripe | null = null;
let lastSecretKey = "";

export async function getStripeInstance(): Promise<Stripe> {
  const config = await getStripeConfig();

  if (!config.secretKey) {
    throw new Error("Stripe Secret Key ist nicht konfiguriert.");
  }

  if (stripeInstance && lastSecretKey === config.secretKey) {
    return stripeInstance;
  }

  lastSecretKey = config.secretKey;
  stripeInstance = new Stripe(config.secretKey, {
    apiVersion: "2026-03-25.dahlia",
  });

  return stripeInstance;
}

export async function createCheckoutSession({
  lineItems,
  successUrl,
  cancelUrl,
  metadata,
  discounts,
}: {
  lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
  discounts?: Stripe.Checkout.SessionCreateParams.Discount[];
}): Promise<Stripe.Checkout.Session> {
  const stripe = await getStripeInstance();

  return stripe.checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata,
    ...(discounts ? { discounts } : {}),
  });
}
