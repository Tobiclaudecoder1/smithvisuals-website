import { cn } from "@/lib/utils";

type HeroWrapperProps = {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  fullViewport?: boolean;
  id?: string;
};

export default function HeroWrapper({
  children,
  className,
  contentClassName,
  fullViewport = false,
  id,
}: HeroWrapperProps) {
  return (
    <section
      id={id}
      className={cn(
        "relative isolate overflow-hidden",
        fullViewport ? "min-h-svh" : "py-20 md:py-28",
        className,
      )}
    >
      <div
        className={cn(
          "relative w-full px-6 md:px-10",
          fullViewport
            ? "flex min-h-svh items-center justify-center pb-14 pt-28 md:pt-32"
            : "mx-auto max-w-6xl",
          contentClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}
