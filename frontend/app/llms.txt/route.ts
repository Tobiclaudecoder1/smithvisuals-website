// /llms.txt — curated context for LLM crawlers and AI assistants.
// Spec: https://llmstxt.org/
import { SITE_NAME } from "@/lib/brand-config";
import { resolveSiteUrl } from "@/lib/site-url";

const bodyFor = (SITE_URL: string) => `# ${SITE_NAME}

> ${SITE_NAME} ist das Studio des Videografen und Fotografen Tobiasz Smith aus dem Raum Köln/Bonn: Imagefilme, Reels, Aftermovies und Fotografie für Unternehmen, Marken, Schulen und Akademien in NRW.

## Hauptseiten

- [Startseite](${SITE_URL}/): Showreel, ausgewählte Arbeiten, Kundenstimmen
- [Portfolio](${SITE_URL}/portfolio): Projekte mit Videos und Fotos
- [Leistungen](${SITE_URL}/leistungen): Social Media Content, Videografie, Foto-Shootings, Pakete
- [Über mich](${SITE_URL}/ueber-mich): Tobiasz Smith und seine Arbeitsweise
- [Kontakt](${SITE_URL}/kontakt): Anfrage, WhatsApp, Telefon, E-Mail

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
