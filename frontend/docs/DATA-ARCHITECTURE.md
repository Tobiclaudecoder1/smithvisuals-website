# Datenarchitektur: Ist-Zustand und Zielmodell

**Stand:** 2026-07-27
**Status:** Architekturreferenz; das Zielmodell ist noch nicht implementiert
**Umsetzungsreihenfolge:** [ROADMAP.md](./ROADMAP.md)

> **Teilweise überholt — vor der Supabase-Migration geschrieben.**
> Die Pagebuilder-Analyse (Tabellen, Content-Pfade, Zielmodell für `pages`,
> `page_sections`, `components_section`) gilt unverändert. Was nicht mehr
> stimmt:
>
> | Aussage im Dokument | Realität |
> |---|---|
> | Supabase-Instanz, Supabase Auth, Supabase Storage | Postgres via Drizzle, better-auth (`auth_user.role`), MinIO. |
> | RLS-Policies erlauben öffentliche Reads (Abschnitt „Öffentliche sensible Daten") | RLS gibt es nicht mehr — die 139 Policies sind weg. Autorisierung liegt komplett im Anwendungscode: `lib/admin/require-admin.ts` + `pnpm check guards`. **Jede neue Query braucht ihre eigene Prüfung.** |
> | `scripts/db-init.ts` / `db:init`-Command | Gelöscht. Seed läuft als Phase 3 von `npm run db:setup` aus `lib/db/seed.sql`. |
> | Schema-Snapshot `supabase/setup.sql` | Gelöscht. Quelle ist `lib/db/schema/`, generierte SQL in `lib/db/migrations/`. |

## Zweck

Dieses Dokument trennt:

1. was Anwendung und SQL heute tatsächlich tun;
2. welche Probleme daraus entstehen;
3. welcher Datenvertrag nach der Roadmap gelten soll.

Es ersetzt keine Migration. Aussagen zum Ist-Zustand beziehen sich auf den Repository-Stand.

## Ist-Zustand

### Pagebuilder-Beziehungen

```mermaid
flowchart LR
  R[Code-Registry<br/>Renderer + Defaults] --> SYNC[sync-builder-components]
  SYNC --> C[(components<br/>globale Defaults + Schema)]
  P[(pages<br/>Metadaten + Page-Defaults)] --> S[(page_sections<br/>Layout)]
  S --> I[(components_section<br/>Instanz-Props + Layout)]
  C --> I
  P --> CP[Code-Seiten]
  S --> EX[Builder-Extras in Code-Seiten]
  I --> EX
  P --> BP[Builder-Seiten]
  S --> BP
  I --> BP
  R --> BP
```

### Zuständige Tabellen

| Tabelle | Aktuelle Aufgabe | Auffälligkeit |
|---|---|---|
| `pages` | Slug, Titel, Status, Seitentyp, Page-Defaults, i18n-Map und Page-Layout | Metadaten, Code-Seiten-Content und Builder-Identität sind vermischt. |
| `page_sections` | Reihenfolge und zahlreiche Desktop-/Mobile-Layoutfelder | Sehr breit; Layout und Struktur in einer Tabelle. |
| `components_section` | Komponenteninstanz, Zuordnung zur Sektion, Instanz-Props und Layout | Der Name beschreibt eine Junction, tatsächlich ist es die Blockinstanz. |
| `components` | Globaler Katalog, globale Content-Defaults, Schema, HTML und Source Code | Überlappt mit der Code-Registry und kann Inhalte seitenübergreifend verändern. |
| `component_configs` | Weitere benannte Komponenten-Konfigurationen | Dritter komponentenbezogener Konfigurationsbegriff ohne aktiven Anwendungs-Owner. |
| `page_seo` | SEO je Route | 1:1-Seitendaten werden über einen duplizierten Route-String verbunden. |
| `system_settings` | Globale Einstellungen und Modultoggles | Installationszustand und Konfiguration sind vermischt. |

Wichtige Fremdschlüssel und `components.key` sind nullable, obwohl der Code sie voraussetzt. (Eindeutige Constraints je Parent für Sortierungen kamen mit `0004_page_builder_unique_keys.sql` teilweise nach.)

### Effektive Content-Pfade

#### Builder-Seite

1. `pages` wird über `slug + page_type + published` geladen.
2. `page_sections` und `components_section` werden separat gelesen.
3. Die Instanz erhält `components.default_props` plus `components_section.instance_props`.
4. Der Renderer legt zusätzlich Registry-Defaults darunter.
5. Runtime-CSS wird aus Seiten-, Sektions- und Instanzfeldern erzeugt.

Zuständige Dateien:

- `lib/page-builder/get-page-by-slug.ts`
- `lib/page-builder/repository.ts`
- `components/pagebuilder/view/builder-page-view.tsx`
- `components/pagebuilder/shared/component-registry.tsx`
- `lib/page-builder/runtime-css.ts`

Der dynamische Builder lädt derzeit keine locale-spezifischen Komponenten-Defaults. Das Sprachverhalten unterscheidet sich deshalb von Code-Seiten.

#### Code-Seite

1. Eine feste Next.js-Route rendert eigenes TSX.
2. Code-Defaults werden mit `pages.default_props` zusammengeführt.
3. `default_props_i18n[locale]` wird als Sprach-Overlay gelesen.
4. `widgetOrder` und `sectionVisibility` steuern feste Code-Sektionen.
5. Zusätzliche Datensätze aus `page_sections/components_section` können als „Builder Extras“ eingehängt werden.

Zuständige Dateien:

- `app/(landing)/page.tsx`
- `app/(default)/about-me/page.tsx`
- `lib/page-builder/props-store.ts`
- `lib/site/page-sections.ts`
- `lib/site/builder-extras.tsx`
- `components/site/page-sections-renderer.tsx`

#### Redaktionelle Schreibpfade

| Oberfläche | Schreibt primär | Semantik |
|---|---|---|
| Visueller Builder | `pages`, `page_sections`, `components_section.instance_props` | Instanzbezogen, aber über mehrere nicht atomare Operationen. |
| Prop Manager / Seiteneditor | `pages.default_props` und teilweise `components.default_props` | Kann Komponenteninhalt global statt nur auf einer Seite verändern. |
| Komponenten-Editor | `components` inkl. Defaults, Schema, HTML/Source | Verändert Definition und globalen Content in einem Datensatz. |
| Inline Edit | Page- oder Komponenten-Defaults | Muss selbst auflösen, wo eine sichtbare Gruppe gespeichert ist. |

Der visuelle Editor sendet die bereits aus globalen Defaults und Overrides aufgelösten Props zurück. Beim ersten Save werden vermeintliche Overrides dadurch zu vollständigen Instanz-Snapshots. Der vereinfachte Seiteneditor ordnet Instanzen zudem über den Komponenten-Key statt ausschließlich über die stabile Instanz-ID zu; derselbe Blocktyp kann so nicht zuverlässig mehrfach unabhängig bearbeitet werden.

### Datenbank-Bootstrap

Ein Prozess, eine Quelle:

- `lib/db/schema/` (Drizzle, TypeScript) ist die Single Source of Truth.
- `npm run db:migrate` generiert daraus die SQL in `lib/db/migrations/` und spielt sie ein.
- `npm run db:setup` spielt die vorhandenen Migrationen ein, verifiziert 15 Kerntabellen und seedet `lib/db/seed.sql` (54 Tabellen insgesamt).
- `npm run db:reset` droppt `public` **und** das `drizzle`-Journal.

Den früheren Schema-Snapshot (`supabase/setup.sql`) und die daraus folgende Drift zwischen Snapshot, Migrationen und Runtime gibt es nicht mehr — er ist geloescht, und die Supabase-SQL-Historie ebenfalls.

`lib/db/seed.sql` benutzt feste IDs, ohne die zugehörigen Identity-Sequenzen anschließend zu setzen — das ist der verbliebene Bootstrap-Defekt.

### Aktuell belegte Risiken

| Risiko | Beleg im Repository | Auswirkung |
|---|---|---|
| ~~Schema-Drift~~ (erledigt) | Historisch: Snapshot, Migrationen, Setup-Prüfung und Runtime hatten verschiedene Stände. `lib/db/schema/` ist jetzt die einzige Quelle. | — |
| Nicht atomarer Save | `lib/page-builder/api/save-page.ts` upsertet und löscht Seite, Sektionen und Instanzen nacheinander. | Ein Fehler kann einen partiellen oder geleerten Stand hinterlassen. |
| Instabile neue IDs | Server erzeugt fehlende Stable IDs, gibt sie dem Editor aber nicht zurück. | Wiederholte Saves derselben Sitzung können Datensätze neu erzeugen. |
| Mehrere Sources of Truth | Registry, `components`, Migrationen und Seed halten Defaults/Schemas/Keys. | Keys und Props driften; Änderungen sind schwer vorhersehbar. |
| Globaler Seiteneffekt | Seiteneditor schreibt Builder-Gruppen teilweise nach `components.default_props`. | Eine Änderung auf Seite A kann Seite B verändern. |
| Nicht renderbare Seeds | 125 Seed-Komponenten stehen 64 Registry-Komponenten gegenüber. | Komponenten existieren in Daten/Editor, besitzen aber keinen Renderer. |
| Uneinheitliches i18n | Code-Seiten lesen Locale-Overlays; reiner Builder-Pfad nicht. | Sprachverhalten hängt vom Seitentyp ab. |
| Sonderpfade | Page Types, feste Code-Routen und Builder Extras koexistieren. | Navigation, SEO, Sitemap, Editor und Renderer verzweigen mehrfach. |
| Freies Runtime-Markup | `template_html`, `source_code`, Runtime-Tailwind und Raw CSS sind Modellbestandteil. | Große Sicherheits-, Preview- und Wartungsoberfläche. |
| ~~Öffentliche sensible Daten~~ (erledigt) | Historisch: RLS-Policies erlaubten Reads auf Invite Keys, Message-Refs und aktive Komponenten samt Source. Die Policies sind entfernt, die Reads laufen jetzt über geguardete Server-Pfade. | — |
| Unvollständiger Export | Der App-Export enthält `pages`, aber nicht alle Buildertabellen/Relationen. | Eine Builder-Seite lässt sich aus dem Export nicht rekonstruieren. |
| Untypisierte DB-Clients | Queries werden vielfach manuell gecastet. | Abweichende Tabellen-/Spaltennamen fallen erst zur Laufzeit auf. |
| Modulballast | Core-Setup erwartet Shop-, Training-, Nutrition- und weitere Fachmodule. | Jede neue Instanz erbt Tabellen und Wartung ohne Bedarf. |

## Zielmodell

### Grundidee

Eine CMS-Seite ist ein Aggregat. Der Editor lädt es vollständig, verändert es vollständig und veröffentlicht einen vollständigen Stand. Relationale Tabellen bleiben dort, wo Daten einzeln gesucht oder referenziert werden müssen; die Blockstruktur einer Seite wird als validiertes Dokument gespeichert.

```mermaid
flowchart LR
  REG[Code-Registry<br/>Schema + Renderer + Migration] --> E[Ein Editor]
  E -->|atomic save + revision| D[(page_documents<br/>draft_document)]
  D -->|atomic publish| PUB[(published_document)]
  PUB --> V[Ein Block-Renderer]
  V --> WEB[Öffentliche Seite]
  D --> PREVIEW[Preview]
  PREVIEW --> V
  P[(pages<br/>Pfad + Zustand)] --> D
```

### Core-Tabellen

#### `pages`

Verantwortet nur Identität und Routing.

| Feld | Bedeutung |
|---|---|
| `id uuid` | Stabile Seiten-ID |
| `path text unique` | Kanonischer Pfad, etwa `/`, `/about`, `/services/example` |
| `state text` | `active` oder `archived`; Publish liegt im Dokument |
| `created_at`, `updated_at` | technische Zeitstempel |

`page_type`, Layout, Page-Props und kundenbezogene Kategorien gehören nicht in diese Tabelle. Fachobjekte wie Blogposts bleiben in ihrem Modul.

#### `page_documents`

Verantwortet Content und Veröffentlichungsstand pro Sprache.

| Feld | Bedeutung |
|---|---|
| `page_id uuid` | FK auf `pages`, `ON DELETE CASCADE` |
| `locale text` | normalisierter Locale-Key |
| `title text` | lokalisierter Seitentitel |
| `draft_document jsonb` | aktueller Editorstand |
| `published_document jsonb null` | letzter öffentlicher Stand |
| `schema_version integer` | Version des Dokumentvertrags |
| `revision integer` | Optimistic-Locking-Zähler |
| `published_at timestamptz null` | Zeitpunkt der letzten Veröffentlichung |

Primärschlüssel ist `(page_id, locale)`. JSONB-Checks sichern die Objektform und `blocks`-Liste; die vollständige Prüfung erfolgt mit dem versionierten Runtime-Schema vor Save und Publish.

#### Weitere Core-Daten

- `nav_items`: Navigation; interne Ziele referenzieren nach Möglichkeit `page_id`, externe URLs bleiben ausdrücklich extern.
- `site_settings`: kleine globale, validierte Bereiche; keine Modultabellenattrappe.
- better-auth plus ein klarer serverseitiger Admin-Rollenvertrag (`auth_user.role`, geprüft in `lib/admin/require-admin.ts`).
- SEO wird je Sprachdokument gespeichert oder eindeutig über `page_id + locale` referenziert, nicht über duplizierte Route-Strings.
- Medien liegen in MinIO (S3-kompatibel); Metadaten erhalten nur bei Suche, Credits oder Ownership eine Tabelle.

### Page-Document-Vertrag

```json
{
  "schemaVersion": 1,
  "seo": {
    "title": "Seitentitel",
    "description": "Neutrale Beschreibung",
    "noIndex": false
  },
  "blocks": [
    {
      "id": "9bd60fe8-0c96-4d7a-92de-cc6dd897de15",
      "type": "hero",
      "props": {
        "eyebrow": "Willkommen",
        "title": "Eine klare Startseite",
        "text": "Inhalte lassen sich im Editor ändern."
      },
      "settings": {
        "container": "wide",
        "spaceBefore": "none",
        "spaceAfter": "xl",
        "visibility": {
          "mobile": true,
          "desktop": true
        }
      }
    }
  ]
}
```

Regeln:

- `blocks` ist in v1 flach und geordnet.
- `id` bleibt über Saves stabil.
- `type` muss in der Code-Registry existieren.
- `props` wird gegen das Komponentenschema validiert.
- `settings` akzeptiert nur gemeinsame, kuratierte Tokens.
- Unbekannte Felder werden nicht stillschweigend ausgeführt.
- Jede Dokumentmigration erhöht `schemaVersion` und ist separat testbar.

### Komponentenvertrag

Jede Komponente exportiert sinngemäß ein Manifest:

```ts
type ComponentDefinition<TProps> = {
  key: string;
  schemaVersion: number;
  schema: RuntimeSchema<TProps>;
  defaults: TProps;
  category: string;
  render: React.ComponentType<TProps>;
  migrate?: (input: unknown, fromVersion: number) => TProps;
};
```

Die Registry wird aus diesen Manifesten generiert. Eine DB-Tabelle darf daraus später Suchmetadaten spiegeln, ist dann aber ein löschbarer Index und niemals Content- oder Schemaquelle.

### Warum ein Dokument statt `page_blocks`

Der aktuelle Editor und Renderer laden bereits immer eine komplette Seite. Es gibt keine belegte Core-Abfrage wie „finde alle Hero-Blöcke über alle Seiten“, die eine relationale Zeile pro Block rechtfertigt.

Das Dokumentmodell bietet:

- einen atomaren Save;
- stabile Reihenfolge und IDs im selben Vertrag;
- einfachen Draft-/Published-Snapshot;
- lokale Schema-Migrationen;
- keine Join-, Delete-Rest- oder Default-Merge-Kaskade.

Falls später echte blockbezogene SQL-Abfragen oder beliebig tiefe Baumstrukturen nötig werden, ist eine einzelne `page_blocks`-Tabelle die Ausweichoption. Sie ersetzt dann `page_sections + components_section`, nicht ergänzt sie.

### Save- und Publish-Vertrag

#### Draft speichern

1. Admin-Rolle prüfen.
2. Dokument und Blöcke validieren/migrieren.
3. Erwartete `revision` mit der gespeicherten Revision vergleichen.
4. In einem Update `draft_document` schreiben und `revision` erhöhen.
5. Bei Konflikt `409` mit aktuellem Revisionsstand liefern.

#### Veröffentlichen

1. Admin-Rolle und Revision prüfen.
2. Draft erneut validieren.
3. In einer Transaktion `published_document = draft_document` und `published_at = now()` setzen.
4. Nur den betroffenen Page-/Locale-Cache invalidieren.

Die öffentliche Seite liest nie den Draft. Ein fehlgeschlagener Save oder Publish verändert keinen sichtbaren Teilstand.

## Modulgrenzen

| Bereich | Ziel |
|---|---|
| Core | Pages/Documents, Navigation, Site Settings, SEO, Auth/Admin, RLS |
| `forms/contact` | Formschemas, Requests, Nachrichten, Mail-Zustellung |
| `blog` | Posts, Kategorien, Zuordnung |
| `events/booking` | Events, Slots, Registrierungen, Buchungen, Zahlungen |
| `newsletter` | Subscriber, Kategorien, Kampagnen, Mail-Templates |
| `shop` | Produkte, Orders, Discounts, Stripe |
| `quiz` | Quizzes, Fragen, Resultatbänder |
| `qr` | Codes, Scans, QR-Analytics |
| `analytics` | Pageviews und abgeleitete Kennzahlen |
| `testimonials` | Nur eigenes Modul, falls normale Page-Blöcke nicht reichen |
| Remove | Training, Nutrition, Kcal und rein kundenspezifische Tabellen/Seeds |

Ein Modul darf Fachdaten über einen registrierten Block darstellen. Das Page Document speichert dabei nur Filter und Anzeigeoptionen, nicht kopierte Event- oder Blogdatensätze.

## Migrationsstrategie

### Expand

- Neue Tabellen und Validatoren additiv anlegen.
- Legacy-Tabellen unverändert lassen.
- Dry-run-Konverter erzeugt Page Documents und Bericht zu unbekannten Keys/Props.

### Pilot

- Eine neutrale Referenzseite migrieren.
- Neuer Reader/Editor nur für diese Seite aktivieren.
- Daten-, Screenshot- und Locale-Vergleich durchführen.

### Backfill

- Alle unterstützten Seiten deterministisch konvertieren.
- Effektive Props explizit ins Dokument schreiben.
- Nicht unterstützte Raw-HTML-/CSS-Fälle blockieren oder bewusst als Developer-Block markieren.

### Cutover

- Kurzes Schreibfenster schließen.
- Delta-Backfill und Validierung ausführen.
- Neuen Reader pro Seite und schließlich global aktivieren.

### Contract

- Legacy zunächst read-only behalten.
- Nach Abnahme vollständigen Export erstellen.
- Erst dann alte Reader, Spalten und Tabellen in einer getrennten destruktiven Migration entfernen.

## Invarianten

- Eine sichtbare Inhaltsänderung gehört genau zu einem `page_documents`-Datensatz.
- Ein Block-Key ist registriert oder der Save wird abgelehnt.
- Draft und Published sind getrennt.
- Jede Mutation prüft serverseitig die Admin-Rolle.
- Service Role erreicht nie den Browser.
- Core-Migrationen legen keine optionalen Fachtabellen an.
- Seed-Daten sind neutral, minimal, sequenzsicher und ohne personenbezogene Inhalte.
- Schema, generierter Snapshot, DB-Typen und Anwendungscode werden gemeinsam geprüft.
