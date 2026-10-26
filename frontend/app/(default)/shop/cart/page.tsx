import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getModuleConfig } from "@/lib/modules/module-store";
import CartClient from "@/components/shop/cart-client";

export const metadata: Metadata = {
  title: "Warenkorb",
  // Ein persönlicher Zwischenstand gehört nicht in den Index.
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const config = await getModuleConfig();
  if (!config.shop) notFound();

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent-ink">
            Shop
          </p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-primary">Warenkorb</h1>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <CartClient />
      </section>
    </div>
  );
}
