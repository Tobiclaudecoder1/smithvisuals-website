import Link from "next/link";
import { CreditedImage } from "@/components/media/credited-image";
import { formatCents } from "@/lib/money";
import type { PublicProduct } from "./types";
import AddToCart from "./add-to-cart";

/**
 * Produktkachel der Shop-Liste. Server-Component — nur der Warenkorb-Button
 * darunter läuft im Client.
 */
export default function ProductCard({ product }: { product: PublicProduct }) {
  const reduced =
    product.compareAtPriceCents !== null && product.compareAtPriceCents > product.priceCents;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <Link href={`/shop/${product.slug}`} className="block" tabIndex={-1} aria-hidden>
        {product.imageUrl ? (
          <CreditedImage
            src={product.imageUrl}
            alt=""
            fill
            creditMode="hidden"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
            wrapperClassName="relative aspect-square w-full bg-secondary"
          />
        ) : (
          <div className="aspect-square w-full bg-gradient-to-br from-secondary to-accent/20" />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg font-bold text-primary">
          <Link href={`/shop/${product.slug}`} className="hover:text-accent-ink">
            {product.name}
          </Link>
        </h2>

        {product.shortDescription ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-foreground/70">
            {product.shortDescription}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-baseline gap-2">
          <span className="text-xl font-semibold tabular-nums text-primary">
            {formatCents(product.priceCents, product.currency)}
          </span>
          {reduced ? (
            <span className="text-sm text-muted-foreground line-through tabular-nums">
              {formatCents(product.compareAtPriceCents!, product.currency)}
            </span>
          ) : null}
          {product.soldOut ? (
            <span className="ml-auto rounded-md border border-border px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Ausverkauft
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-5">
          <AddToCart
            productId={product.id}
            productName={product.name}
            soldOut={product.soldOut}
            maxQuantity={product.maxQuantity}
            size="sm"
          />
        </div>
      </div>
    </article>
  );
}
