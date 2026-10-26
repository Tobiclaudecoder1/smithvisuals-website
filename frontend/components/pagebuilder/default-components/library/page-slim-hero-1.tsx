import Image from "next/image";
import { cn } from "@/lib/utils";

export type PageSlimHero1Props = {
  title?: string;
  subtitle?: string;
  backgroundImageSrc?: string;
  backgroundOverlay?: string; // e.g. "from-background/80 to-background/40"
  align?: "left" | "center";
  height?: "sm" | "md" | "lg";
};

const heightMap = { sm: "py-12 md:py-16", md: "py-16 md:py-24", lg: "py-24 md:py-32" };

export default function PageSlimHero1({
  title,
  subtitle,
  backgroundImageSrc,
  backgroundOverlay = "from-background/80 via-background/60 to-background/40",
  align = "left",
  height = "md",
}: PageSlimHero1Props) {
  return (
    <section className={cn("relative overflow-hidden", heightMap[height] ?? heightMap.md)}>
      {backgroundImageSrc && (
        <>
          <Image
            src={backgroundImageSrc}
            alt=""
            fill
            className="object-cover object-center"
            sizes="100vw"
            priority
          />
          <div className={cn("absolute inset-0 bg-linear-to-r", backgroundOverlay)} />
        </>
      )}
      {!backgroundImageSrc && (
        <div className="absolute inset-0 bg-linear-to-br from-primary/10 via-background to-background" />
      )}
      <div className={cn(
        "relative z-10 mx-auto w-full max-w-6xl px-6",
        align === "center" ? "text-center" : ""
      )}>
        {title && (
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{title}</h1>
        )}
        {subtitle && (
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
