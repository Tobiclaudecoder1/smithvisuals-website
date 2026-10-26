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
    <main lang={lang} className="mx-auto w-full max-w-4xl px-5 pt-36 pb-24 sm:px-8 sm:pt-44">
      <article>
        <header className="flex items-start justify-between gap-6 border-b border-sv-line pb-8">
          <div>
            <h1 className="text-[clamp(3rem,9vw,5.5rem)] text-sv-paper">{title}</h1>
            <p className="mt-4 text-xs text-sv-dim">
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
              className="mt-2 shrink-0 border border-sv-line px-3 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-sv-dim transition-colors hover:border-sv-paper hover:text-sv-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright"
            >
              {otherLang === "de" ? "Deutsch" : "English"}
            </Link>
          ) : null}
        </header>

        <div
          className={[
            // Kein Typography-Plugin installiert: die Rhythmik des Legal-HTML steht hier.
            "sv-legal mt-12 max-w-[68ch] text-base leading-relaxed",
            "[&_h2]:mb-3 [&_h2]:scroll-mt-28 [&_h2]:text-[clamp(1.75rem,3vw,2.5rem)] [&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:text-2xl",
            "[&_p+p]:mt-4 [&_section]:mb-12 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5",
            "[&_a]:underline [&_a]:underline-offset-4 [&_a]:break-words",
          ].join(" ")}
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
