import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { Button } from "@/components/ui/button";
import SmartLink from "@/components/ui/smart-link";
import { Calendar, MapPin, ChevronRight } from "lucide-react";

type EventItem = {
  name: string;
  date?: string;
  location?: string;
  price?: string;
  registrationType?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageUrl?: string;
};

export type EventListView1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  events?: EventItem[];
};

export default function EventListView1({
  label,
  title,
  subtitle,
  events,
}: EventListView1Props) {
  const items = events ?? [];

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <section className="mx-auto w-full max-w-6xl">
      {label && (
        <InViewLift delayMs={30}>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-primary">
            {label}
          </p>
        </InViewLift>
      )}

      {title && (
        <InViewLift delayMs={60}>
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
        </InViewLift>
      )}

      {subtitle && (
        <InViewLift delayMs={90}>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
        </InViewLift>
      )}

      {items.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((event, i) => (
            <InViewLift key={i} delayMs={120 + i * 60}>
              <div className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition-shadow hover:shadow-lg">
                {event.imageUrl && (
                  <div className="aspect-video overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={event.imageUrl}
                      alt={event.name}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {event.price && (
                      <span className="inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                        {event.price}
                      </span>
                    )}
                    {event.registrationType && (
                      <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {event.registrationType === "spectator"
                          ? "Zuschauer"
                          : event.registrationType === "both"
                            ? "Teilnahme & Zuschauer"
                            : "Teilnahme"}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold leading-tight">{event.name}</h3>

                  <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                    {event.date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatDate(event.date)}</span>
                      </div>
                    )}
                    {event.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{event.location}</span>
                      </div>
                    )}
                  </div>

                  {event.ctaHref && (
                    <div className="mt-auto pt-4">
                      <SmartLink href={event.ctaHref}>
                        <Button variant="outline" size="sm" className="w-full">
                          {event.ctaLabel || "Details"}
                          <ChevronRight className="ml-auto h-4 w-4" />
                        </Button>
                      </SmartLink>
                    </div>
                  )}
                </div>
              </div>
            </InViewLift>
          ))}
        </div>
      )}
    </section>
  );
}
