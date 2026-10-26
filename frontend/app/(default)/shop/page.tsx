import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listProducts } from "@/lib/shop/repository";
import ProductCard from "@/components/shop/product-card";
import { toPublicProduct } from "@/components/shop/types";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/shop");
  return await buildMetadata(seo, {
    route: "/shop",
    keywords: ["Shop", "Produkte", "Online kaufen"],
    fallback: {
      title: "Shop",
      description: "Alle Produkte im Überblick.",
    },
  });
}

export default async function ShopPage() {
  const config = await getModuleConfig();
  if (!config.shop) notFound();

  const products = (await listProducts({ activeOnly: true })).map(toPublicProduct);

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-6 px-4 py-16 sm:px-6">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent-ink">
              Shop
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
              Produkte
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/75">
              Alle verfügbaren Produkte auf einen Blick.
            </p>
          </div>
          <Link
            href="/shop/cart"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-accent/40 hover:text-accent-ink"
          >
            <ShoppingCart className="size-4" aria-hidden />
            Warenkorb
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        {products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-12 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">Shop</p>
            <p className="mt-3 text-foreground/70">
              Derzeit sind keine Produkte verfügbar. Schau bald wieder vorbei.
            </p>
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
