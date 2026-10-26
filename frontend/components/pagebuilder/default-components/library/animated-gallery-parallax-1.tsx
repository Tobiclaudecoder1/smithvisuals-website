import { cn } from "@/lib/utils";
import Image from "next/image";

export type AnimatedGalleryParallax1Props = {
  images?: string[];
};

export default function AnimatedGalleryParallax1({
  images = [],
}: AnimatedGalleryParallax1Props) {
  return (
    <section className="grid gap-4 md:grid-cols-4">
      {/* Leere Slots rendern nichts — next/image wirft sonst bei src="". */}
      {images.filter((src) => src?.trim()).map((src, index) => (
        <div
          key={`${src}-${index + 1}`}
          className={cn(
            "relative h-64 overflow-hidden rounded-2xl border border-border/60",
            index % 2 === 0 ? "md:mt-8" : "",
          )}
        >
          <Image
            src={src}
            alt={`Parallax ${index + 1}`}
            fill
            sizes="(max-width: 768px) 100vw, 25vw"
            className="object-cover transition-transform duration-700 hover:scale-110"
          />
        </div>
      ))}
    </section>
  );
}
