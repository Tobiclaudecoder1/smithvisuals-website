import { cn } from "@/lib/utils";
import Image from "next/image";

export type GalleryGridModern1Props = {
  title?: string;
  images?: string[];
};

const fallbackImages: string[] = [];

export default function GalleryGridModern1({
  title,
  images = fallbackImages,
}: GalleryGridModern1Props) {
  return (
    <section className="space-y-6">
      {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {/* Leere Slots rendern nichts — next/image wirft sonst bei src="". */}
        {images.filter((src) => src?.trim()).map((src, index) => (
          <div
            key={`${src}-${index + 1}`}
            className={cn(
              "relative h-44 w-full overflow-hidden rounded-2xl border border-border/60",
              index % 5 === 0 ? "md:col-span-2 md:h-72" : "",
            )}
          >
            <Image
              src={src}
              alt={`Gallery item ${index + 1}`}
              fill
              sizes={index % 5 === 0 ? "(max-width: 768px) 50vw, 50vw" : "(max-width: 768px) 50vw, 25vw"}
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
