import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import * as input from "@/lib/security/input";
import { createCheckout, MAX_QUANTITY_PER_ITEM, type CheckoutItemInput } from "@/lib/shop/checkout";
import { MAX_ITEMS } from "@/components/shop/types";
import { resolveSiteUrlOrNull } from "@/lib/site-url";

/**
 * TRUST BOUNDARY. Vom Client kommen ausschließlich `productId` und `quantity`
 * — Preise, Währung und Verfügbarkeit holt `createCheckout()` aus der DB. Ein
 * mitgeschickter Preis würde hier ohnehin ignoriert; er wird gar nicht erst
 * gelesen.
 */
type CheckoutBody = {
  items?: unknown;
  email?: unknown;
  customerName?: unknown;
  discountCode?: unknown;
};

/**
 * Absolute URLs für Stripe. Konfigurierte Basis zuerst — der Host-Header kommt
 * vom Aufrufer, taugt also nur als Fallback für die lokale Entwicklung.
 */
async function baseUrl(request: Request): Promise<string> {
  const configured = await resolveSiteUrlOrNull();
  if (configured) return configured;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  const config = await getModuleConfig();
  if (!config.shop) {
    return NextResponse.json({ error: "Shop-Modul ist deaktiviert." }, { status: 404 });
  }

  const parsed = await input.readJsonBody<CheckoutBody>(request);
  if (!parsed.ok) return parsed.response;
  const payload = parsed.body ?? {};

  let email: string;
  let customerName: string | null;
  let discountCode: string | null;
  try {
    email = input.email(payload.email);
    customerName = input.text(payload.customerName, "customerName", { max: 120 });
    discountCode = input.text(payload.discountCode, "discountCode", { max: 64 });
  } catch (error) {
    const response = input.invalidInputResponse(error);
    if (response) return response;
    throw error;
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return NextResponse.json({ error: "Der Warenkorb ist leer." }, { status: 400 });
  }
  if (payload.items.length > MAX_ITEMS) {
    return NextResponse.json(
      { error: `Es sind höchstens ${MAX_ITEMS} verschiedene Positionen möglich.` },
      { status: 400 },
    );
  }

  const items: CheckoutItemInput[] = [];
  for (const raw of payload.items) {
    const productId = Number((raw as CheckoutItemInput)?.productId);
    const quantity = Number((raw as CheckoutItemInput)?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Ungültige Produkt-ID im Warenkorb." }, { status: 400 });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY_PER_ITEM) {
      return NextResponse.json(
        { error: `Die Menge muss zwischen 1 und ${MAX_QUANTITY_PER_ITEM} liegen.` },
        { status: 400 },
      );
    }
    items.push({ productId, quantity });
  }

  // Jede Anfrage legt eine Bestellzeile an und erzeugt eine Stripe-Session.
  // Das knappe, nicht rotierbare Ziel ist die Adresse, an die die Bestätigung
  // geht — deshalb ist sie das `subject`.
  const limited = await rateLimitGuard({
    route: "public/shop/checkout",
    maxAttempts: 10,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
    headers: request.headers,
    subject: `email:${email}`,
  });
  if (limited) return limited;

  const base = await baseUrl(request);

  try {
    const result = await createCheckout({
      items,
      email,
      customerName,
      discountCode,
      successUrl: `${base}/shop/success`,
      cancelUrl: `${base}/shop/cart`,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    // `orderNumber` gehört dem Besteller, der ihn gerade erzeugt hat — der
    // Client legt ihn für die Danke-Seite ab (siehe components/shop/cart-client.tsx).
    return NextResponse.json({ url: result.url, orderNumber: result.orderNumber });
  } catch (err: unknown) {
    console.error("[public/shop/checkout] checkout failed:", err);
    return NextResponse.json(
      { error: "Der Bezahlvorgang konnte nicht gestartet werden." },
      { status: 500 },
    );
  }
}
