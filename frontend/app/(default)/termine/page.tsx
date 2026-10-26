import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { Reveal } from "@/components/site/motion";
import {
  AddToCalendarDbEvent,
  DbEventCountdownBadge,
} from "@/components/site/event-calendar";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { getActiveEvents } from "@/lib/events/repository";
import type { EventRow } from "@/lib/events/types";
import { formatEventDate, formatEventTime } from "@/lib/events/format";
import { getServerI18n } from "@/lib/i18n/server";
import { LOCALE_HTML_LANG, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import {
  TERMINE_DEFAULTS as D,
  type TermineContent,
  type TermineKategorie,
} from "@/lib/site/termine-content";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/termine");
  return await buildMetadata(seo, {
    route: "/termine",
    keywords: ["Termine", "Veranstaltungen", "Sprechstunden"],
    fallback: {
      title: "Termine",
      description: "Alle kommenden und vergangenen Termine und Veranstaltungen im Überblick.",
    },
  });
}

type Group = Record<string, unknown>;
function grp(props: Group, key: string): Group {
  const v = props[key];
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Group) : {};
}
function list<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) && value.length > 0 ? (value as T[]) : fallback;
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, "0");
  const da = String(now.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

function isoDatePart(iso: string | null | undefined): string {
  return (iso ?? "").slice(0, 10);
}

export default async function TerminePage() {
  const [{ props }, { locale, t }] = await Promise.all([
    getPageDefaults("termine"),
    getServerI18n(),
  ]);
  const eventsUi = t.siteUi.events;
  const p = (props ?? {}) as Group;

  const hero = { ...D.hero, ...(grp(p, "hero") as Partial<TermineContent["hero"]>) };
  const emptyState = {
    ...D.emptyState,
    ...(grp(p, "emptyState") as Partial<TermineContent["emptyState"]>),
  };
  const cta = { ...D.cta, ...(grp(p, "cta") as Partial<TermineContent["cta"]>) };
  const kategorien = list<TermineKategorie>(p.kategorien, D.kategorien);
  const liste = {
    ...D.termineListe,
    ...(grp(p, "termineListe") as Partial<TermineContent["termineListe"]>),
  };

  let events: EventRow[] = [];
  try {
    events = await getActiveEvents();
  } catch (error) {
    console.error("[termine] loading active events failed", error);
    events = [];
  }

  // getActiveEvents() liefert aufsteigend nach Datum.
  const limit = Math.max(0, Math.trunc(Number(liste.anzahl) || 0));
  const cap = <T,>(rows: T[]): T[] => (limit > 0 ? rows.slice(0, limit) : rows);

  const today = todayIsoDate();
  const upcomingAsc = events.filter((e) => isoDatePart(e.event_date) >= today);
  const upcoming = cap(
    liste.sortierung === "neueste-zuerst" ? [...upcomingAsc].reverse() : upcomingAsc,
  );
  const past =
    liste.vergangeneAnzeigen === false
      ? []
      : cap(
          events
            .filter((e) => isoDatePart(e.event_date) && isoDatePart(e.event_date) < today)
            .reverse(), // most recent past first
        );

  const sections: Record<string, React.ReactNode> = {
    hero: (
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <Reveal>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent-ink">
              {hero.eyebrow}
            </p>
            <h1 className="mt-5 text-balance font-serif text-4xl font-bold tracking-tight text-primary sm:text-5xl">
              {hero.title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-foreground/75">{hero.lead}</p>
          </Reveal>
        </div>
      </section>
    ),

    kategorien: (
      <section className="border-b border-border bg-secondary/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {kategorien.map((k, i) => (
              <Reveal as="article" key={i} delay={i * 60} className="bg-background p-7">
                <span className="block h-0.5 w-8 bg-accent" />
                <h2 className="mt-4 text-lg font-bold text-primary">{k.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-foreground/70">{k.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    ),

    termineListe: (
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          {upcoming.length === 0 && past.length === 0 ? (
            <Reveal className="mx-auto max-w-xl rounded-xl border border-border bg-secondary/40 p-10 text-center">
              <CalendarDays className="mx-auto h-8 w-8 text-accent-ink" aria-hidden />
              <h2 className="mt-5 font-serif text-2xl font-bold tracking-tight text-primary">
                {emptyState.title}
              </h2>
              <p className="mt-3 leading-relaxed text-foreground/75">{emptyState.text}</p>
              <Link
                href={cta.primaryHref}
                className="mt-6 inline-block rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {cta.primaryLabel}
              </Link>
            </Reveal>
          ) : (
            <>
              {upcoming.length > 0 && (
                <>
                  <Reveal>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
                      {eventsUi.eyebrowUpcoming}
                    </p>
                    <h2 className="mt-4 font-serif text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                      {eventsUi.upcoming}
                    </h2>
                  </Reveal>
                  <ul className="mt-10 space-y-5">
                    {upcoming.map((ev, i) => (
                      <EventCard key={ev.id} ev={ev} delay={i * 60} locale={locale} />
                    ))}
                  </ul>
                </>
              )}

              {past.length > 0 && (
                <div className={upcoming.length > 0 ? "mt-16" : ""}>
                  <Reveal>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {eventsUi.eyebrowPast}
                    </p>
                    <h2 className="mt-4 font-serif text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                      {eventsUi.past}
                    </h2>
                  </Reveal>
                  <ul className="mt-8 space-y-4">
                    {past.map((ev, i) => (
                      <EventCard key={ev.id} ev={ev} delay={i * 50} muted locale={locale} />
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    ),

    cta: (
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-serif text-3xl font-bold tracking-tight">{cta.title}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-primary-foreground/75">{cta.lead}</p>
          </div>
          <Link
            href={cta.primaryHref}
            className="shrink-0 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            {cta.primaryLabel}
          </Link>
        </div>
      </section>
    ),
  };

  return (
    <div className="bg-background">
      <PageSectionsRenderer
        slug="termine"
        pageProps={p}
        defaultOrder={PAGE_SECTION_DEFS["termine"].map((d) => d.key)}
        sections={sections}
      />
    </div>
  );
}

/**
 * Single event row. DB-driven; links through to /events/[slug], which renders
 * the same row from the DB plus the registration form.
 */
function EventCard({ ev, delay, muted, locale }: { ev: EventRow; delay: number; muted?: boolean; locale: Locale }) {
  const intlLocale = LOCALE_HTML_LANG[locale];
  const ui = getDictionary(locale).siteUi.events;
  const dateLabel = formatEventDate(ev.event_date, intlLocale);
  const timeLabel = formatEventTime(ev.event_time);
  const deadline = formatEventDate(ev.registration_deadline, intlLocale);

  return (
    <Reveal
      as="li"
      delay={delay}
      className={[
        "group relative overflow-hidden rounded-xl border border-border bg-background p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7",
        muted ? "opacity-70" : "",
      ].join(" ")}
    >
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start">
        <div
          className={[
            "flex flex-col items-center justify-center rounded-lg border px-4 py-3 text-center",
            muted ? "border-border bg-secondary/40" : "border-accent/30 bg-accent/5",
          ].join(" ")}
        >
          {dateLabel ? (
            <DateBadge iso={ev.event_date} muted={muted} locale={locale} />
          ) : (
            <CalendarDays className="h-6 w-6 text-accent-ink" aria-hidden />
          )}
        </div>

        <div className="min-w-0">
          {!muted ? (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {ev.is_featured ? (
                <span className="inline-block rounded-full bg-accent/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-ink">
                  Highlight
                </span>
              ) : null}
              <DbEventCountdownBadge eventDate={ev.event_date} />
            </div>
          ) : null}
          <h3 className="text-xl font-bold text-primary">
            <Link
              href={`/events/${ev.slug}`}
              className="transition-colors hover:text-accent-ink focus-visible:text-accent-ink"
            >
              {ev.name}
            </Link>
          </h3>

          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground/75">
            {dateLabel ? (
              <div className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                <dd>{dateLabel}</dd>
              </div>
            ) : null}
            {timeLabel ? (
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                <dd>{timeLabel}</dd>
              </div>
            ) : null}
            {ev.location ? (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                <dd>{ev.location}</dd>
              </div>
            ) : null}
          </dl>

          {ev.description ? (
            <p className="mt-3 leading-relaxed text-foreground/75">{ev.description}</p>
          ) : null}

          {ev.registration_open && !muted ? (
            <Link
              href={`/events/${ev.slug}#anmeldung`}
              className="mt-4 inline-block rounded-md border border-accent/30 bg-accent/5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent/15"
            >
              {ui.registrationOpen}
              {deadline ? ` · ${deadline}` : ""}
            </Link>
          ) : null}

          {!muted ? (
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
              className="mt-4"
            />
          ) : null}
        </div>
      </div>
    </Reveal>
  );
}

function DateBadge({ iso, muted, locale }: { iso: string; muted?: boolean; locale: Locale }) {
  const intlLocale = LOCALE_HTML_LANG[locale];
  const d = new Date(iso);
  const day = d.toLocaleDateString(intlLocale, { day: "2-digit" });
  const month = d.toLocaleDateString(intlLocale, { month: "short" }).replace(".", "");
  return (
    <>
      <span className={["text-2xl font-extrabold leading-none", muted ? "text-primary/70" : "text-primary"].join(" ")}>
        {day}
      </span>
      <span className="mt-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
        {month}
      </span>
    </>
  );
}
