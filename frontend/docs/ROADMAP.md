# NextCMS Template Roadmap

**Stand:** 2026-07-27
**Status:** Page-Document-Cutover aktiv; physischer Legacy-Schema-Abbau noch ausstehend
**Datenmodell:** [DATA-ARCHITECTURE.md](./DATA-ARCHITECTURE.md)

> **Teilweise überholt — vor der Supabase-Migration geschrieben.**
> Ziele, Nicht-Ziele und die Pagebuilder-Analyse gelten unverändert. Der
> Backend-Teil ist erledigt bzw. anders gelöst als hier geplant:
>
> | Aussage im Dokument | Realität |
> |---|---|
> | Supabase-Migrationen als kanonische Schemaquelle (Phase 5) | `lib/db/schema/` (Drizzle) ist die Single Source of Truth, `drizzle-kit` generiert `lib/db/migrations/`. Die Supabase-SQL-Historie ist ersatzlos geloescht. |
> | `supabase/setup.sql`-Snapshot und Drift-Prüfung | Es gibt keinen Snapshot mehr. Fresh Install = Migrationen replayen (`npm run db:setup`, 54 Tabellen). |
> | RLS-Policies schließen / prüfen (RLS-01, QA-01, Phase 0) | RLS existiert nicht mehr. Autorisierung liegt komplett im Anwendungscode; Absicherung über `lib/admin/require-admin.ts` + `pnpm check guards`. **Jede neue Query braucht ihre eigene Prüfung.** |
> | Supabase-`Database`-Typen generieren | Drizzle leitet die Typen aus dem Schema ab, kein Codegen-Schritt nötig. |
> | Supabase Auth / Supabase Storage | better-auth (`auth_user.role`) und MinIO über `@aws-sdk/client-s3`. |
>
> Ein unabhängiges Security-Audit nach der Migration fand keine
> Critical/High-Befunde: 84 Server Actions alle geguarded, Cross-User-Zugriff
> mit exakter Ownership-Gleichheit geschlossen, Brute-Force begrenzt ohne
> Admin-Lockout, Registrierungs-Kill-Switch und First-User-Bootstrap auf
> beiden Sign-up-Pfaden korrekt.

## Ziel

Aus dem übernommenen Kundenprojekt entsteht ein kleines, neutrales CMS-Template:

- Eine frische Installation enthält keine Kunden-, Partei- oder Coaching-Inhalte.
- Redakteure erstellen, bearbeiten, übersetzen, prüfen und veröffentlichen Seiten in einem einzigen Editor.
- Eine Seite hat genau eine verständliche Content-Quelle.
- Der Core enthält nur CMS, Navigation, Einstellungen, SEO und Admin-Zugriff.
- Blog, Formulare, Events, Buchung, Newsletter, Shop, Quiz, QR und Analytics sind optionale Module.
- Datenbank, Seed und Anwendungscode lassen sich reproduzierbar gemeinsam prüfen.

Die Roadmap priorisiert Verständlichkeit, Datensicherheit und einen rückrollbaren Migrationspfad vor maximaler Gestaltungsfreiheit.

## Nicht-Ziele

- Kein freies Figma-ähnliches Canvas mit beliebig verschachtelten Layouts.
- Kein kundenspezifisches Demo-Portal im Core.
- Kein zur Laufzeit editierbarer React-/TypeScript-Quellcode.
- Kein unbegrenztes HTML oder CSS für normale Redakteursrollen.
- Keine dauerhafte parallele Pflege alter und neuer Pagebuilder-Modelle.
- Keine automatische destruktive Migration einer bestehenden Instanz ohne Export und Rollback.

## Warum wir umbauen

Der aktuelle Bestand besitzt mehrere überlappende Wahrheiten:

- Code-Seiten beziehen Inhalte aus Code-Defaults und `pages.default_props`.
- Builder-Seiten liegen verteilt in `pages`, `page_sections`, `components_section` und `components`.
- Zusätzliche Builder-Sektionen können wiederum in Code-Seiten eingebettet werden.
- Der visuelle Builder speichert Instanz-Props; andere Editoren schreiben teilweise globale Komponenten-Defaults.
- Registry, Datenbank-Seed und Migrationen enthalten unterschiedliche Komponenten-Stände.

Konkrete Befunde:

