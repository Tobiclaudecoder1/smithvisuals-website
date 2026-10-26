// Geld. Cent-Integer rein, Cent-Integer raus — nie Float, nie "12,99" in der DB.
//
// Lag bis zur Einführung der Betriebsmodule im Shop (`lib/shop/pricing.ts` und
// `lib/shop/admin-validation.ts`). Abrechnung, Aufträge und Zeiterfassung
// brauchen dieselben drei Funktionen; ohne diese Datei wären sie kopiert
// worden, und die Komma-Behandlung unten ist genau die Art Detail, die in der
// zweiten Kopie schiefgeht.
//
// Bewusst frei von DB-, React- und Framework-Imports: läuft in Server Actions,
// in Client-Components und in `npx tsx`-Selbstchecks gleichermaßen.
//
// Was hier NICHT hingehört: Fachlogik. Rabattregeln, Steuersätze je Position,
// Summenbildung eines Belegs — das gehört zum jeweiligen Modul. Hier steht nur
// Umrechnung und Darstellung.

/**
 * Euro-Eingabe → Cent-Integer. `null` = ungültig.
 *
 * Klassischer Fehlerherd: `parseFloat("12,99")` ergibt 12, nicht 12.99. Deshalb
 * wird das deutsche Komma explizit übersetzt und ein Tausenderpunkt nur dann
 * entfernt, wenn ein Komma die Dezimalstelle eindeutig markiert.
 */
export function parseEuroToCents(input: string): number | null {
  let s = input.trim().replace(/[\s€]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

/** Cent-Integer → Formularwert ("1299" → "12,99"). Gegenstück zu parseEuroToCents. */
export function formatCentsForInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** Cent-Integer → "12,99 €". Intl wirft bei krummen Währungscodes — daher der Fallback. */
export function formatCents(cents: number, currency = "EUR"): string {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}
