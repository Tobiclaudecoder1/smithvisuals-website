// ---------------------------------------------------------------------------
// Handgeschriebene Editor-Schemas pro Seite.
//
// WARUM ÜBERHAUPT: `pages.default_props_schema` wurde bisher aus den Werten
// abgeleitet (`inferPropsSchemaFromProps`). Objekte werden dabei zu `json` —
// im Prop-Editor also ein rohes JSON-Textfeld pro Sektion, ohne Beschriftung.
// Und weil die Spalte jsonb ist, sortiert Postgres die Keys nach Länge und dann
// alphabetisch: jede Schreibreihenfolge geht beim Speichern verloren.
//
// Deshalb: Struktur, deutsche Labels, Hilfetexte und `order` stehen hier im
// Code und werden nach `default_props_schema` geschrieben. Inferenz bleibt
// nur noch Fallback für Seiten ohne eigenes Schema.
//
// REGELN
// - `order` an JEDEM Eintrag, auch in Gruppen und Repeater-Items. Zehnerschritte
//   (10, 20, 30 …), damit später etwas dazwischen passt.
// - `label` auf Deutsch, so wie es das Content-Team nennen würde — nicht der
//   Key. Kein „Title Line 1", sondern „Überschrift, Zeile 1".
// - `description` sagt, WO das auf der Seite landet und was es bewirkt. Ein
//   Satz. Weglassen, wenn das Label schon alles sagt.
// - `advanced: true` für alles, was inhaltlich nichts entscheidet: Anker-Links,
//   Alt-Texte, Bild-Pfade mit Fallback, Zeilenzahlen, technische IDs, ISO-Daten.
// - `itemTitleKey` an jedem Repeater, sonst heißen die Einträge „Eintrag 1..n".
// - Jeder Key aus den Code-Defaults (lib/site/*-content.ts) MUSS vorkommen,
//   sonst fällt das Feld im Editor auf ein rohes JSON-Feld zurück.
// ---------------------------------------------------------------------------
import type { BuilderPropsSchema } from "@/lib/page-builder/types";

export type PageSchema = BuilderPropsSchema;

/** Schema-Registry: Slug → handgeschriebenes Schema. */
export type PageSchemaMap = Record<string, PageSchema>;
