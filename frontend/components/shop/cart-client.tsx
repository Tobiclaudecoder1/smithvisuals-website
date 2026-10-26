"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearCart, readCart, removeFromCart, setQuantity, useCart } from "./cart";
import { formatCents } from "@/lib/money";
import QuantityPicker from "./quantity-picker";
import type { PublicProduct } from "./types";

/** Übergabe der Bestellnummer an /shop/success, siehe `SuccessBootstrap`. */
const ORDER_KEY = "shop-last-order";

/**
 * Warenkorb. Der localStorage liefert nur `{ productId, quantity }`; jeder
 * angezeigte Preis kommt frisch aus `/api/public/shop/products` und die
 * verbindliche Summe bildet erst der Server im Checkout. Was hier steht, ist
 * eine Vorschau — keine Grundlage für die Abrechnung.
 */
export default function CartClient() {
  const cart = useCart();
  const [products, setProducts] = useState<PublicProduct[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nur die IDs sind die Abhängigkeit — beim Ändern der Menge müssen die
  // Preise nicht neu geladen werden.
  const ids = cart?.map((i) => i.productId).join(",") ?? null;

  useEffect(() => {
    // `null` = Warenkorb noch nicht gelesen, `""` = leer — beides braucht keine
    // Anfrage.
    if (!ids) return;
    let cancelled = false;
    fetch(`/api/public/shop/products?ids=${encodeURIComponent(ids)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Produkte konnten nicht geladen werden.");
        return (data.data ?? []) as PublicProduct[];
      })
      .then((list) => {
        if (cancelled) return;
        setLoadError(null);
        setProducts(list);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("[shop] Warenkorb konnte nicht geladen werden", err);
        setLoadError("Die Preise konnten nicht geladen werden. Bitte Seite neu laden.");
      });
    return () => {
      cancelled = true;
    };
  }, [ids]);

  const checkout = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/public/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Bewusst aus dem Storage statt aus dem State: was der Server
          // berechnet, soll exakt dem entsprechen, was der Browser gespeichert
          // hat — Preise gehen ohnehin nie mit.
          items: readCart(),
          email,
          customerName: customerName || null,
          discountCode: discountCode || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.error ?? "Der Bezahlvorgang konnte nicht gestartet werden.");
      }
      // Die Danke-Seite braucht die Bestellnummer, Stripes `success_url` steht
      // aber schon fest, bevor die Bestellung existiert. Übergabe daher über
      // die Session dieses Browsers — die Nummer gehört ohnehin dem, der sie
      // gerade erzeugt hat.
      if (typeof data.orderNumber === "string") {
        try {
          window.sessionStorage.setItem(ORDER_KEY, data.orderNumber);
        } catch {
          // Kein sessionStorage → Danke-Seite ohne Bestellnummer. Kein Fehler.
        }
      }
      window.location.href = data.url as string;
    } catch (err: unknown) {
      console.error("[shop] Checkout fehlgeschlagen", err);
      setError(
        err instanceof Error ? err.message : "Der Bezahlvorgang konnte nicht gestartet werden.",
      );
      setSubmitting(false);
    }
  }, [customerName, discountCode, email]);

  if (loadError) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        {loadError}
      </p>
    );
  }

  if (cart === null || (cart.length > 0 && products === null)) {
    return (
      <p className="flex items-center gap-2 text-foreground/60">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Warenkorb wird geladen …
      </p>
    );
  }

  const byId = new Map((products ?? []).map((p) => [p.id, p]));
  const rows = cart.map((item) => ({ item, product: byId.get(item.productId) ?? null }));
  const available = rows.filter((r) => r.product && !r.product.soldOut);
  const unavailable = rows.filter((r) => !r.product || r.product.soldOut);

  const currency = available[0]?.product?.currency ?? "EUR";
  const subtotal = available.reduce(
    (sum, r) => sum + r.product!.priceCents * r.item.quantity,
    0,
  );
  const canCheckout = available.length > 0 && unavailable.length === 0 && !submitting;

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-12 text-center">
        <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">Warenkorb</p>
        <p className="mt-3 text-foreground/70">Dein Warenkorb ist leer.</p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/shop">Weiter einkaufen</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-start">
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map(({ item, product }) => (
          <li key={item.productId} className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-secondary">
              {product?.imageUrl ? (
                <Image
                  src={product.imageUrl}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : null}
            </div>

            <div className="min-w-40 flex-1">
              {product ? (
                <Link
                  href={`/shop/${product.slug}`}
                  className="font-semibold text-primary hover:text-accent-ink"
                >
                  {product.name}
                </Link>
              ) : (
                <span className="font-semibold text-foreground/70">
                  Produkt nicht mehr verfügbar
                </span>
              )}
              <div className="mt-1 text-sm text-foreground/70 tabular-nums">
                {product ? formatCents(product.priceCents, product.currency) : "—"}
              </div>
              {product?.soldOut ? (
                <p className="mt-1 text-sm text-destructive">
                  Ausverkauft — bitte entfernen, um fortzufahren.
                </p>
              ) : null}
              {!product ? (
                <p className="mt-1 text-sm text-destructive">
                  Bitte entfernen, um fortzufahren.
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              <QuantityPicker
                value={item.quantity}
                onChange={(q) => setQuantity(item.productId, q)}
                max={product?.maxQuantity}
                disabled={!product || product.soldOut}
                label={`Menge – ${product?.name ?? "Position"}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${product?.name ?? "Position"} entfernen`}
                onClick={() => removeFromCart(item.productId)}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>

            <div className="w-full text-right text-sm font-semibold tabular-nums text-primary sm:w-24">
              {product && !product.soldOut
                ? formatCents(product.priceCents * item.quantity, product.currency)
                : "—"}
            </div>
          </li>
        ))}
      </ul>

      <form
        className="rounded-xl border border-border bg-card p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void checkout();
        }}
      >
        <h2 className="text-lg font-bold text-primary">Zur Kasse</h2>

        <dl className="mt-4 space-y-2 border-b border-border pb-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-foreground/70">Zwischensumme</dt>
            <dd className="font-semibold tabular-nums text-primary">
              {formatCents(subtotal, currency)}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Ein Rabattcode und die endgültige Summe werden im Bezahlvorgang berechnet. Versand
          und Steuern gemäß Angabe im Checkout.
        </p>

        <div className="mt-5 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="cart-email">
              E-Mail<span aria-hidden className="ml-0.5 text-destructive">*</span>
            </Label>
            <Input
              id="cart-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cart-name">Name (optional)</Label>
            <Input
              id="cart-name"
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cart-discount">Rabattcode (optional)</Label>
            <Input
              id="cart-discount"
              autoComplete="off"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value)}
            />
          </div>
        </div>

        <Button type="submit" className="mt-6 w-full" disabled={!canCheckout}>
          {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {submitting ? "Wird vorbereitet …" : "Kostenpflichtig bestellen"}
        </Button>

        <p aria-live="polite" className="mt-3 text-sm text-destructive empty:hidden">
          {error}
        </p>

        <div className="mt-4 flex items-center justify-between text-sm">
          <Link href="/shop" className="text-accent-ink underline underline-offset-4">
            Weiter einkaufen
          </Link>
          <button
            type="button"
            onClick={() => clearCart()}
            className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Warenkorb leeren
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Danke-Seite: Warenkorb leeren und — falls die URL noch kein `?order=` trägt —
 * die in der Session hinterlegte Bestellnummer nachtragen, damit die Seite sie
 * serverseitig auflösen kann.
 *
 * Bewusst NICHT schon beim Sprung zu Stripe leeren: wer dort abbricht, findet
 * seinen Warenkorb sonst leer vor.
 */
export function SuccessBootstrap({ hasOrder }: { hasOrder: boolean }) {
  const router = useRouter();

  useEffect(() => {
    clearCart();
    let stored: string | null = null;
    try {
      stored = window.sessionStorage.getItem(ORDER_KEY);
      if (hasOrder) window.sessionStorage.removeItem(ORDER_KEY);
    } catch {
      return;
    }
    if (hasOrder || !stored || !/^SO-\d{6}$/.test(stored)) return;
    router.replace(`/shop/success?order=${encodeURIComponent(stored)}`);
  }, [hasOrder, router]);

  return null;
}
