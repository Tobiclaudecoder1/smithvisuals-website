import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SearchBox } from "@/components/site/search-box";
import { searchSite } from "@/lib/search/repository";

export const metadata: Metadata = {
  title: "Suche",
  description: "Website durchsuchen.",
  // Ergebnisseiten gehören nicht in den Index.
  robots: { index: false, follow: true },
};

const TYPE_LABEL = { page: "Seite", blog: "Beitrag" } as const;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = (await searchParams).q?.trim() ?? "";
  // searchSite() liefert nur veröffentlichte Inhalte und deckelt das Limit.
  const results = await searchSite(q);

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">Suche</h1>
          <SearchBox defaultValue={q} className="mt-6" />
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        {q.length < 2 ? (
          <p className="text-foreground/70">
            Gib mindestens zwei Zeichen ein, um die Website zu durchsuchen.
          </p>
        ) : results.length === 0 ? (
          <p className="text-foreground/70">
            Keine Treffer für <span className="font-semibold">{q}</span>.
          </p>
        ) : (
          <>
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              {results.length} Treffer für {q}
            </p>
            <ul className="mt-6 space-y-6">
              {results.map((result) => (
                <li key={`${result.type}-${result.url}`}>
                  <Link href={result.url} className="group block">
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary">{TYPE_LABEL[result.type]}</Badge>
                      <h2 className="text-lg font-semibold text-primary group-hover:underline">
                        {result.title}
                      </h2>
                    </div>
                    {result.snippet ? (
                      <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                        {result.snippet}
                      </p>
                    ) : null}
                    <p className="mt-1 font-mono text-xs text-muted-foreground">{result.url}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
