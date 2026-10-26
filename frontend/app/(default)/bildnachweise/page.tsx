import type { Metadata } from "next";
import Image from "next/image";
import { listImageCredits } from "@/lib/credits/image-credits";

export const metadata: Metadata = {
  title: "Bildnachweise",
  description:
    "Nachweise und Lizenzen der auf dieser Website verwendeten Bilder Dritter.",
};

export default function BildnachweisePage() {
  const credits = listImageCredits();

  return (
    <div>
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
            Rechtliches
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
            Bildnachweise
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-foreground/75">
            Folgende Bilder Dritter werden auf dieser Website unter freien Lizenzen verwendet.
            Eigenes Bildmaterial ist hier nicht aufgeführt.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          {credits.length === 0 ? (
            <p className="text-foreground/70">Aktuell keine nachweispflichtigen Bilder.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {credits.map(({ src, credit }) => (
                <li
                  key={src}
                  className="flex gap-4 rounded-xl border border-border bg-card p-3"
                >
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-secondary">
                    <Image
                      src={src}
                      alt={credit.title ?? ""}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-primary">{credit.title ?? src.split("/").pop()}</p>
                    <p className="mt-1 text-sm text-foreground/70">
                      Foto: {credit.author}
                    </p>
                    <p className="mt-0.5 text-sm">
                      Lizenz:{" "}
                      {credit.licenseUrl ? (
                        <a
                          href={credit.licenseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-ink underline-offset-2 hover:underline"
                        >
                          {credit.license}
                        </a>
                      ) : (
                        credit.license
                      )}
                    </p>
                    {credit.source ? (
                      <a
                        href={credit.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-xs text-foreground/70 underline-offset-2 hover:text-accent-ink hover:underline"
                      >
                        Quelle (Wikimedia Commons)
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
