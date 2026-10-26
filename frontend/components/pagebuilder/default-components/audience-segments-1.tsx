"use client";

import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

export type AudienceSegmentItem = {
  id: string;
  title: string;
  description: string;
  badge?: string;
  bullets?: string[];
};

export type AudienceSegments1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  items?: AudienceSegmentItem[];
  ctaLabel?: string;
  ctaHref?: string;
};

export const DEFAULT_AUDIENCE_SEGMENT_ITEMS: AudienceSegmentItem[] = [
  {
    id: "audience-1",
    title: "Du willst endlich Struktur statt Ständig-Neustart.",
    description:
      "Ideal, wenn du motiviert bist, aber Ablauf, Prioritäten und Alltag noch nicht stabil zusammenspielen.",
    badge: "Einsteiger bis Wiedereinstieg",
    bullets: [
      "Du brauchst einen klaren Fahrplan",
      "Du willst alltagstaugliche Routinen aufbauen",
      "Du suchst persönliche Orientierung statt Standardplan",
    ],
  },
  {
    id: "audience-2",
    title: "Du bist bereits gestartet, aber dein Fortschritt stockt.",
    description:
      "Sinnvoll, wenn du schon investierst, aber ohne klares System unter deinen Möglichkeiten bleibst.",
    badge: "Plateau durchbrechen",
    bullets: [
      "Du drehst dich bei denselben Themen im Kreis",
      "Dir fehlen objektive Anpassungen und Feedback",
      "Du willst weniger Trial-and-Error und mehr Klarheit",
    ],
  },
  {
    id: "audience-3",
    title: "Du willst ambitionierte Ziele sauber umsetzen.",
    description:
      "Passend, wenn du gezielt auf ein ambitioniertes Ergebnis hinarbeitest und dafür eng begleitet werden willst.",
    badge: "Ambitioniert",
    bullets: [
      "Du willst messbaren Progress statt Bauchgefühl",
      "Du erwartest individuelle Betreuung auf hohem Niveau",
      "Du bist bereit, konsequent umzusetzen",
    ],
  },
];

export default function AudienceSegments1({
  label,
  title,
  subtitle,
  items,
  ctaLabel,
  ctaHref,
}: AudienceSegments1Props) {
  if (!(Array.isArray(items) ? items : []).length) {
    return null;
  }

  return (
    <InViewLift delayMs={70}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-6xl">
          <InViewLift delayMs={110}>
            <div className="max-w-3xl">
              {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
              {title ? (
                <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="mt-3 text-sm leading-7 text-muted-foreground md:text-base">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </InViewLift>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {(Array.isArray(items) ? items : []).map((item, index) => (
              <InViewLift key={item.id} delayMs={160 + index * 70}>
                <article className="flex h-full flex-col rounded-2xl border border-border bg-card/70 p-5 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold tracking-tight md:text-xl">{item.title}</h3>
                    <span className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {item.badge ?? `Profil ${index + 1}`}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {item.description}
                  </p>
                  <div className="mt-5 space-y-2">
                    {(item.bullets ?? []).map((bullet) => (
                      <div
                        key={bullet}
                        className="flex items-start gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2.5"
                      >
                        <span className="mt-1 h-2 w-2 rounded-full bg-primary" />
                        <p className="text-sm leading-6 text-foreground/90">{bullet}</p>
                      </div>
                    ))}
                  </div>
                </article>
              </InViewLift>
            ))}
          </div>

          {ctaLabel?.trim() && ctaHref?.trim() ? (
            <InViewLift delayMs={320}>
              <div className="mt-8 flex justify-start">
                <Button asChild>
                  <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
                </Button>
              </div>
            </InViewLift>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