- (historisch) `supabase/setup.sql` enthielt 61 Public-Tabellen und weiterhin 18 Training-/Nutrition-Tabellen, obwohl die aktuelle Drop-Migration sie entfernt.
- (historisch) Der Anwendungscode las Layoutspalten, die im Schema-Snapshot fehlten. Mit `lib/db/schema/` als einziger Quelle kann das nicht mehr auseinanderlaufen.
- (historisch) Zwei Supabase-Migrationen teilten sich den Versionspräfix `20260621120000`. Drizzle nummeriert fortlaufend, das Problem entfällt.
- Der Builder-Save verändert Seite, Sektionen und Instanzen in mehreren Requests ohne gemeinsame Transaktion oder Versionsprüfung.
- Der vereinfachte Seiteneditor lädt Instanzdaten, schreibt Builder-Gruppen aber teilweise nach `components.default_props`; eine Änderung kann dadurch andere Seiten beeinflussen.
- Die Code-Registry registriert 64 Komponenten, der Seed enthält 125 Komponenten-Zeilen; 63 Seed-Keys haben keinen Renderer.
- Der visuelle Builder umfasst über 2.200 Zeilen, der Komponenten-Editor über 1.500 Zeilen.
- Der Seed nutzt feste Identity-IDs ohne Sequenzkorrektur und enthält weiterhin branchenspezifische Inhalte.
- (historisch) RLS erlaubte öffentliche Tabellen-Reads auf aktive Invite Keys, Message-Referenzen und Komponenten inklusive Runtime-Source. RLS ist entfernt; diese Reads laufen jetzt über geguardete Server-Pfade.
- (erledigt) README und Route-Dokumentation beschrieben nicht vorhandene Scripts, Spalten und Auth-Verhalten. README, beide CLAUDE.md und `.env.example` wurden gegen einen realen Fresh-Install-Durchlauf nachgezogen.

