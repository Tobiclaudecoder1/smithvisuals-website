# Roadmap: Erweiterbares CMS

**Stand:** 2026-08-20  
**Status:** Planung, noch nicht implementiert

## Entscheidung

Das CMS bekommt zwei klar getrennte Erweiterungswege:

1. **Admin-konfigurierte Erweiterungen zur Laufzeit** für eigene Datentypen,
   Felder, Einträge und darauf basierende Pagebuilder-Blöcke.
2. **Typisierte Code-Module zur Build-/Deploy-Zeit** für komplexe Fachlogik,
   eigene Tabellen, APIs, Jobs und Integrationen.

Beliebiger ausführbarer Code wird nicht über den Admin hochgeladen oder zur
Laufzeit evaluiert. Externe installierbare Code-Plugins sind eine spätere Idee,
siehe [IDEE.md](./IDEE.md).

## Zielbild

```text
Admin: Datentyp-Builder
  ├── Datentyp und Felder definieren
  ├── Einträge und Übersetzungen pflegen
  └── Listen-/Detailblock im Pagebuilder verwenden

Code: Modul-SDK
  ├── Manifest
  ├── eigene Drizzle-Tabellen und Migrationen
  ├── Admin- und Public-Routen
  ├── Berechtigungen und Navigation
  └── Pagebuilder-Blöcke
```

Page Documents speichern Darstellung und Blockkonfiguration. Fachinhalte
bleiben in Content-Entries oder den Tabellen eines Moduls. Ein Event-Listenblock
speichert daher Filter, Layout und Anzahl, aber keine Kopie aller Events.

## Nicht-Ziele der ersten Version

- Kein WordPress-artiger Upload ausführbarer Plugins.
- Kein `eval`, Runtime-TypeScript oder in der Datenbank gespeicherter Quellcode.
- Keine beliebigen SQL-Migrationen aus dem Admin.
- Kein globales Hook-System, in dem jedes Plugin jeden Request verändern kann.
- Keine automatische Datenlöschung bei Deinstallation.
- Kein zweiter Pagebuilder oder modulspezifischer Seiteneditor.

## Phase 0 — Verträge festlegen

**Ziel:** Erweiterungen haben stabile Grenzen, bevor neue UI gebaut wird.

- `defineBlock()` als einzigen Vertrag für Pagebuilder-Blöcke einführen.
- Manifestfelder festlegen: Key, Name, Kategorie, Schema-Version,
  Zod-Props-Schema, Defaults, Renderer und Fähigkeiten.
- Namespaces verlangen, etwa `core:hero`, `events:list` oder `custom:jobs-list`.
- Block-Dokumentmigrationen je `schemaVersion` definieren.
- Datenzugriff vom Renderer trennen: Props beschreiben Konfiguration, Loader
  lesen Fachinhalte serverseitig.
- Capability-Modell festlegen, etwa `network`, `storage`, `scheduledJobs` und
  `personalData`.

**Exit-Kriterien:**

1. Ein neuer Block benötigt keinen Eintrag in einer Datenbank-Registry.
2. Ungültige Block-Props werden vor Save und Rendern abgewiesen.
3. Ein Block kann versioniert und ohne Änderung anderer Dokumente migriert werden.

## Phase 1 — Bestehende Registry zum Block-SDK migrieren

**Ziel:** Der aktuelle Pagebuilder wird die Plattform für Erweiterungen.

- Bestehende Core-Komponenten auf `defineBlock()` umstellen.
- Palette, Inspector, Preview und Public Renderer aus denselben Manifesten speisen.
- Blockfähigkeiten deklarieren, beispielsweise Custom CSS, Datenquelle,
  responsive Einstellungen oder Rich Text.
- Registry- und Schema-Checks auf eindeutige Keys und renderbare Manifeste
  erweitern.
- Veraltete Komponenten-DB-Definitionen und Runtime-Source entfernen.

**Exit-Kriterien:**

1. Editor und Renderer besitzen keine getrennten Komponentenlisten.
2. Jeder angebotene Block rendert und besitzt ein Runtime-Schema.
3. Page Documents enthalten nur Blockinstanzen, keine globale Content-Kopie.

## Phase 2 — Content-Type-Builder im Admin

**Ziel:** Administratoren erstellen einfache strukturierte Inhaltsbereiche ohne
Code und Deployment.

- Tabellen `content_types` und `content_entries` einführen.
- Datentyp-Felder unterstützen: Text, Rich Text, Zahl, Boolean, Datum, Auswahl,
  Bild, Datei, Relation und wiederholbare Gruppe.
- Status, Locale, Revision und Zeitstempel pro Eintrag speichern.
- Admin-CRUD aus dem Feldschema generieren.
- Technische Keys nach der ersten Verwendung unveränderlich machen; Labels
  bleiben editierbar.
