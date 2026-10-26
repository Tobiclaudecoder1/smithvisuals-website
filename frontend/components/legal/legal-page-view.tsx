import Link from "next/link";
import { notFound } from "next/navigation";
import type { LegalPage } from "@/lib/legal/types";
import { sanitizeBuilderRuntimeHtml } from "@/lib/page-builder/runtime-html";

/** Maps each legal key to its DE and EN route slugs */
const LANG_ROUTES: Record<string, { de: string; en: string }> = {
  impressum: { de: "/impressum", en: "/imprint" },
  datenschutz: { de: "/datenschutz", en: "/privacy-policy" },
  nutzungsbedingungen: { de: "/nutzungsbedingungen", en: "/terms-of-use" },
  agb: { de: "/agb", en: "/terms-and-conditions" },
};

type Props = {
  page: LegalPage | null;
  lang: "de" | "en";
};

export default function LegalPageView({ page, lang }: Props) {
  if (!page) notFound();

  const isActive = lang === "de" ? page.is_active_de : page.is_active_en;
  if (!isActive) notFound();

  const title = lang === "de" ? page.title_de : page.title_en;
  const content = lang === "de" ? page.content_de : page.content_en;

  if (!content.trim()) notFound();

  const otherLang = lang === "de" ? "en" : "de";
  const routes = LANG_ROUTES[page.key];
  const otherActive = otherLang === "de" ? page.is_active_de : page.is_active_en;
  const otherHref = routes?.[otherLang];

  return (
    // lang: the EN legal routes are standalone translations outside the LOCALES
    // machinery, so the document is <html lang="de"> — mark the switch here.
    <main lang={lang} className="mx-auto w-full max-w-4xl px-6 pt-36 pb-24">
      <article className="space-y-6">
        <header className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-5xl sm:text-7xl">{title}</h1>
            <p className="text-xs text-muted-foreground">
              {lang === "de" ? "Zuletzt aktualisiert" : "Last updated"}:{" "}
              {new Date(page.updated_at).toLocaleDateString(
                lang === "de" ? "de-DE" : "en-GB",
                { year: "numeric", month: "long", day: "numeric" },
              )}
            </p>
          </div>

          {otherActive && otherHref ? (
            <Link
              href={otherHref}
              className="shrink-0 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {otherLang === "de" ? "Deutsch" : "English"}
            </Link>
          ) : null}
        </header>

        <div
          className="sv-legal prose prose-sm prose-invert max-w-none"
          // Freies HTML aus dem Legal-Editor, gerendert fuer jeden Besucher.
          // Frueher war das vertretbar, weil nur Admins dorthin kamen; mit
          // `content.manage` als eigener Rolle ist es das nicht mehr — ein
          // eingeschleustes <script> liefe in der Sitzung jedes Admins.
          // Gefiltert wird beim Rendern, damit auch bestehende Zeilen erfasst
          // sind. Legitimes Legal-Markup (Ueberschriften mit id, Listen,
          // Tabellen, style) passiert den Filter unveraendert.
          dangerouslySetInnerHTML={{ __html: sanitizeBuilderRuntimeHtml(content) ?? "" }}
        />
      </article>
    </main>
  );
}
