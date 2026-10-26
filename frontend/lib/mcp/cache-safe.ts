import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";

/**
 * Cache-Invalidierung, die nichts abreissen kann.
 *
 * `revalidatePath`/`revalidateTag` funktionieren nur innerhalb eines
 * Next-Request- oder Action-Kontexts und werfen sonst. Der MCP-Pfad laeuft
 * ueber einen Route-Handler (Kontext vorhanden), die Ruecknahme aber auch aus
 * Skripten und Tests (kein Kontext) — und dort waere ein Wurf besonders
 * irrefuehrend: die Daten sind laengst geschrieben, nur das Aufraeumen danach
 * scheitert. Der Aufrufer bekaeme "Ruecknahme fehlgeschlagen" fuer etwas, das
 * funktioniert hat.
 *
 * Was das kostet, nachgemessen und nicht geschaetzt: der Next-Route-Cache liegt
 * auf der PLATTE (.next/cache), ein veralteter Eintrag ueberlebt also auch
 * einen Neustart. Eine geloeschte Seite wurde im Test weiter ausgeliefert, bis
 * jemand die Invalidierung nachholte. "Kurz veraltet" waere geschoent.
 *
 * Trotzdem ist Schlucken hier richtig: auf dem echten Pfad — Route-Handler und
 * Server Action — gibt es den Kontext, die Invalidierung laeuft, und der Fall
 * tritt gar nicht ein. Ohne Kontext sind es Skripte und Tests, und dort waere
 * ein Wurf aktiv schaedlich: die Daten sind laengst geschrieben, der Aufrufer
 * bekaeme "fehlgeschlagen" fuer etwas, das funktioniert hat, und machte
 * dieselbe Aenderung ein zweites Mal.
 */
export function revalidateQuietly(slug?: string): void {
  try {
    revalidateBuilderRoutes(slug);
  } catch (err) {
    console.warn("[mcp] Cache-Invalidierung uebersprungen (kein Request-Kontext):", err);
  }
}
