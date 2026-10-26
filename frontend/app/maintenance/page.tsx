import { getPageDefaults } from "@/lib/page-builder/props-store";
import { Wrench } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

type AnyProps = Record<string, unknown>;

function grp(props: AnyProps, key: string): AnyProps {
  const v = props[key];
  return (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as AnyProps;
}

function str(obj: AnyProps, key: string, fallback: string): string {
  const v = obj[key];
  return typeof v === "string" && v.length > 0 ? v : fallback;
}

export const metadata: Metadata = {
  title: "Wartungsarbeiten",
  description: "Die Seite ist gerade in Wartung. Wir sind in Kürze zurück.",
  robots: { index: false, follow: false },
};

export const revalidate = 60;

export default async function MaintenancePage() {
  const { props } = await getPageDefaults("maintenance");
  const hero = grp(props, "hero");

  const eta = str(hero, "eta", "");
  const contactHref = str(hero, "contactHref", "");
  const contactLabel = str(hero, "contactLabel", "");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[color:var(--accent-gold)]/10 blur-3xl"
      />

      <section className="relative z-10 w-full max-w-xl rounded-3xl border border-border/70 bg-card/80 p-10 text-center backdrop-blur md:p-14">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Wrench className="h-7 w-7" aria-hidden />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">
          {str(hero, "eyebrow", "Wartung")}
        </p>
        <h1 className="mt-3 text-balance text-3xl font-bold leading-tight md:text-4xl">
          {str(hero, "title", "Wir sind gleich wieder da.")}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-balance text-sm leading-7 text-muted-foreground md:text-base">
          {str(
            hero,
            "subtitle",
            "Aktuell pflegen wir die Seite. Bitte schau in Kürze noch einmal vorbei — danke für deine Geduld.",
          )}
        </p>

        {eta ? (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-4 py-1.5 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent-gold)]" />
            {eta}
          </p>
        ) : null}

        <p className="mt-8 text-sm text-muted-foreground">
          {str(hero, "contactNote", "Bei dringenden Anliegen schreib uns gerne direkt.")}
        </p>

        {contactHref && contactLabel ? (
          <Link
            href={contactHref}
            className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {contactLabel}
          </Link>
        ) : null}
      </section>
    </main>
  );
}
