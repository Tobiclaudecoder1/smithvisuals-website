"use client";

import { useEffect } from "react";
import Link from "next/link";

// Catches render/data errors in (default) pages. Rendered inside the (default)
// layout, so the header/footer chrome stays in place.
export default function DefaultError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6"
    >
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
        Fehler
      </p>
      <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-primary sm:text-4xl">
        Diese Seite konnte nicht geladen werden
      </h1>
      <p className="mt-4 leading-relaxed text-foreground/70">
        Es ist ein unerwarteter Fehler aufgetreten. Bitte versuchen Sie es
        erneut oder kehren Sie zur Startseite zurück.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Erneut versuchen
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-md border border-primary/25 px-6 py-3 text-sm font-semibold text-primary transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-secondary hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Zur Startseite
        </Link>
      </div>
    </main>
  );
}
