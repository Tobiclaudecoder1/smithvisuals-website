import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getOrderByNumber } from "@/lib/shop/repository";
import { SHOP_ORDER_STATUS_LABELS, type ShopOrderStatus } from "@/lib/shop/types";
import { SuccessBootstrap } from "@/components/shop/cart-client";

export const metadata: Metadata = {
  title: "Bestellung eingegangen",
  robots: { index: false, follow: false },
};

/** `shop_orders.order_number` ist "SO-" + 6-stellige Sequence. */
const ORDER_NUMBER_RE = /^SO-\d{6}$/;

export default async function ShopSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const config = await getModuleConfig();
  if (!config.shop) notFound();

  const { order } = await searchParams;
  const orderNumber =
    typeof order === "string" && ORDER_NUMBER_RE.test(order) ? order : null;

  // ACHTUNG: Die Bestellnummer läuft fortlaufend hoch und ist damit erratbar.
  // Diese Seite hat KEINE Authentifizierung, also darf sie außer Nummer und
  // Status nichts zeigen — keine E-Mail, keinen Namen, keine Adresse, keine
  // Positionen und keine Beträge. Wer hier ein Feld ergänzt, veröffentlicht es
  // für jeden, der bis 999999 zählen kann.
  const found = orderNumber ? await getOrderByNumber(orderNumber) : null;
  const status = found ? (found.status as ShopOrderStatus) : null;

  return (
    <div className="bg-background">
      <SuccessBootstrap hasOrder={orderNumber !== null} />

      <section className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-xl border border-border bg-card p-8 text-center sm:p-10">
          <CheckCircle2 className="mx-auto size-10 text-accent-ink" aria-hidden />
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-primary">
            Danke für deine Bestellung
          </h1>
          <p className="mt-4 leading-relaxed text-foreground/75">
            Die Bestätigung geht per E-Mail an die im Bezahlvorgang angegebene Adresse.
          </p>

          {found && status ? (
            <dl className="mx-auto mt-8 grid max-w-sm gap-3 border-t border-border pt-8 text-left text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-foreground/70">Bestellnummer</dt>
                <dd className="font-mono font-semibold text-primary">{found.orderNumber}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-foreground/70">Status</dt>
                <dd className="font-semibold text-primary">
                  {SHOP_ORDER_STATUS_LABELS[status] ?? status}
                </dd>
              </div>
            </dl>
          ) : orderNumber ? (
            <p className="mt-8 border-t border-border pt-8 text-sm text-foreground/60">
              Zu der Bestellnummer {orderNumber} liegt uns nichts vor.
            </p>
          ) : null}

          <Button asChild variant="outline" className="mt-8">
            <Link href="/shop">Zurück zum Shop</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
