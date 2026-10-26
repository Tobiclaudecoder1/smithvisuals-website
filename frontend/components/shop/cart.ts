"use client";

// LocalStorage statt Server-Cart — Server-Cart erst wenn Gast-
// Warenkörbe gerätübergreifend gebraucht werden.
//
// Im Storage liegen ausschließlich `{ productId, quantity }`. Preise stehen NIE
// im Warenkorb: sie werden bei jeder Ansicht frisch über
// `GET /api/public/shop/products` geholt und beim Checkout serverseitig neu
// bestimmt. Ein manipulierter localStorage kann damit nur die Menge ändern —
// und die validiert der Checkout ohnehin.
import { useEffect, useState } from "react";
import { MAX_ITEMS, MAX_QUANTITY, type CartItem } from "./types";

const KEY = "shop-cart";
/** Gleicher Tab bekommt kein `storage`-Event — daher ein eigenes. */
const EVENT = "shop-cart-change";

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    const seen = new Set<number>();
    const items: CartItem[] = [];
    for (const entry of raw) {
      const productId = Number((entry as CartItem)?.productId);
      const quantity = Number((entry as CartItem)?.quantity);
      if (!Number.isInteger(productId) || productId <= 0 || seen.has(productId)) continue;
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) continue;
      seen.add(productId);
      items.push({ productId, quantity });
      if (items.length >= MAX_ITEMS) break;
    }
    return items;
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Privater Modus / Quota voll — der Warenkorb bleibt dann leer, statt die
    // Seite mit einer Exception abzuschießen.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** `false`, wenn der Warenkorb schon `MAX_ITEMS` verschiedene Positionen hat. */
export function addToCart(productId: number, quantity = 1): boolean {
  const items = readCart();
  const existing = items.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY);
  } else {
    if (items.length >= MAX_ITEMS) return false;
    items.push({ productId, quantity: Math.min(Math.max(quantity, 1), MAX_QUANTITY) });
  }
  writeCart(items);
  return true;
}

export function setQuantity(productId: number, quantity: number): void {
  const next = readCart()
    .map((i) =>
      i.productId === productId
        ? { ...i, quantity: Math.min(Math.max(Math.trunc(quantity) || 1, 1), MAX_QUANTITY) }
        : i,
    );
  writeCart(next);
}

export function removeFromCart(productId: number): void {
  writeCart(readCart().filter((i) => i.productId !== productId));
}

export function clearCart(): void {
  writeCart([]);
}

/**
 * `null` = noch nicht gelesen (erster Render / SSR). Das unterscheidet
 * „Warenkorb leer" von „Warenkorb noch unbekannt" und vermeidet einen
 * Hydration-Mismatch, weil der Server immer `null` rendert.
 */
export function useCart(): CartItem[] | null {
  const [items, setItems] = useState<CartItem[] | null>(null);

  useEffect(() => {
    const sync = () => setItems(readCart());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return items;
}
