// ---------------------------------------------------------------------------
// Registry der handgeschriebenen Editor-Schemas — Seiten UND Komponenten.
// Regeln und Begründung: ./types.ts
//
// EINE Regel im ganzen Repo: **Code, wenn vorhanden; sonst DB; sonst Inferenz.**
// Beide Auflöser unten implementieren genau diese Kette, sonst nichts. Vorher
// galt sie gegenläufig — für Seiten gewann der Code, für Komponenten die DB —
// und wer die eine Hälfte kannte, lag bei der anderen falsch.
// ---------------------------------------------------------------------------
import type { PageSchemaMap } from "./types";
import type { BuilderProps, BuilderPropsSchema } from "@/lib/page-builder/types";
import {
  inferPropsSchemaFromProps,
  normalizePropsSchema,
} from "@/lib/page-builder/props-schema";

import { HOME_SCHEMA } from "./home";
import { KONTAKT_SCHEMA } from "./kontakt";
import { TERMINE_SCHEMA } from "./termine";
import { PROJEKTE_SCHEMA } from "./projekte";
import { EVENTS_SCHEMA } from "./events";
import { LEISTUNGEN_PAGE_SCHEMA } from "./leistungen";
import { UEBER_MICH_PAGE_SCHEMA } from "./ueber-mich";
import { FAQ_PAGE_SCHEMA } from "./faq";
import { COMPONENT_SCHEMAS } from "./components";

export const PAGE_SCHEMAS: PageSchemaMap = {
  home: HOME_SCHEMA,
  kontakt: KONTAKT_SCHEMA,
  termine: TERMINE_SCHEMA,
  projekte: PROJEKTE_SCHEMA,
  events: EVENTS_SCHEMA,
  leistungen: LEISTUNGEN_PAGE_SCHEMA,
  "ueber-mich": UEBER_MICH_PAGE_SCHEMA,
  faq: FAQ_PAGE_SCHEMA,
};

export { COMPONENT_SCHEMAS };

/**
 * Die eine Regel, an einer Stelle: Code → DB → Inferenz.
 *
 * `fallbackProps` ist der Notnagel. `inferPropsSchemaFromProps` rät den Feldtyp
 * aus dem Beispielwert und benutzt den humanisierten Key als Label — sie kennt
 * weder Gruppen (Objekte werden `json`, im Editor ein rohes JSON-Textfeld) noch
 * `order`, `advanced`, `select`-Optionen oder `itemTitleKey`. Sie darf deshalb
 * nur greifen, wenn es NICHTS zu lesen gibt:
 *
 *  - im Admin frisch angelegte Seiten/Komponenten, bevor jemand ein Schema pflegt,
 *  - eine Code-Komponente, deren Schema noch fehlt — `pnpm check schema-coverage`
 *    meldet genau diesen Fall rot, die Inferenz hält den Editor nur so lange
 *    benutzbar, bis das Schema da ist.
 *
 * Sie wird nie persistiert. Wer sie im Editor sieht (Labels = Keys), hat ein
 * fehlendes Schema vor sich, keinen Zustand zum Behalten.
 */
function resolve(
  handwritten: BuilderPropsSchema | undefined,
  dbSchema: unknown,
  fallbackProps?: BuilderProps,
): BuilderPropsSchema {
  const resolved = normalizePropsSchema(handwritten ?? dbSchema);
  if (Object.keys(resolved).length > 0 || !fallbackProps) return resolved;
  return inferPropsSchemaFromProps(fallbackProps);
}

/**
 * Editor-Schema einer Seite auflösen.
 *
 * Code gewinnt. `pages.default_props_schema` ist der Fallback für Seiten, die
 * es im Code nicht gibt — Builder-Seiten, die im Admin entstehen
 * (`/admin/pagebuilder` schreibt die Spalte beim Anlegen).
 */
export function resolvePageSchema(
  slug: string,
  dbSchema: unknown,
  fallbackProps?: BuilderProps,
): BuilderPropsSchema {
  return resolve(PAGE_SCHEMAS[slug], dbSchema, fallbackProps);
}

/**
 * Editor-Schema einer Komponente auflösen. Spiegelbild von `resolvePageSchema`.
 *
 * Code gewinnt: ein Prop-Schema beschreibt, welche Props die Komponente LIEST —
 * eine Eigenschaft des Codes, keine Redaktionsentscheidung. Wer im Admin ein
 * Feld ergänzt, das die `.tsx` nicht liest, baut Props, die nirgends ankommen.
 * `components.props_schema` ist der Fallback für Komponenten, die im Admin
 * entstehen (`render_mode = 'html'`) — die haben keinen Code, von dem sie
 * abweichen könnten.
 */
export function resolveComponentSchema(
  key: string,
  dbSchema: unknown,
  fallbackProps?: BuilderProps,
): BuilderPropsSchema {
  return resolve(COMPONENT_SCHEMAS[key], dbSchema, fallbackProps);
}
