import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  FileText,
  Image as ImageIcon,
  Send,
  Users,
} from "lucide-react";

/* ── Types ─────────────────────────────────────────────────────────────── */

export type DailyViewPoint = { day: string; label: string; count: number };
export type CountItem = { label: string; count: number };
export type LoginEntry = {
  id: string;
  email: string;
  role: string;
  lastSignInAt: string | null;
};

/** One thing the admin should look at. Only rendered when it actually applies. */
export type AttentionItem = {
  id: string;
  /** Plain German, no jargon: "3 unbeantwortete Anfragen" */
  title: string;
  hint: string;
  href: string;
  actionLabel: string;
  tone: "warn" | "info";
};

export type Kpi = {
  id: string;
  label: string;
  value: string;
  detail: string;
  href: string;
};

/** The nerdy numbers — hidden behind a collapsed section by default. */
export type TechInfo = {
  pagesTotal: number | null;
  pagesPublished: number | null;
  componentsTotal: number | null;
  componentsActive: number | null;
  propsTotal: number | null;
  lastPropsUpdate: string | null;
  hasErrors: boolean;
};

type AdminDashboardProps = {
  greeting: string;
  attention: AttentionItem[];
  kpis: Kpi[];
  dailyViews: DailyViewPoint[];
  topRoutes: CountItem[];
  topReferrers: CountItem[];
  topLogins: LoginEntry[];
  tech: TechInfo;
  /** Rendered inside the technical section (cache reset form). */
  techActions?: React.ReactNode;
};

/* ── Small pieces ──────────────────────────────────────────────────────── */

const QUICK_ACTIONS = [
  { href: "/admin/seiten", label: "Seiten bearbeiten", icon: FileText },
  { href: "/admin/blog/new", label: "Neuer Beitrag", icon: BookOpen },
  { href: "/admin/contact/tickets", label: "Anfragen", icon: Send },
  { href: "/admin/media", label: "Mediathek", icon: ImageIcon },
  { href: "/admin/termine/calendar", label: "Termine", icon: CalendarDays },
  { href: "/admin/users", label: "Benutzer", icon: Users },
];

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
}

function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {children}
      </h2>
      {action}
    </div>
  );
}

