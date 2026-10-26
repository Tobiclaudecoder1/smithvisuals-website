import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import Image from "next/image";

export type TextWithImageCardItem = {
  id: string;
  title: string;
  description: string;
  imageSrc?: string;
  imageAlt?: string;
};

type TextWithImageCards1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  items?: TextWithImageCardItem[];
};

export default function TextWithImageCards1({
  label,
  title,
  subtitle,
  items,
}: TextWithImageCards1Props) {
  return (
    <InViewLift delayMs={30}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-6xl">
          <InViewLift delayMs={60}>
            <div className="mb-8 max-w-3xl">
              {label ? (
                <p className="text-xs uppercase tracking-[0.24em] text-primary">
                  {label}
                </p>
              ) : null}
              {title ? (
                <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="mt-3 text-sm text-muted-foreground md:text-base">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </InViewLift>

          {Array.isArray(items) && items.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, index) => (
                <InViewLift key={item.id} delayMs={120 + index * 60}>
                  <article className="group overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                    {item.imageSrc ? (
                      <div className="relative aspect-16/10 w-full overflow-hidden">
                        <Image
                          src={item.imageSrc}
                          alt={item.imageAlt ?? ""}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : null}
                    <div className="p-5">
                      {item.title ? (
                        <h3 className="text-base font-semibold tracking-tight text-foreground">
                          {item.title}
                        </h3>
                      ) : null}
                      {item.description ? (
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                  </article>
                </InViewLift>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
