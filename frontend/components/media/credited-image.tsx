import Image from "next/image";
import { getImageCredit, type ImageCredit } from "@/lib/credits/image-credits";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// CreditedImage — a next/image wrapper that carries the image's licence with
// it. Pass `credit` explicitly, or let it resolve from the central registry
// (lib/credits/image-credits.ts) by `src`. When a credit exists it renders a
// small attribution badge in-place (CC BY / BY-SA require visible credit).
//
// Use `creditMode="hidden"` for tiny/decorative placements (e.g. a 44px nav
// thumbnail) where the badge would not fit — the /bildnachweise page lists the
// attribution for those. Own photos (no registry entry) render no badge.
// ---------------------------------------------------------------------------

type Props = {
  src: string;
  alt: string;
  /** Explicit credit; falls back to the registry lookup by `src`. */
  credit?: ImageCredit | null;
  /** "badge" (default) shows an in-place credit; "hidden" suppresses it. */
  creditMode?: "badge" | "hidden";
  /** Fill the positioned parent (object-cover). */
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  /** Classes on the <Image>. */
  className?: string;
  /** Classes on the positioned wrapper. */
  wrapperClassName?: string;
};

export function CreditedImage({
  src,
  alt,
  credit,
  creditMode = "badge",
  fill,
  width,
  height,
  sizes,
  priority,
  className,
  wrapperClassName,
}: Props) {
  // Leeres Feld rendert nichts — next/image wirft sonst bei src="".
  if (!src?.trim()) return null;

  const resolved = credit ?? getImageCredit(src);
  const showBadge = creditMode === "badge" && !!resolved;

  return (
    <span className={cn("relative block overflow-hidden", wrapperClassName)}>
      <Image
        src={src}
        alt={alt}
        fill={fill}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        sizes={sizes}
        priority={priority}
        className={className}
      />
      {showBadge ? (
        <span className="pointer-events-none absolute bottom-0 right-0 z-20 max-w-full truncate rounded-tl-md bg-black/60 px-1.5 py-0.5 text-[9px] font-medium leading-tight text-white/85">
          © {resolved!.author}
          {resolved!.license ? ` · ${resolved!.license}` : ""}
        </span>
      ) : null}
    </span>
  );
}

export default CreditedImage;