function TopList({ items, emptyLabel }: { items: CountItem[]; emptyLabel: string }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate">{item.label}</span>
            <span className="shrink-0 font-mono text-muted-foreground">{item.count}</span>
          </div>
          <div className="h-1.5 bg-secondary">
            <div
              className="h-1.5 bg-primary"
              style={{ width: `${Math.max(4, Math.round((item.count / max) * 100))}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ── Dashboard ─────────────────────────────────────────────────────────── */

export default function AdminDashboard({
  greeting,
  attention,
  kpis,
  dailyViews,
  topRoutes,
  topReferrers,
  topLogins,
  tech,
  techActions,
}: AdminDashboardProps) {
  const maxDaily = Math.max(1, ...dailyViews.map((point) => point.count));

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{greeting}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {attention.length === 0
              ? "Nichts liegen geblieben — alles erledigt."
              : `${attention.length} ${
                  attention.length === 1 ? "Punkt braucht" : "Punkte brauchen"
                } deine Aufmerksamkeit.`}
          </p>
        </div>
      </header>

      {/* To-dos */}
      {attention.length > 0 ? (
        <section>
          <SectionTitle>Zu erledigen</SectionTitle>
          <ul className="space-y-2">
            {attention.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 border border-l-2 border-border bg-card px-4 py-3",
                  item.tone === "warn" ? "border-l-amber-500" : "border-l-accent",
                )}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.hint}</p>
                </div>
                <Link
                  href={item.href}
                  className="inline-flex shrink-0 items-center gap-1.5 border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
                >
                  {item.actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Quick actions */}
      <section>
        <SectionTitle>Schnellzugriff</SectionTitle>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_ACTIONS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col gap-2 border border-border bg-card p-3 text-sm transition-colors hover:border-primary/40 hover:bg-accent"
            >
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Key numbers */}
      <section>
        <SectionTitle>Auf einen Blick</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <Link
              key={kpi.id}
              href={kpi.href}
              className="border border-border bg-card p-4 transition-colors hover:border-primary/40"
            >
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                {kpi.label}
              </p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{kpi.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{kpi.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Traffic */}
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="border border-border bg-card p-5">
          <SectionTitle
            action={
              <Link
                href="/admin/analytics"
                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Alle Zahlen
              </Link>
            }
          >
            Besucher — letzte 14 Tage
          </SectionTitle>
          {dailyViews.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Noch keine Besucherdaten. Das Tracking startet, sobald jemand die Website
              besucht und Cookies akzeptiert.
            </p>
          ) : (
            <div className="flex items-end gap-1.5">
              {dailyViews.map((point) => (
                <div key={point.day} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <div
                    className="flex h-32 w-full items-end"
                    title={`${point.label}: ${point.count}`}
                  >
                    <div
                      className="w-full bg-primary/85"
                      style={{
                        height: `${Math.max(
                          point.count === 0 ? 2 : 8,
                          Math.round((point.count / maxDaily) * 100),
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="truncate text-[10px] text-muted-foreground">{point.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-border bg-card p-5">
          <SectionTitle>Meistbesuchte Seiten</SectionTitle>
          <TopList items={topRoutes.slice(0, 6)} emptyLabel="Noch keine Daten." />
        </div>
      </section>

      {/* Technical section — collapsed by default, native <details>, no JS */}
      <details className="group border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-medium">
          <span className="flex items-center gap-2">
            Technik &amp; System
            {tech.hasErrors ? <AlertTriangle className="h-4 w-4 text-amber-500" /> : null}
          </span>
          <span className="text-xs font-normal text-muted-foreground group-open:hidden">
            einblenden
          </span>
          <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">
            ausblenden
          </span>
        </summary>

        <div className="space-y-5 border-t border-border p-5">
          {tech.hasErrors ? (
            <p className="border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Einzelne Statistikquellen konnten nicht gelesen werden — die Zahlen oben sind
              möglicherweise unvollständig.
            </p>
          ) : null}

          <dl className="grid gap-x-6 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-3 border-b border-border/60 py-1.5">
              <dt className="text-muted-foreground">Seiten (veröffentlicht / gesamt)</dt>
              <dd className="font-mono">
                {tech.pagesPublished ?? "—"} / {tech.pagesTotal ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border/60 py-1.5">
              <dt className="text-muted-foreground">Komponenten (aktiv / gesamt)</dt>
              <dd className="font-mono">
                {tech.componentsActive ?? "—"} / {tech.componentsTotal ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border/60 py-1.5">
              <dt className="text-muted-foreground">Gespeicherte Props</dt>
              <dd className="font-mono">{tech.propsTotal ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border/60 py-1.5">
              <dt className="text-muted-foreground">Letzte Inhaltsänderung</dt>
              <dd className="font-mono">{formatDateTime(tech.lastPropsUpdate)}</dd>
            </div>
          </dl>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <SectionTitle>Woher die Besucher kommen</SectionTitle>
              <TopList items={topReferrers.slice(0, 5)} emptyLabel="Keine Referrer-Daten." />
            </div>
            <div>
              <SectionTitle>Letzte Anmeldungen</SectionTitle>
              {topLogins.length === 0 ? (
                <p className="text-sm text-muted-foreground">Keine Login-Daten.</p>
              ) : (
                <ul className="space-y-1.5">
                  {topLogins.map((entry) => (
                    <li key={entry.id} className="border border-border bg-background/40 px-3 py-2">
                      <p className="truncate text-sm">{entry.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.role === "admin" ? "Administrator" : "Benutzer"} ·{" "}
                        {formatDateTime(entry.lastSignInAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {techActions}
        </div>
      </details>
    </div>
  );
}
