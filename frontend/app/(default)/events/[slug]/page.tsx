import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, MapPin } from "lucide-react";
import { Reveal } from "@/components/site/motion";
import { AddToCalendarDbEvent, DbEventCountdownBadge } from "@/components/site/event-calendar";
import EventRegistrationForm from "@/components/events/event-registration-form";
import {
  countRegistrationsByFieldOption,
  getActiveEvents,
  getEventBySlug,
  getEventRegistrationFormFields,
  getRegistrationCounts,
} from "@/lib/events/repository";
import { formatEventDate, formatEventTime } from "@/lib/events/format";
import { getServerI18n } from "@/lib/i18n/server";
import { LOCALE_HTML_LANG } from "@/lib/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEventBySlug(slug);
  if (!ev) return { title: "Termin nicht gefunden" };
  return {
    title: ev.name,
    description: ev.description ?? undefined,
    alternates: { canonical: `/events/${ev.slug}` },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [ev, { locale }] = await Promise.all([getEventBySlug(slug), getServerI18n()]);
  if (!ev) notFound();

  const intlLocale = LOCALE_HTML_LANG[locale];
  const dateLabel = formatEventDate(ev.event_date, intlLocale);
  const timeLabel = formatEventTime(ev.event_time);

  const mapsHref = ev.location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location)}`
    : null;

  const allEvents = await getActiveEvents();
  const upcoming = allEvents.filter((e) => e.slug !== ev.slug).slice(0, 3);

  // Same gate the POST /api/public/events/[slug]/register route enforces. The
  // RLS policies that used to hide closed registrations are gone, so the check
  // is explicit here: inactive/closed/expired events get no form at all.
  const deadlinePassed =
    ev.registration_deadline !== null && new Date() > new Date(ev.registration_deadline);
  const canRegister = ev.is_active && ev.registration_open && !deadlinePassed;

  const [formFields, counts] = canRegister
    ? await Promise.all([getEventRegistrationFormFields(ev.id), getRegistrationCounts(ev.id)])
    : [[], { participants: 0, spectators: 0 }];

  // One count query per capped option, sequential. Handful of options
  // per event — turn into a single GROUP BY if an event ever has dozens.
  const fullOptions: Record<string, string[]> = {};
  for (const f of formFields) {
    if (f.field_type !== "select" || !f.option_capacities) continue;
    const sold: string[] = [];
    for (const [opt, limit] of Object.entries(f.option_capacities)) {
      if ((await countRegistrationsByFieldOption(ev.id, f.label, opt)) >= limit) sold.push(opt);
    }
    if (sold.length > 0) fullOptions[f.label] = sold;
  }

  return (
    <div className="bg-background">
      <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 md:py-20">
        <Link
          href="/termine"
          className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-accent-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Alle Termine
        </Link>

        <Reveal>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {!ev.is_active && (
              <span className="rounded-full bg-destructive/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-destructive">
                abgesagt
              </span>
            )}
            {ev.is_active && <DbEventCountdownBadge eventDate={ev.event_date} />}
          </div>

          <h1 className="mt-4 text-balance text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
            {ev.name}
          </h1>

          {/* Eckdaten */}
          <dl className="mt-8 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
            <div className="bg-background p-5">
              <dt className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5 text-accent-ink" aria-hidden />
                Datum
              </dt>
              <dd className="mt-2 font-semibold text-primary">
                <time dateTime={ev.event_date}>{dateLabel ?? ev.event_date}</time>
              </dd>
            </div>
            <div className="bg-background p-5">
              <dt className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-accent-ink" aria-hidden />
                Uhrzeit
              </dt>
              <dd className="mt-2 font-semibold text-primary">{timeLabel ?? "—"}</dd>
            </div>
            <div className="bg-background p-5">
              <dt className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-accent-ink" aria-hidden />
                Ort
              </dt>
              <dd className="mt-2 font-semibold text-primary">{ev.location ?? "—"}</dd>
            </div>
          </dl>

          {/* In Kalender eintragen (.ics-Download + Google-Deeplink) */}
          {ev.is_active && (
            <AddToCalendarDbEvent
              event={{
                slug: ev.slug,
                name: ev.name,
                description: ev.description,
                location: ev.location,
                event_date: ev.event_date,
                event_time: ev.event_time,
                event_end_date: ev.event_end_date,
                event_end_time: ev.event_end_time,
              }}
              className="mt-6"
            />
          )}
        </Reveal>

        {/* Fließtext */}
        {ev.description ? (
          <Reveal>
            <div className="mt-10 space-y-5 text-lg leading-relaxed text-foreground/80">
              <p>{ev.description}</p>
            </div>
          </Reveal>
        ) : null}

        {mapsHref ? (
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-3 text-sm font-semibold text-primary transition-all hover:-translate-y-0.5 hover:border-accent hover:text-accent-ink hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <MapPin className="h-4 w-4" aria-hidden />
              Ort auf der Karte
            </a>
          </div>
        ) : null}

        {/* Anmeldung */}
        <div id="anmeldung" className="mt-12 scroll-mt-24">
          {canRegister ? (
            <Reveal>
              <EventRegistrationForm
                slug={ev.slug}
                registrationType={ev.registration_type}
                fields={formFields}
                full={{
                  participant:
                    ev.max_participants !== null && counts.participants >= ev.max_participants,
                  spectator: ev.max_spectators !== null && counts.spectators >= ev.max_spectators,
                }}
                fullOptions={fullOptions}
              />
            </Reveal>
          ) : ev.is_active ? (
            <p className="rounded-xl border border-border bg-secondary/40 p-6 text-foreground/75">
              {deadlinePassed
                ? "Die Anmeldefrist ist abgelaufen."
                : "Für diesen Termin ist keine Anmeldung möglich."}
            </p>
          ) : null}
        </div>

        {/* Weitere Termine */}
        {upcoming.length > 0 && (
          <div className="mt-16 border-t border-border pt-10">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
              Weitere Termine
            </h2>
            <ul className="mt-5 space-y-3">
              {upcoming.map((e) => (
                <li key={e.slug}>
                  <Link
                    href={`/events/${e.slug}`}
                    className="group flex items-baseline justify-between gap-4 rounded-lg border border-border bg-background p-4 transition-[transform,box-shadow,border-color,background-color] duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-secondary/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="min-w-0">
                      <span className="font-semibold text-primary group-hover:text-accent-ink">
                        {e.name}
                      </span>
                      <span className="block text-sm text-muted-foreground">{e.location}</span>
                    </span>
                    <time
                      dateTime={e.event_date}
                      className="shrink-0 font-mono text-xs text-muted-foreground"
                    >
                      {formatEventDate(e.event_date, intlLocale) ?? e.event_date}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </div>
  );
}
