import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";

export type CvTimelineProfile = {
  name: string;
  role: string;
  imageSrc?: string;
  intro?: string;
  badge?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export type CvTimelineItem = {
  id: string;
  period: string;
  title: string;
  organization?: string;
  description?: string;
  tags?: string[];
};

type CvTimeline1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  profile: CvTimelineProfile;
  items: CvTimelineItem[];
};

export default function CvTimeline1({
  label,
  title,
  subtitle,
  profile,
  items,
}: CvTimeline1Props) {
  if (items.length === 0) {
    return null;
  }

  const sortedItems = [...items].reverse();

  return (
    <InViewLift delayMs={210}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-7xl">
          <InViewLift delayMs={240}>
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

          <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <InViewLift delayMs={280}>
              <aside className="lg:sticky lg:top-24 lg:self-start">
                <article className="overflow-hidden rounded-2xl border border-border/70 bg-card/70 transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="relative h-80 w-full overflow-hidden bg-muted">
                    {profile.imageSrc ? (
                      <Image
                        src={profile.imageSrc}
                        alt={profile.name}
                        fill
                        sizes="320px"
                        className="object-cover object-top"
                      />
                    ) : null}
                    {profile.badge ? (
                      <span className="absolute left-3 top-3 rounded-full border border-primary/40 bg-primary/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                        {profile.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-3 p-4">
                    <div>
                      <p className="text-lg font-semibold tracking-tight">{profile.name}</p>
                      <p className="text-sm text-muted-foreground">{profile.role}</p>
                    </div>
                    {profile.intro ? (
                      <p className="text-sm leading-6 text-foreground/90">{profile.intro}</p>
                    ) : null}
                    {profile.ctaHref ? (
                      <Button asChild className="w-full">
                        <SmartLink href={profile.ctaHref}>
                          {profile.ctaLabel ?? "Kontakt"}
                        </SmartLink>
                      </Button>
                    ) : null}
                  </div>
                </article>
              </aside>
            </InViewLift>

            <InViewLift delayMs={320}>
              <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/50 p-4 sm:p-5">
                <div className="pointer-events-none absolute inset-y-6 left-4 w-px bg-border/80 sm:left-5" />
                <div className="pointer-events-none absolute left-[10px] top-5 h-2.5 w-2.5 rotate-45 border-l-2 border-t-2 border-primary/70 sm:left-[14px]" />

                <ul className="flex flex-col-reverse gap-4 sm:gap-5">
                  {sortedItems.map((item, index) => (
                    <li key={item.id} className="relative pl-8 sm:pl-10">
                      <InViewLift delayMs={360 + index * 70}>
                        <div>
                          <span className="absolute left-[7px] top-5 h-3 w-3 rounded-full border-2 border-primary bg-background sm:left-[11px]" />
                          <article className="rounded-xl border border-border/70 bg-background/75 p-4 transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-md">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                                {item.period}
                              </span>
                              {item.organization ? (
                                <span className="text-xs text-muted-foreground">
                                  {item.organization}
                                </span>
                              ) : null}
                            </div>

                            <h3 className="mt-3 text-lg font-semibold tracking-tight">{item.title}</h3>
                            {item.description ? (
                              <p className="mt-2 text-sm leading-6 text-foreground/90">{item.description}</p>
                            ) : null}

                            {item.tags && item.tags.length > 0 ? (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {item.tags.map((tag) => (
                                  <span
                                    key={`${item.id}-${tag}`}
                                    className="rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] text-muted-foreground"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </article>
                        </div>
                      </InViewLift>
                    </li>
                  ))}
                </ul>
              </div>
            </InViewLift>
          </div>
        </div>
      </section>
    </InViewLift>
  );
}
