import CountUpValue from "@/components/pagebuilder/default-components/shared/count-up-value";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

export type KpiGridItem = {
  id: string;
  value: string;
  label: string;
  note?: string;
};

type KpiGrid1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  items?: KpiGridItem[];
};


export default function KpiGrid1({
  label,
  title,
  subtitle,
  items,
}: KpiGrid1Props) {
  return (
    <InViewLift delayMs={90}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-6xl">
          <InViewLift delayMs={120}>
            <div className="mb-6 max-w-3xl">
              {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
              {title ? (
                <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? <p className="mt-3 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
            </div>
          </InViewLift>

          <div className="grid gap-3 md:grid-cols-4">
            {(Array.isArray(items) ? items : []).map((item, index) => (
              <InViewLift key={item.id} delayMs={160 + index * 60}>
                <article className="rounded-xl border border-border bg-card p-4 transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-md md:p-5">
                  <p className="text-2xl font-semibold tracking-tight text-primary md:text-3xl">
                    <CountUpValue value={item.value} durationMs={1400} />
                  </p>
                  <p className="mt-2 text-xs font-semibold tracking-[0.08em] text-muted-foreground">
                    {item.label}
                  </p>
                  {item.note ? (
                    <p className="mt-1 text-xs text-muted-foreground">{item.note}</p>
                  ) : null}
                </article>
              </InViewLift>
            ))}
          </div>
        </div>
      </section>
    </InViewLift>
  );
}