Die Datenflüsse und zuständigen Dateien stehen im [Ist-Modell](./DATA-ARCHITECTURE.md#ist-zustand).

## Leitentscheidungen

### 1. Eine Seite ist ein Dokument

Editor und Renderer laden und speichern eine komplette Seite. Deshalb wird die Blockstruktur als versioniertes JSONB-Dokument pro Seite und Sprache gespeichert:

```text
pages 1 ── n page_documents
                 ├── draft_document
                 └── published_document
```

Das Dokument enthält eine geordnete, zunächst flache Liste validierter Blöcke. Ein Block besitzt `id`, `type`, `props` und begrenzte `settings`.

### 2. Komponenten werden im Code definiert

Die Code-Registry ist die einzige Quelle für Renderer, Prop-Schema, neutrale Startwerte, Kategorie, Editor-Fähigkeiten und Schema-Version. Die Datenbank speichert Seiteninhalte, aber keine zweite veränderbare Kopie der Komponenten-Definition.

Wiederverwendbare Inhaltsvorlagen heißen später ausdrücklich `presets`; sie werden nicht mit globalen Komponenten-Defaults verwechselt.

### 3. Ein Editor, ein Save-Pfad, ein Renderer

`/admin/seiten` wird der einzige redaktionelle Einstieg. Prop Manager und globale Komponenten-Inhalte entfallen. Vorschau und öffentliche Ausgabe benutzen denselben Renderer; nur die Dokumentquelle unterscheidet sich (`draft` gegen `published`).

### 4. Layout über Tokens

Redakteure wählen begrenzte Werte wie Containerbreite, Abstand, Hintergrund und Sichtbarkeit. Desktop-/Mobile-Rohspalten und freies CSS werden nicht als Standardmodell fortgeführt.

### 5. Migrationen sind kanonisch

**Erledigt, anders gelöst:** `lib/db/schema/` (Drizzle) ist die einzige handgepflegte Schemaquelle, `drizzle-kit` generiert `lib/db/migrations/`. Kein Snapshot, keine Drift-Prüfung nötig. Offen bleibt nur: Historie für Template v1 in eine saubere Baseline konsolidieren, bestehende Instanzen bekommen eine getrennte Upgrade-Migration.

### 6. Core zuerst, Module ausdrücklich

Eine Core-Installation bringt nur universelle CMS-Funktionen mit. Jedes optionale Modul besitzt eigene Migrationen, Seeds, Routen, Admin-Navigation und Tests. „Deaktiviert“ bedeutet nicht installiert, nicht nur im Menü versteckt.

## Anforderungen

| ID | Muss nach der Roadmap wahr sein |
|---|---|
| BAS-01 | Schema, Seed und Anwendungscode bilden reproduzierbar denselben Stand ab. |
| BAS-02 | Core, optionale Module und Altlasten sind vollständig klassifiziert. |
| CNT-01 | Core-Code, Seed, Assets und Doku enthalten keine kunden- oder branchenspezifischen Inhalte. |
| CMP-01 | Der Core besitzt einen kleinen, kuratierten und vollständig renderbaren Komponenten-Katalog. |
| PB-01 | Eine Komponentendefinition hat genau eine kanonische Quelle im Code. |
| PB-02 | Eine Seite und ihre Sprachvarianten haben genau eine kanonische Content-Quelle. |
| PB-03 | Draft, Preview und Publish verwenden ein versioniertes, validiertes Dokument. |
| PB-04 | Speichern und Veröffentlichen sind atomar und erkennen konkurrierende Änderungen. |
| UX-01 | Redaktionelle Seitenarbeit findet in einem Editor statt. |
| UX-02 | Home, Standard- und bisherige Service-Seiten benutzen denselben Vertrag und Renderer. |
| DB-01 | Eine Core-Installation erzeugt nur die notwendigen CMS-Tabellen. |
| MOD-01 | Optionale Features sind als unabhängig installierbare Module gekapselt. |
| MIG-01 | Bestehende Seiten werden nachvollziehbar, prüfbar und rückrollbar migriert. |
| SEC-01 | Bekannte öffentliche Datenlecks sind geschlossen und jeder Admin-Schreibpfad prüft die Admin-Rolle. |
| QA-01 | Fresh Install, Migration, Editor, Publish und Rendering sind automatisiert geprüft. Für Autorisierung tritt `pnpm check guards` (+ die übrigen `check:*`) an die Stelle der RLS-Prüfung. |

## Phase 0 — Bestand schützen und Baseline herstellen

**Ziel:** Wir können den aktuellen Stand reproduzieren, bekannte Datenlecks sind geschlossen und Änderungen lassen sich gegen feste Fixtures messen.

**Abhängigkeiten:** keine
**Anforderungen:** BAS-01, BAS-02, SEC-01

### Lieferumfang

- Vollständigen Datenbank- und Storage-Export mit Sequenzen für jede zu migrierende Instanz testen.
- Tabellen, Routen, Komponenten, Assets und Admin-Bereiche als `core`, `optional` oder `remove` klassifizieren.
- Aktuelle Migrationen auf einer leeren lokalen Datenbank ausführen und gegen einen generierten Schema-Dump vergleichen.
- Doppelte Migrationsversion bereinigen; entfernte Tabellen und fehlende Spalten im Bootstrap korrigieren.
- `db:setup`, `db:reset`, README und `package.json` auf einen tatsächlich vorhandenen Command-Vertrag bringen.
- Festen Identity-Seed durch Natural-Key-Upserts ersetzen oder Sequenzen sicher korrigieren.
- Kleinen technischen Fixture-Seed für Code-Seite, Builder-Seite und Sprachvariante anlegen.
- Characterization-, Registry/Katalog-, Save-Rollback- und Locale-Tests erstellen.
- ~~Öffentliche RLS-Reads auf Invite Keys, Message-Referenzen und Runtime-Source sofort schließen.~~ Erledigt mit der Supabase-Migration: RLS ist weg, die Pfade sind serverseitig geguarded.
- Alle Admin-Mutationen inventarisieren und auf den gemeinsamen Rollencheck bringen.
- Bis zum Cutover keine neuen Features in Legacy-Props oder Legacy-Layoutspalten ergänzen.

### Exit-Kriterien

1. Eine leere Datenbank lässt sich mit einem dokumentierten Command aufbauen.
2. Ein Drift-Check meldet zusätzliche oder fehlende Tabellen, Spalten, Constraints und Policies.
3. Die vom Builder gelesenen und geschriebenen Felder existieren im erzeugten Schema.
4. Die Core/Optional/Remove-Matrix hat keine ungeklärten Einträge.
5. Die drei Referenzseiten rendern vor und nach Änderungen vergleichbar.
6. Anonyme und normale Benutzer können weder sensible Tabellen lesen noch Admin-Mutationen ausführen.

### Rollback

Produktivdaten werden in dieser Phase nicht strukturell migriert. Schema- und Seed-Korrekturen werden zuerst gegen neue lokale Datenbanken und Staging-Kopien validiert.

## Phase 1 — Neutraler, kleiner Komponenten-Core

**Ziel:** Eine neue Instanz startet als neutrales CMS und bietet nur einen kuratierten Komponenten-Katalog.

**Abhängigkeiten:** Phase 0
**Anforderungen:** CNT-01, CMP-01, PB-01

### Lieferumfang

- ~~Fremde Marken-, Branchen- und Personen-Copy aus Fallbacks, Seeds, Metadaten, Prompts und Doku entfernen.~~ Erledigt: Seed, Code-Defaults und Admin-Labels sind neutral; `pnpm check brand` (`scripts/check-brand.mjs`) prueft Markennamen, Marken Dritter, externe Account-URLs, Branchen-Copy und Amts-Vokabular und ist die Zusicherung dafuer.
- Kundenassets und branchenspezifische Komponenten entfernen oder in ein opt-in Beispielpaket verschieben.
- Core auf ungefähr 10–15 Bausteine reduzieren, etwa Hero, Überschrift, Rich Text, Bild/Text, Karten, Kennzahlen, Galerie, FAQ, CTA, Formular-Slot und Abstand.
- Varianten über Props statt über viele fast gleiche Komponenten abbilden.
- Pro Komponente ein Manifest mit Key, Schema-Version, Runtime-Schema, neutralen Defaults und Renderer einführen.
- Registry aus diesen Manifesten generieren; manuelle Library-Registry und DB-Schema-Autorität auslaufen lassen.
- Seed nur mit einer neutralen Draft-Startseite ausliefern; umfangreiche Demo-Inhalte sind opt-in.

### Exit-Kriterien

1. Ein automatisierter Suchlauf findet keine bekannten Markenbegriffe oder kundenspezifischen Domains im Core.
2. Jeder geseedete Komponenten-Key existiert genau einmal in der Registry und rendert.
3. Keine Core-Komponente benötigt Branchenannahmen.
4. Eine frische Instanz enthält eine neutrale, unveröffentlichte Startseite ohne personenbezogene Inhalte.
5. Eine neue Komponente benötigt keine manuell duplizierte SQL-Schemadefinition.

### Rollback

Kundeninhalte werden vorab als Export außerhalb des Core-Seeds gesichert. Komponenten werden erst entfernt, wenn Inventar und Fixtures keine Verwendung mehr zeigen.

## Phase 2 — Page-Document-Pilot

**Ziel:** Eine Pilotseite durchläuft Erstellen, Bearbeiten, Vorschau und Veröffentlichung vollständig über das neue Dokumentmodell.

**Abhängigkeiten:** Phase 1
**Anforderungen:** PB-02, PB-03, PB-04

### Lieferumfang

- `pages` auf stabile Identität und kanonischen Pfad begrenzen.
- `page_documents` für `page_id + locale`, Draft, Published, Schema-Version, Revision und Publish-Zeit einführen.
- Blockvertrag aus [DATA-ARCHITECTURE.md](./DATA-ARCHITECTURE.md#zielmodell) als TypeScript- und Runtime-Schema implementieren.
- Dokumentmigrationen über `schemaVersion` einführen.
- Save mit Optimistic Locking; Publish als atomare Kopie von Draft nach Published.
- Neutrale Pilotseite per Backfill aus `page_sections` und `components_section` erzeugen.
- Aufgelöste effektive Props vollständig ins Dokument schreiben, damit spätere Default-Änderungen keinen Inhalt verändern.
- Neuen Read-/Write-Pfad hinter einem klaren Umschalter aktivieren; Legacy bleibt während des Piloten read-only.
- Roundtrip-, Konflikt-, Locale-, Publish- und Rollback-Tests ergänzen.

### Exit-Kriterien

1. Die Pilotseite lässt sich anlegen, bearbeiten, übersetzen, previewen und veröffentlichen.
2. Ein Save verändert genau einen Dokumentdatensatz und hinterlässt bei Fehlern keinen Teilzustand.
3. Zwei parallele Saves überschreiben sich nicht unbemerkt.
4. Öffentlich wird nur `published_document` gelesen; Draft ist nur in der Preview sichtbar.
5. Export und Rückfall auf das Legacy-Fixture sind getestet.

### Rollback

Legacy-Daten bleiben unverändert. Der Umschalter kann auf den alten Reader zurückgesetzt werden; das neue Dokument ist separat entfernbar.

## Phase 3 — Ein Pagebuilder für alle CMS-Seiten

**Ziel:** Redakteure benutzen für Home und normale Inhaltsseiten denselben Editor und Renderer.

**Abhängigkeiten:** Phase 2
**Anforderungen:** UX-01, UX-02

### Lieferumfang

- Home, Standard-, bisherige Landing- und Service-Seiten in Page Documents überführen.
- Einen kanonischen `path` statt Sonderfällen aus `slug + page_type` verwenden.
- Code-Defaults, `widgetOrder`, `sectionVisibility` und Builder-Extras in Blöcke/Settings migrieren.
- `/admin/seiten` als einzige Liste und einzigen Erstell-/Bearbeitungseinstieg ausbauen.
- Globalen Prop Manager und globale Content-Defaults aus dem Redaktionsfluss entfernen.
- Editor in Blockliste, Preview, Inspector und Save-State aufteilen; Controls aus den Monolithen extrahieren.
- Blockbearbeitung stets über stabile Instanz-ID durchführen.
- Vorschau und Public Page auf denselben Renderer umstellen.

### Exit-Kriterien

1. Home und mindestens zwei normale Seiten benutzen denselben Daten-, Editor- und Renderpfad.
2. Eine Blockänderung kann keine andere Seite unbeabsichtigt verändern.
3. Redakteure müssen weder Prop Manager noch Komponenten-Defaults verstehen.
4. Page-Typ-Verzweigungen existieren für Core-Seiten nicht mehr.
5. Kein einzelnes Editor-Modul bündelt Datenzugriff, State, Preview und alle Feldtypen.

### Rollback

Jede migrierte Seite behält bis zur Abnahme ihren Legacy-Export. Der neue Reader kann pro Seite zurückfallen; neue Bearbeitung wird während eines Rollbacks gesperrt.

## Phase 4 — Schlanker Core und echte Module

**Ziel:** Eine Core-Installation enthält nur das CMS; optionale Fähigkeiten lassen sich ausdrücklich ergänzen.

**Abhängigkeiten:** Phase 3
**Anforderungen:** DB-01, MOD-01

### Lieferumfang

- Saubere Template-v1-Baseline aus den kanonischen Migrationen erzeugen.
- Core festlegen: Auth/Admin, Pages/Documents, Navigation, Site Settings, SEO und notwendige Technik.
- Legal Content als normale CMS-Seiten behandeln, nicht als paralleles Content-System.
- Module teilen: zunächst `blog`, `forms/contact`, `events/booking`, danach bei Bedarf `newsletter`, `shop`, `quiz`, `qr`, `analytics`, `testimonials`.
- Abweichende Termin-Tabellennamen (`services`, `appointment_services`, `service_slots` usw.) vor einer Modulfreigabe auf einen Vertrag bringen.
- Jedes Modul erhält Migration, optionalen Seed, Repository/API, Admin-Menü, Public Routes und Tests.
- ~~Supabase-`Database`-Typen generieren.~~ Entfällt: Drizzle leitet die Typen direkt aus `lib/db/schema/` ab, Drift fällt im `tsc`-Lauf auf.
- Modulaktivierung aus einer JSON-Einstellung in einen überprüfbaren Installationsstatus überführen.
- `db:setup`/`db:reset` um explizite Modulauswahl ergänzen; Default bleibt Core-only.

### Exit-Kriterien

1. Core-only erstellt keine Tabelle eines optionalen Moduls.
2. Jede Core-Tabelle hat Code-Owner, eine dokumentierte Autorisierungsregel im Anwendungscode und einen belegten Anwendungsfall.
3. Ein Modul kann installiert werden, ohne Pagebuilder-Daten zu verändern.
4. Admin-Navigation und Routen zeigen nur installierte Module.
5. Fresh Install funktioniert für Core-only und mindestens zwei unterstützte Modulkombinationen.

### Rollback

Modulmigrationen sind getrennt. Uninstall ist nur nach Export und ausdrücklicher Bestätigung erlaubt; Core-Migrationen löschen keine Moduldaten.

## Phase 5 — Cutover, Legacy-Abbau und Release-Gate

**Ziel:** Bestehende Daten sind sicher umgezogen; nur das neue Modell bleibt produktiv und das Template ist releasefähig.

**Abhängigkeiten:** Phase 4
**Anforderungen:** MIG-01, QA-01

### Lieferumfang

- Dry-run-Bericht: Seiten, Locales, unbekannte Komponenten, ungültige Props und nicht migrierbare Layouts.
- Vollständigen Backfill mit Counts, Checksummen und visuellen Referenz-Screenshots ausführen.
- Schreibzugriff beim finalen Cutover kurz sperren, Delta-Backfill ausführen und neuen Reader aktivieren.
- Runtime-`source_code` entfernen. Custom HTML nur als sanitiserte Entwickler-Komponente oder vollständig entfernen.
- Export/Import auf vollständige Page Documents oder relationssichere Backups umstellen.
- Legacy-Reader, Prop Manager, `components`, `page_sections`, `components_section`, alte Props-/i18n-Spalten und tote Helfer nach Abnahme entfernen.
- README, Route-Dokus, Architektur, Backup/Restore und Modul-Doku aktualisieren.
- Lint, Typecheck, Build, Migration, `check:*` (Guards, Ownership, Throttle, Roundtrip) und Browser-E2E als Release-Gates ausführen.

### Exit-Kriterien

1. Alle Seiten und Sprachvarianten stimmen in Anzahl und Inhalt mit dem Dry-run überein.
2. Es gibt keine Lese- oder Schreibreferenz auf Legacy-Buildertabellen oder globale Content-Defaults.
3. Eine frische Core-Installation und ein Upgrade-Fixture bestehen denselben Testlauf.
4. Backup, Cutover und Rollback wurden in einer Staging-Kopie durchgespielt.
5. Dokumentation beschreibt nur existierende Commands, Pfade, Spalten und Rollen.

### Rollback

Vor Cutover entsteht ein vollständiger DB-/Storage-Export. Während der Abnahme bleibt das alte Schema read-only erhalten. Erst danach folgt eine getrennte, bewusst destruktive Contract-Migration.

## Anforderungsabdeckung

| Anforderung | Phase | Status |
|---|---:|---|
| BAS-01 | 0 | Ausstehend |
| BAS-02 | 0 | Ausstehend |
| SEC-01 | 0 | Ausstehend |
| CNT-01 | 1 | Ausstehend |
| CMP-01 | 1 | Ausstehend |
| PB-01 | 1 | Ausstehend |
| PB-02 | 2 | Für Builder-Seiten umgesetzt (`page_documents` je Locale) |
| PB-03 | 2 | Für Builder-Seiten umgesetzt (validierter Draft/Published-Stand) |
| PB-04 | 2 | Umgesetzt (Transaktion + Optimistic Locking, HTTP 409) |
| UX-01 | 3 | Ausstehend |
| UX-02 | 3 | Ausstehend |
| DB-01 | 4 | Ausstehend |
| MOD-01 | 4 | Ausstehend |
| MIG-01 | 5 | Ausstehend |
| QA-01 | 5 | Ausstehend |

**Abdeckung:** 15/15 Anforderungen, keine Dubletten und keine verwaisten Anforderungen.

## Fortschritt

| Phase | Ergebnis | Status |
|---:|---|---|
| 0 | Geschützte, reproduzierbare Baseline | Nicht begonnen |
| 1 | Neutraler Komponenten-Core | Nicht begonnen |
| 2 | Page-Document-Pilot | Aktiv: Save, Editor-Read und Public-Read umgestellt |
| 3 | Einheitlicher Pagebuilder | Aktiv: ein Editor-Einstieg, Home und Builder-Seiten nutzen denselben Renderer |
| 4 | Core-/Modul-Datenbank | Nicht begonnen |
| 5 | Cutover und Release-Gate | Nicht begonnen |

## Definition of Done je Phase

- Exit-Kriterien sind durch automatisierte Checks oder nachvollziehbare Abnahme belegt.
- Neue Datenverträge besitzen Vorwärtsmigration und Rollback/Restore-Plan.
- Keine neue parallele Source of Truth wurde eingeführt.
- Doku und Commands wurden im selben Change aktualisiert.
- Keine kundenbezogenen Inhalte gelangen zurück in den Core.
- Destruktive Schritte bleiben von vorbereitenden, rückrollbaren Schritten getrennt.

## Festgelegte Defaults vor Phase 2

Nur ein konkreter Anwendungsfall sollte diese Entscheidungen ändern:

1. Blöcke sind in v1 flach geordnet; Spalten/Gruppen sind kuratierte Komponenten.
2. Deutsch bleibt Fallback-Locale, Dokumente werden pro Locale getrennt gespeichert.
3. Core-only enthält kein Kontaktformular; `forms/contact` ist das erste optionale Modul.
4. Komponenten-Defaults sind neutrale Erstellwerte im Code, keine global editierbaren Live-Inhalte.
5. Historie über Draft und letzten Published-Stand hinaus ist zunächst Export/Backup; eine Revisionstabelle folgt nur bei bestätigtem Bedarf.
