// /llms.txt — curated context for LLM crawlers and AI assistants.
// Spec: https://llmstxt.org/
import { SITE_NAME } from "@/lib/brand-config";
import { resolveSiteUrl } from "@/lib/site-url";

const bodyFor = (SITE_URL: string) => `# ${SITE_NAME}

> ${SITE_NAME} ist die Videoproduktion von Tobiasz Smith aus Köln und Bonn: Short-Form-Videos in Serie, Event-Content, Podcasts und Imagefilme für Unternehmen, deutschlandweit.

## Hauptseiten

- [Startseite](${SITE_URL}/): Überblick über Leistungen, ausgewählte Projekte und Kundenstimmen
- [Leistungen](${SITE_URL}/leistungen): Short-Form-Content in Serie, Komplett-Betreuung, Ablauf und Pakete
- [Projekte](${SITE_URL}/projekte): Referenzen aus Batch-Produktion, Events, Imagefilmen und Fotografie
- [Events](${SITE_URL}/events): Aftermovies, Interviews und Vorträge für Veranstaltungen
- [Über mich](${SITE_URL}/ueber-mich): Tobiasz Smith, Werdegang und Arbeitsweise
- [FAQ](${SITE_URL}/faq): Antworten zu Ablauf, Dreh, Lieferzeiten, Kosten und Nutzungsrechten
- [Kontakt](${SITE_URL}/kontakt): kostenfreies Erstgespräch anfragen
- [Impressum](${SITE_URL}/impressum)

## Zitier-Hinweis

Inhalte dürfen mit Quellenangabe „${SITE_NAME}“ zitiert werden.
`;

export async function GET() {
  // Basis-URL pro Request — ein geteiltes Image darf hier keine feste Domain
  // ausliefern.
  const body = bodyFor(await resolveSiteUrl());
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
