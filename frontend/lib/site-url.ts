import { headers } from "next/headers";

// Kein `server-only`-Paket nötig: `next/headers` selbst lässt sich nicht in eine
// Client-Komponente importieren, Next bricht den Build dann mit einer klaren
// Meldung ab. Diese Datei ist damit automatisch serverseitig — und genau darum
// steht sie hier und nicht in lib/brand-config.ts, das von vier
// Client-Komponenten importiert wird.

/**
 * Die öffentliche Basis-URL — zur LAUFZEIT bestimmt, nicht beim Bauen.
 *
 * Warum das wichtig ist: `next build` ersetzt jedes `process.env.NEXT_PUBLIC_*`
 * durch sein Literal, im Server-Output genauso wie im Client-Bundle. Bei
 * `/sitemap.xml` und `/robots.txt` landete der Wert sogar als fertige statische
 * Datei im Image (`.next/server/app/sitemap.xml.body`). Solange jeder Kunde
 * seinen eigenen Build bekommt, geht das gut. Sobald sich ALLE Kunden EIN Image
 * teilen — und genau dahin geht das Hosting-Modell — bekäme jeder Kunde außer
 * dem ersten fremde Canonical-URLs, OG-Tags und Sitemap-Einträge.
 *
 * Deshalb hier die Reihenfolge:
 *
 *   1. `SITE_URL` — normale Server-Env, OHNE NEXT_PUBLIC_-Präfix und damit
 *      nicht einkompiliert. Pro Container setzbar. Das ist der richtige Weg
 *      für eine gehostete Instanz mit bekannter Domain.
 *   2. `NEXT_PUBLIC_SITE_URL` — nur noch für Bestandsinstallationen, die den
 *      Wert schon so setzen. Wird einkompiliert, taugt also nicht für ein
 *      geteiltes Image.
 *   3. Der Host des laufenden Requests.
 *   4. http://localhost:3000
 *
 * Zu Schritt 3, weil es sonst niemand nachliest: Der Host-Header kommt vom
 * Aufrufer. Wer den Container direkt erreicht, kann ihn frei setzen und damit
 * die Canonical-/OG-URLs SEINER EIGENEN Antwort vergiften — schädlich wird das
 * erst, wenn so eine Antwort in einen geteilten Cache gerät. Deshalb: sobald
 * die Domain feststeht, `SITE_URL` setzen. Der Request-Host ist der Fallback
 * für den Zeitraum davor, nicht das Ziel.
 */

function clean(value: string | undefined | null): string | null {
  const trimmed = value?.trim().replace(/\/+$/, "");
  return trimmed ? trimmed : null;
}

/** Explizit konfiguriert, oder null. Synchron — kein Request nötig. */
export const CONFIGURED_SITE_URL: string | null =
  clean(process.env.SITE_URL) ?? clean(process.env.NEXT_PUBLIC_SITE_URL);

/** Letzte Rückfallebene, wenn weder Konfiguration noch Request da sind. */
export const SITE_URL_FALLBACK = "http://localhost:3000";

/**
 * Basis-URL für diesen Request. Ruft `headers()` nur auf, wenn nichts
 * konfiguriert ist — sonst bliebe die Route ohne Not dynamisch.
 */
export async function resolveSiteUrl(): Promise<string> {
  if (CONFIGURED_SITE_URL) return CONFIGURED_SITE_URL;

  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host) {
      const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const proto =
        forwardedProto ||
        (/^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host) ? "http" : "https");
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  } catch {
    // Außerhalb eines Requests (Build, Skript): kein Host verfügbar.
  }

  return SITE_URL_FALLBACK;
}

/**
 * Wie `resolveSiteUrl`, aber `null` statt localhost, wenn nichts konfiguriert
 * ist — für E-Mails und Zahlungs-Redirects, die lieber gar keinen Link
 * erzeugen als einen, der beim Empfänger ins Leere zeigt.
 */
export async function resolveSiteUrlOrNull(): Promise<string | null> {
  if (CONFIGURED_SITE_URL) return CONFIGURED_SITE_URL;
  const resolved = await resolveSiteUrl();
  return resolved === SITE_URL_FALLBACK ? null : resolved;
}
