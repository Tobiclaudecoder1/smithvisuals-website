import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { CreditedImage } from "@/components/media/credited-image";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getProductBySlug } from "@/lib/shop/repository";
import AddToCart from "@/components/shop/add-to-cart";
import { formatCents } from "@/lib/money";
import { toPublicProduct } from "@/components/shop/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const config = await getModuleConfig();
  if (!config.shop) return { title: "Produkt nicht gefunden" };

  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produkt nicht gefunden" };
  return {
    title: product.name,
    description: product.shortDescription ?? undefined,
    alternates: { canonical: `/shop/${product.slug}` },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await getModuleConfig();
  if (!config.shop) notFound();

  const { slug } = await params;
  // `getProductBySlug` liefert ohne `includeInactive` nur aktive Produkte —
  // deaktivierte sind öffentlich schlicht nicht da.
  const row = await getProductBySlug(slug);
  if (!row) notFound();

  const product = toPublicProduct(row);
  const reduced =
    product.compareAtPriceCents !== null && product.compareAtPriceCents > product.priceCents;

  return (
    <div className="bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Alle Produkte
          </Link>
          <Link
            href="/shop/cart"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:border-accent/40 hover:text-accent-ink"
          >
            <ShoppingCart className="size-4" aria-hidden />
            Warenkorb
          </Link>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-start">
          {product.imageUrl ? (
            <CreditedImage
              src={product.imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              wrapperClassName="relative aspect-square w-full rounded-xl border border-border bg-secondary"
            />
          ) : (
            <div className="aspect-square w-full rounded-xl border border-border bg-gradient-to-br from-secondary to-accent/20" />
          )}

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
              {product.name}
            </h1>

            {product.shortDescription ? (
              <p className="mt-4 text-lg leading-relaxed text-foreground/75">
                {product.shortDescription}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-semibold tabular-nums text-primary">
                {formatCents(product.priceCents, product.currency)}
              </span>
              {reduced ? (
                <span className="text-lg text-muted-foreground line-through tabular-nums">
                  {formatCents(product.compareAtPriceCents!, product.currency)}
                </span>
              ) : null}
            </div>

            {product.soldOut ? (
              <p className="mt-4 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-foreground/80">
                Dieses Produkt ist derzeit ausverkauft.
              </p>
            ) : null}

            <div className="mt-8">
              <AddToCart
                productId={product.id}
                productName={product.name}
                soldOut={product.soldOut}
                maxQuantity={product.maxQuantity}
                withQuantity
                size="lg"
              />
            </div>

            {row.description ? (
              <div className="mt-10 border-t border-border pt-8">
                <h2 className="text-lg font-bold text-primary">Beschreibung</h2>
                {/* Freitext aus der DB — bewusst als Text gerendert, nie als HTML. */}
                <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/75">
                  {row.description}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
