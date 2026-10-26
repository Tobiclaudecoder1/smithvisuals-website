"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addToCart } from "./cart";
import { MAX_ITEMS, MAX_QUANTITY } from "./types";
import QuantityPicker from "./quantity-picker";

type Props = {
  productId: number;
  productName: string;
  soldOut: boolean;
  /** Bestandsobergrenze aus der DB. */
  maxQuantity?: number;
  /** Detailseite: mit Mengenwahl. Liste: nur der Button. */
  withQuantity?: boolean;
  size?: "sm" | "default" | "lg";
};

export default function AddToCart({
  productId,
  productName,
  soldOut,
  maxQuantity = MAX_QUANTITY,
  withQuantity = false,
  size = "default",
}: Props) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (soldOut) {
    return (
      <Button type="button" size={size} disabled className="w-full sm:w-auto">
        Ausverkauft
      </Button>
    );
  }

  function onAdd() {
    setError(null);
    if (!addToCart(productId, quantity)) {
      setError(`Der Warenkorb fasst höchstens ${MAX_ITEMS} verschiedene Produkte.`);
      return;
    }
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-3">
        {withQuantity ? (
          <QuantityPicker
            value={quantity}
            onChange={setQuantity}
            max={maxQuantity}
            label={`Menge – ${productName}`}
          />
        ) : null}
        <Button type="button" size={size} onClick={onAdd} className="min-w-44 flex-1 sm:flex-none">
          {added ? <Check className="size-4" aria-hidden /> : <ShoppingCart className="size-4" aria-hidden />}
          {added ? "Im Warenkorb" : "In den Warenkorb"}
        </Button>
      </div>

      <p aria-live="polite" className="mt-2 text-sm">
        {error ? (
          <span className="text-destructive">{error}</span>
        ) : added ? (
          <Link href="/shop/cart" className="font-medium text-accent-ink underline underline-offset-4">
            Zum Warenkorb
          </Link>
        ) : null}
      </p>
    </div>
  );
}