- Schemaänderungen validieren und destruktive Änderungen nur mit expliziter
  Bestätigung zulassen.
- Berechtigungen je Datentyp ableiten: `custom.<type>.read/write/publish`.

**Exit-Kriterien:**

1. Ein Admin kann einen Datentyp und Einträge ohne Codeänderung anlegen.
2. Feldvalidierung gilt identisch in UI und Serverpfad.
3. Änderungen sind revisioniert und locale-spezifisch.
4. Ein Schemawechsel verliert keine Daten still.

## Phase 3 — Content Types im Pagebuilder

**Ziel:** Admin-definierte Inhalte lassen sich visuell auf Seiten verwenden.

- Generische Blöcke `content:list`, `content:detail` und `content:featured`
  bereitstellen.
- Datentyp, Filter, Sortierung, Limit und Darstellungsvariante als Block-Props
  speichern.
- Sichere Feldzuordnung für Titel, Text, Bild, Link und Metadaten anbieten.
- Preview und Public Renderer benutzen denselben serverseitigen Loader.
- Leere, gelöschte und nicht veröffentlichte Einträge definiert behandeln.
- Cache-Tags pro Datentyp und Eintrag einführen.

**Exit-Kriterien:**

1. Ein neuer Datentyp erscheint ohne Deployment als Pagebuilder-Datenquelle.
2. Page Documents enthalten nur Abfrage und Darstellung, nicht die Fachdaten.
3. Draft-Inhalte erscheinen nur in autorisierten Vorschauen.

## Phase 4 — Internes Modul-SDK

**Ziel:** Komplexe Funktionen werden als gekapselte Code-Module entwickelt.

- `defineModule()` mit ID, Version und CMS-Kompatibilität einführen.
- Registrierbare Beiträge definieren: Blöcke, Admin-Navigation, Berechtigungen,
  Einstellungen, Jobs und Health Checks.
- Eigene Drizzle-Schemas und Migrationen je Modul organisieren.
- Modulstatus nicht nur als Menüschalter, sondern anhand installierter Migration
  und kompatibler Version bestimmen.
- Module dürfen ausschließlich über öffentliche Core-Schnittstellen integrieren.
- Events oder Forms als erstes Referenzmodul extrahieren.

**Exit-Kriterien:**

1. Ein Referenzmodul bringt Tabellen, Admin-Seite, Berechtigungen und Block mit.
2. Core-only baut und startet ohne Modultabellen.
3. Das Modul kann Pagebuilder-Blöcke registrieren, ohne Core-Dateien anzupassen.
4. Deaktivieren stoppt Routen und Jobs, löscht aber keine Daten.

## Phase 5 — Lifecycle und Betrieb

**Ziel:** Installation, Upgrade und Diagnose sind reproduzierbar.

- CLI-Befehle für `module:list`, `module:install`, `module:migrate` und
  `module:doctor` einführen.
- Abhängigkeiten und Versionsbereiche vor Installation prüfen.
- Installations- und Migrationshistorie protokollieren.
- Backup-Anforderung vor destruktiven Modulmigrationen erzwingen.
- Modul-Health-Checks in den Admin integrieren.
- Export/Import für Content Types und Module definieren.
- Release-Gates um Modulmatrix und Block-Roundtrips erweitern.

**Exit-Kriterien:**

1. Fresh Install und Upgrade sind für Core und Referenzmodule geprüft.
2. Inkompatible Modulversionen verhindern den Start mit verständlicher Meldung.
3. Installation und Migration sind nachvollziehbar und wiederholbar.

## Sicherheitsregeln

- Admin-Konfiguration erzeugt Daten und Schemas, aber keinen ausführbaren Code.
- Jeder mutierende Pfad prüft serverseitig eine konkrete Berechtigung.
- Public Loader geben nur veröffentlichte, explizit freigegebene Felder aus.
- Module greifen nicht direkt auf private Tabellen anderer Module zu.
- Secrets bleiben in Server-Konfiguration und werden nie in Page Documents gespeichert.
- Custom HTML und CSS bleiben sanitisiert und auf ihre Blockinstanz begrenzt.
- Netzwerk, Storage, Jobs und personenbezogene Daten sind deklarierte Capabilities.

## Empfohlener erster vertikaler Schnitt

Als Referenz eignet sich ein kleiner Datentyp **Teammitglieder**:

1. Felder `name`, `rolle`, `bild`, `beschreibung`, `sortierung` anlegen.
2. Einträge im generierten Admin-CRUD pflegen.
3. `content:list` auf einer Page-Document-Seite platzieren.
4. Karten- und Listenvariante im Block wählen.
5. Draft, Publish, Locale, Cache und Berechtigungen automatisiert prüfen.

Dieser Schnitt testet das gesamte Laufzeitmodell, ohne bereits ausführbare
externe Plugins zu benötigen.
