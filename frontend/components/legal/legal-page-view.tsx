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
    // lang: die EN-Rechtsseiten sind eigenständige Übersetzungen außerhalb der
    // LOCALES-Mechanik, das Dokument ist <html lang="de"> — Wechsel hier markieren.
    <div lang={lang} className="legal-page">
      <div className="legal-blob" aria-hidden="true" />
      <header className="legal-header">
        <div className="container">
          <Link href="/" className="back-btn">
            &larr; {lang === "de" ? "Zurück" : "Back"}
          </Link>
          <h1 className="legal-title section-title">{title}</h1>
          {otherActive && otherHref ? (
            <Link href={otherHref} className="legal-lang">
              {otherLang === "de" ? "Deutsch" : "English"}
            </Link>
          ) : null}
        </div>
      </header>
      <main
        id="main-content"
        className="container legal-content"
        // Freies HTML aus dem Legal-Editor, gerendert für jeden Besucher.
        // Gefiltert wird beim Rendern, damit auch bestehende Zeilen erfasst
        // sind (ein eingeschleustes <script> liefe sonst in jeder Admin-Sitzung).
        dangerouslySetInnerHTML={{ __html: sanitizeBuilderRuntimeHtml(content) ?? "" }}
      />
    </div>
  );
}
