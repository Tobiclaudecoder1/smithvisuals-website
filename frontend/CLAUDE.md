# CLAUDE.md — NextCMS Template

Next.js 16 (App Router) CMS template: page builder, blog, events/booking,
quiz engine, admin dashboard, auth, media library, SEO, i18n.

**Backend: Postgres + Drizzle ORM + better-auth + MinIO.** Supabase ist
vollständig entfernt — kein `@supabase/*`-Paket, kein `lib/supabase/`, kein
Supabase-Env-Var. Setup und Ports: [README.md](./README.md).

## ⚠️ Autorisierung liegt jetzt im Anwendungscode

Das Wichtigste an diesem Repo. Die 139 RLS-Policies der Supabase-Ära sind
**weg**, und die DB-Rolle der App hat Vollzugriff auf jede Tabelle. Es gibt
keine zweite Verteidigungslinie mehr.

**Jede neue Query trägt ihre eigene Autorisierungsprüfung.** Wer eine Abfrage
schreibt, ohne selbst zu prüfen, wer sie stellen darf, veröffentlicht die
Tabelle.

- Guards: `lib/admin/require-admin.ts` — `requireAdminAccess()` für Pages und
  Server Actions, `requireAdminApiAuth()` für `/api/admin/*`-Route-Handler.
  Das ist das einzige Modul, das Guards definieren darf.
- **Ein Layout guarded keine Server Action.** Jede `"use server"`-Funktion ist
  ein eigener POST-Endpoint, erreichbar für jeden, der die ID errät —
  unabhängig davon, ob sie unter `app/(admin)/` oder `lib/` liegt. Der Guard
  gehört in die Action selbst, nicht ins Layout darüber.
- Benutzergebundene Reads filtern explizit auf die Session-User-ID. Ownership
  wird mit exakter Gleichheit verglichen, nie per `LIKE`/Präfix.
- `pnpm check guards` parst den TS-AST jeder Server Action und schlägt fehl,
  wenn eine keinen Guard erreicht. Vor jedem Commit laufen lassen. Absichtlich
  öffentliche Actions stehen namentlich in `scripts/check-action-guards.mjs` —
  ein Eintrag dort ist eine bewusste, reviewbare Entscheidung.
- **Autorisierung nie aufweiten, damit etwas funktioniert.** Wenn ein Guard im
  Weg steht, ist der Aufrufpfad falsch, nicht der Guard.

## Aktuelle Planung

- [docs/ROADMAP.md](./docs/ROADMAP.md) und
  [docs/DATA-ARCHITECTURE.md](./docs/DATA-ARCHITECTURE.md) stammen aus der
  Supabase-Ära. Ziele und Pagebuilder-Analyse gelten weiter; alle Aussagen zu
  Supabase, RLS, `supabase/setup.sql` und `db:init`/`db:dump-schema` sind
  überholt (Statushinweis steht jeweils oben in der Datei).
- Die folgenden Regeln zu `default_props` und Prop Manager beschreiben den
  Legacy-Stand. Bis zum Cutover erhalten, aber nicht um neue Konzepte
  erweitern. **Ausgenommen Regel 2 (Editor-Schemas)** — die ist seit dem
  Schema-Umbau der Ist-Stand: Komponenten-Schemas liegen im Code,
  `components.props_schema` ist für sie nur noch Read-Model.

## Herkunft

Dieser Code entstand nicht auf der grünen Wiese: er wurde aus mehreren
aufeinander aufbauenden Kundenprojekten herausgelöst und auf einen generischen
CMS-Kern zurückgebaut. Alle Marken-, Branchen- und Personenbezüge sind
entfernt — Routen, Admin-Bereiche, Components, Content-Module, Scripts,
Migrationen, Assets. Übrig ist der generische Kern plus neutrale Demo-Inhalte
(`lib/db/seed.sql`).

Praktische Folge für die Arbeit hier: **Wenn du auf Content stößt, der eine
bestimmte Branche, ein Geschäftsmodell oder eine reale Person voraussetzt, ist
das ein Rest — kein Feature.** Frühere Durchgänge haben genau hier zweimal zu
eng gesucht: erst nur nach Markennamen (die Branchen-Texte blieben stehen),
dann ohne die Namen in Dateipfaden. Also Inhalte lesen, nicht nur nach Wörtern
greppen.

## Namespace

Generische Mechanismen (Page-Sections-Renderer, Event-Calendar,
Header/Footer-Chrome, Editor-Schemas) liegen unter `lib/site/*` bzw.
`components/site/*`. Ältere Doku, die dafür einen kundenspezifischen
Verzeichnisnamen nennt, ist überholt.

## Eiserne Regeln

1. **Inhalte gehören in die DB, nicht hardcodiert.** Seiten lesen aus
   `pages.default_props` via `getPageDefaults(slug)`, editierbar unter
   `/admin/seiten` (vereinfachter Editor pro Seite; Alt-Tool: Props-Manager
   `/admin/pagebuilder/props` unter „Erweitert"). Gemeinsame Editor-/
   Save-Logik: `lib/admin/page-editor-data.ts`. Code-Defaults als
   Single-Source in `lib/site/*-content.ts`.
2. **Editor-Schemas kommen aus dem Code — eine Regel, ohne Ausnahme für
   Seiten oder Komponenten: Code, wenn vorhanden; sonst DB; sonst Inferenz.**
   Aufgelöst wird das an genau zwei Stellen, beide in
   `lib/site/schemas/index.ts`: `resolvePageSchema(slug, dbSchema)` und
   `resolveComponentSchema(key, dbSchema)`. Kein Merge, kein Feld-Fallback —
   gibt es das Code-Schema, ist die DB-Spalte für diesen Eintrag wirkungslos.

   | Was | Code-Schema | DB-Spalte ist … |
   |---|---|---|
   | Seite | `lib/site/schemas/<slug>.ts` → `PAGE_SCHEMAS` | Fallback für im Admin angelegte Builder-Seiten |
   | Komponente | `lib/site/schemas/components.ts` → `COMPONENT_SCHEMAS` | Fallback für im Admin gebaute HTML-Komponenten (`render_mode = 'html'`) |

   Ein Prop-Schema beschreibt, **welche Props die Komponente liest** — eine
   Eigenschaft des Codes, keine Redaktionsentscheidung. Redakteure ändern
   Werte (`default_props`, `instance_props`, `default_props_i18n`), die
   bleiben in der DB. Wer im Admin ein Feld ergänzt, das die `.tsx` nicht
   liest, baut Props, die nirgends ankommen.

   Grund für den Code: `inferPropsSchemaFromProps()` macht aus jedem Objekt
   ein `json`-Feld (rohes JSON im Editor, Label = roher Key) und kennt weder
   `order` noch `advanced` noch `select`-Optionen. Und die Spalten sind
   jsonb — Postgres sortiert Keys nach Länge, die Schreibreihenfolge
   überlebt nicht, `order` ist deshalb Pflicht. Die Inferenz ist nur noch
   Notnagel für das, wofür es keinen Code gibt; sie wird nie persistiert.

   **Eigene Komponente anlegen — der ganze Weg:**

   1. `components/pagebuilder/default-components/<name>.tsx` schreiben.
   2. Eintrag in `components/pagebuilder/shared/component-registry.tsx`:
      `key`, `name`, `defaultProps`, `render`.
   3. Schema unter demselben `key` in `lib/site/schemas/components.ts`
      ergänzen — deutsche `label`, `order` in Zehnerschritten, `advanced` für
      Technisches, `itemTitleKey` an jedem Repeater. Regeln und Feldtypen:
      `lib/site/schemas/types.ts` bzw. `BUILDER_PROP_TYPES` in
      `lib/page-builder/types.ts`.
   4. `pnpm check schema-coverage` — meldet jeden `defaultProps`-Key ohne
      Schema-Eintrag (und jedes Schema ohne Registry-Eintrag).
   5. `pnpm sync:builder-components` schreibt Registry und Schema in die
      `components`-Tabelle. Danach steht die Komponente im Picker, und ihre
      Felder sind in beiden Editoren beschriftet.

   Kein Admin-Roundtrip, kein Nachpflegen von Hand: `tsc` prüft das Schema,
   `pnpm check` erzwingt die Deckung. Für eine neue **Seite** dasselbe in
   klein: `lib/site/schemas/<slug>.ts` anlegen, in `PAGE_SCHEMAS` eintragen,
   und eine `pages`-Zeile in `lib/db/seed.sql` — ohne die Zeile listet
   `/admin/seiten` die Seite nie (`pnpm check schema-coverage` prüft das mit).
3. **Ein Modul wird an genau einer Stelle definiert: `MODULES` in
   `lib/modules/types.ts`.** Label, Beschreibung, Gruppe, Default, Sidebar-IDs
   und `requires` stehen dort; `ModuleConfig`, `DEFAULT_MODULE_CONFIG` und
   `MODULE_SIDEBAR_MAP` sind daraus abgeleitet, nicht danebengepflegt. In der
   Settings-UI liegt nur noch Icon und Farbe — mit Fallback, ein Modul kann
   dadurch nicht mehr aus der Toggle-Seite verschwinden.

   **Der Seed schreibt keine `modules`-Row.** Ohne Row liefert
   `getModuleConfig()` exakt `DEFAULT_MODULE_CONFIG` — eine frische
   Installation ist damit per Definition der Code-Stand. Eine Row wäre eine
   zweite Definition, die still gegen den Code driftet; genau das war der Fall
   (`quiz` stand auf `true`, obwohl `MODULES.quiz.default` `false` ist, und weil
   die Row im Kern-Seed lag, bekam `--preset=minimal` sie mit). Ein anderer
   Zuschnitt kommt aus `MODULE_PRESETS` über `/admin/settings/modules`, nicht
   aus dem Seed. Denselben Grundsatz erbt die Navigation: der Kern-Seed legt
   keinen Menüpunkt an, der auf ein per Default ausgeschaltetes Modul zeigt.

   Neues Modul, der ganze Weg: Eintrag in `MODULES` (mit `requires`, wenn es
   auf einem anderen aufsetzt) · Sidebar-Eintrag in
   `components/layout/menu-data.ts` unter derselben ID · Icon in
   `components/admin/settings/modules-settings.tsx` · `lib/<modul>/` mit
   `types.ts`, `repository.ts` (keine Guards), `admin-actions.ts` (jeder Export
   startet mit einem Helper, der `requireAdminAccess()` **und** das Modul-Gate
   prüft — Muster: `requireCustomersAdmin` in `lib/customers/admin-actions.ts`)
   und `__check.ts` · Admin-Seiten mit `notFound()` bei ausgeschaltetem Modul —
   **im Default-Export, vor jeder `<Suspense>`-Grenze** (dahinter sind die
   Header raus, und `notFound()` liefert nur noch 404-Inhalt in einer
   200-Antwort; `pnpm check module-gate-status` erzwingt die Reihenfolge, und
   `app/(admin)/layout.tsx` darf `children` deshalb nicht in Suspense wickeln) ·
   `doc.md` je Route · Demo-Daten in `lib/db/seed-demo.sql`.

   **Abhängigkeiten sind erzwungen, nicht dekorativ.** `normalizeModuleConfig()`
   schaltet transitiv ab, was seine Grundlage verloren hat — auf dem Schreib-
   *und* dem Lesepfad. Nie ein Modul-Gate aufweichen, damit etwas funktioniert:
   fehlt die Grundlage, gehört sie in `requires`.
   Ein Modul-Schalter ist **keine Sicherheitsgrenze** — der Admin-Guard läuft
   zuerst, anonym gibt es 401, nicht den Modulzustand.
4. **Geld ist Cent-Integer, und die Umrechnung steht in `lib/money.ts`.**
   `parseEuroToCents` / `formatCentsForInput` / `formatCents` — nirgends ein
   zweites Mal implementieren, nie Float, nie „12,99" in der DB. Umgerechnet
   wird genau an der Formulargrenze. Fachlogik (Rabatte, Steuersätze je
   Position, Belegsummen) gehört ins jeweilige Modul, nicht in `lib/money.ts`.
5. **Die oeffentliche Basis-URL wird zur Laufzeit bestimmt, nie beim Bauen.**
   Aufgeloest an genau einer Stelle: `resolveSiteUrl()` in `lib/site-url.ts`
   (Reihenfolge: `SITE_URL` → `NEXT_PUBLIC_SITE_URL` → Request-Host →
   `http://localhost:3000`). Nirgends `process.env.*SITE_URL` direkt lesen.

   Der Grund ist keine Kosmetik: `next build` ersetzt jedes `NEXT_PUBLIC_*`
   durch sein Literal, im Server-Output genauso wie im Client-Bundle — bei
   `/sitemap.xml` und `/robots.txt` sogar als fertige statische Datei
   (`.next/server/app/sitemap.xml.body`). Solange jeder Kunde seinen eigenen
   Build bekommt, faellt das nicht auf. Sobald sich alle Kunden EIN Image
   teilen, liefert jede Instanz die Domain des Build-Zeitpunkts aus.
   `SITE_URL` traegt deshalb bewusst **kein** `NEXT_PUBLIC_`-Praefix; es wird
   nur serverseitig gebraucht (nachgeprueft: keine Client-Komponente liest es).

   Routen, die die Basis-URL benutzen, muessen dynamisch bleiben. Wer
   `/sitemap.xml`, `/robots.txt` oder `/llms.txt` wieder statisch macht, backt
   die Domain zurueck ins Image.
6. **Farb-/Markenwerte sind bewusst neutral gehalten** (`lib/brand-config.ts`
   `SITE_NAME`, Theme-Farbe `#2563eb`, generisches Monogramm-Icon via
   `scripts/generate-favicons.mjs`). Beim Aufsetzen eines echten Projekts:
   `NEXT_PUBLIC_SITE_NAME` setzen, Favicons neu generieren, Header/Footer-
   Defaults (`lib/header/types.ts`, `lib/footer/types.ts`,
   `lib/navbar/types.ts`) über `/admin/settings/appearance` befüllen.
7. **Den Dev-Server startet der User selbst** (`npm run dev`) — nicht
   automatisch starten. Läuft schon einer auf :3000, einen eigenen Port
   nehmen: `BETTER_AUTH_URL=http://localhost:PORT PORT=PORT npm run dev`
   (better-auth weist eine abweichende Origin ab), plus
   `NEXT_DIST_DIR=.next-<name>`, damit sich zwei Server nicht dasselbe
   `.next` teilen. Danach wieder abschießen.
   Bei vielen Routen-Änderungen/Seeds: `rm -rf .next && npm run dev`.
   Symptom eines veralteten Turbopack-Caches: `Parsing CSS source code
   failed` in `app/globals.css` an einer Zeilennummer, die die Datei nicht
   hat — das ist Tailwind-Output, nicht die Quelle. Cache löschen.
8. **`.env`, nicht `.env.local` — und sie liegt im Repo-Root, nicht hier.**
   `scripts/load-env.ts` liest ausschließlich `.env` (oder `$ENV_FILE`) relativ
   zum cwd; `frontend/.env` ist ein **Symlink** auf `../.env`. Die echte Datei
   muss im Root liegen, weil `docker-compose.yml` dort steht und `${…}` nur aus
   einer `.env` neben sich interpoliert. Eine Datei, zwei Leser — sonst zeigt
   `DATABASE_URL` auf einen anderen Port, als Postgres publiziert. Sie muss vor
   `docker compose up` da sein. Symlink weg? `ln -s ../.env frontend/.env`.

## Infrastruktur

- Kein Deployment aktiv, kein Remote-Repo. Frontend: Next.js 16, Tailwind
  v4. Deploy-Mechanik (SSH + Docker + Traefik) in `scripts/deploy.sh`,
  komplett über `DEPLOY_HOST`/`DEPLOY_APP`/`DEPLOY_DOMAIN`/`DEPLOY_PORT`
  parametrisiert.
- **Compose-Projekt heißt `nextcms`** (`name:`-Key in `docker-compose.yml`,
  interpoliert als `${COMPOSE_PROJECT_NAME:-nextcms}`). **Zweiter Klon auf
  derselben Maschine: `COMPOSE_PROJECT_NAME` in der Root-`.env` setzen**
  (plus eigene Ports), sonst hängt er sich still an die Volumes des ersten und
  beide teilen sich eine Datenbank. Prüfen mit
  `docker compose config | head -20` (aus dem Root).
  Das Verzeichnis heißt `frontend` — ohne den expliziten Namen würden die
  Container mit jedem Nachbar-Checkout kollidieren, der auch `frontend`
  heißt. Container sind `nextcms-postgres-1` / `nextcms-minio-1`.
  Ein `frontend-*`-Container auf Port 5432 in `docker ps` gehört einem
  **fremden Projekt** — nie anfassen, nie `docker compose down` außerhalb
  dieses Verzeichnisses.
- **Postgres auf Host-Port 5433** (im Container 5432), DB `nextcms`,
  postgres/postgres. 5432 ist üblicherweise schon belegt. MinIO: 9000 (S3)
  und 9001 (Console). `POSTGRES_PORT` und `DATABASE_URL` immer zusammen
  ändern.
  psql: `docker exec -i nextcms-postgres-1 psql -U postgres -d nextcms -c "…"`
- Schema: `lib/db/schema/` ist die Single Source of Truth, daraus generiert
  Drizzle `lib/db/migrations/`. Der Migrationsstand ist bewusst flach:
  `0000_baseline.sql` (das komplette Schema, aus dem TS-Schema generiert) und
  `0001_functions_triggers_search.sql`. Letzteres enthält genau das, was
  Drizzle **nicht** aus dem TS-Schema ableiten kann — die `set_updated_at`-
  Trigger-Funktion samt Triggern, den Slug-CHECK und die generierten
  `tsvector`-Spalten. Neues Custom-SQL dieser Art gehört in eine eigene
  Migration (`npx drizzle-kit generate --custom --name=<was>`), nicht in die
  Baseline — sonst überschreibt der nächste `generate`-Lauf es.
  Die Kette war zwischendurch sechsstufig und legte in `0000` Tabellen und
  Spalten an, die `0002`/`0003` sofort wieder droppten (`component_configs`,
  `default_props_en`, zwölf Coaching-Spalten auf `user_profiles`). Solange es
  kein Deployment gibt, ist die richtige Antwort darauf ein neu generiertes
  `0000` statt einer Abriss-Migration: `rm -rf lib/db/migrations`,
  `npx drizzle-kit generate --name=baseline`, Custom-SQL als `0001` wieder
  anlegen, danach `db:reset` + `db:setup` und den `pg_dump --schema-only`
  gegen den vorherigen Stand diffen.
  Neutrale Seed-Daten in drei Dateien, alle unter `lib/db/`: `seed.sql` ist der
  Kern (Komponenten-Registry, Seiten, Navigation, Einstellungen, Legal-Seiten)
  und läuft immer, `seed-demo.sql` sind die Beispielinhalte (Blog, Event, Quiz,
  Shop, Kunden, Demo-Termine) und laufen nur beim Preset `demo`,
  `seed-sequences.sql` zieht danach die Identity-Sequenzen nach.
  **Neue Demo-Daten gehören in `seed-demo.sql`, nicht in `seed.sql`** — sonst
  bekommt `--preset=minimal` sie doch. **Und kein Demo-Datum wird fest
  verdrahtet**: Termine, Events und Veröffentlichungsdaten stehen relativ
  (`now()`, `current_date + n`). Ein festes Datum ist ab dem Tag danach ein
  abgelaufener Datensatz, und die Seite, die ihn zeigen soll, ist leer.
  Was eine Seite zum Funktionieren braucht (z. B. die `pages`-Zeile zu einem
  Code-Schema), gehört in den Kern.
- **Abhängigkeiten: pnpm, nicht npm.** `pnpm-lock.yaml` ist das committete
  Lockfile; die Security-Pins (`pnpm.overrides`) und die Build-Allowlist
  (`pnpm.onlyBuiltDependencies`) stehen unter package.json-Keys, die npm still
  ignoriert. Ein `preinstall`-Guard weist `npm install`/`yarn` mit Hinweis ab.
  `npm run <script>` funktioniert weiterhin — nur *installieren* ist pnpm-only.
- Setup: `docker compose up -d --wait` **aus dem Repo-Root**, dann in
  `frontend/`: `pnpm db:setup` (Migrationen +
  Seed, 54 Tabellen; `--preset=minimal` lässt die Demo-Inhalte weg),
  `pnpm storage:setup` (MinIO-Buckets `frontend` und
  `form`). Neu aufsetzen: `pnpm db:reset` (droppt `public` **und** das
  `drizzle`-Journal) und dann `db:setup`.
- Auth: better-auth mit Drizzle-Adapter, Rolle in `auth_user.role`.
  **Ein Sign-up macht niemanden zum Admin** — auf keinem der beiden Pfade, auch
  nicht auf einer leeren Installation. Admin wird man ausschließlich über den
  Setup-Schlüssel (siehe unten) oder headless per `pnpm create:admin <mail>
  <pw>` (idempotent, promoted und setzt das Passwort zurück).
- **Der erste Admin kommt aus `/setup`, nicht aus einem Sign-up.** Solange die
  Installation keinen Administrator hat, schreibt `instrumentation.ts` bei jedem
  Serverstart einen Setup-Schlüssel ins Log, und `/admin` leitet dorthin um —
  im Proxy (`lib/auth/proxy.ts`) für anonyme Aufrufe, in `requireAdminAccess()`
  für alles andere. Der Schlüssel liegt in `system_settings['setup_key']`, gilt
  24 h (`SETUP_KEY_TTL_SECONDS`) und wird beim erfolgreichen Setup gelöscht.
  Module: `lib/auth/setup-key.ts` (Lebenszyklus, `hasAdmin()`,
  `installNeedsSetup()`) und `lib/auth/setup.ts` (`completeSetup()`) — zwei
  Dateien nur deshalb, weil `lib/auth/auth.ts` `verifySetupKey` braucht und
  `completeSetup` umgekehrt `auth`.

  Was das ersetzt: der erste Account einer leeren Installation wurde automatisch
  zum Admin. Wer `POST /api/auth/sign-up/email` zuerst erreichte, besaß das CMS
  — zwischen `db:setup` und dem ersten Login stand das jedem offen, der die URL
  kannte. **Diese Automatik nie wieder einbauen**, auch nicht „nur für den
  Notfall": `pnpm check setup-key` und `pnpm check auth-throttle` (beide mit
  `BOOTSTRAP_DB=1` gegen eine Wegwerf-DB) prüfen genau das.

  Die Bedingung ist „**kein Admin**", nicht „keine Benutzer" — sonst wäre eine
  Installation, deren einziger Admin gelöscht wurde, dauerhaft unadministrierbar.
  Tragbar ist die weichere Bedingung nur, weil der Schlüssel davorsteht.

  Zwei Dinge, die dabei leicht kaputtgehen: der Schlüssel darf **nie** in eine
  HTTP-Antwort (die Seite kennt nur seine Frist), und das Gate in
  `app/setup/page.tsx` muss **vor** jeder Suspense-Grenze entscheiden — dahinter
  sind die Header raus und `redirect()` wird zur Client-Navigation in einer
  200-Antwort. Dieselbe Falle wie beim Modul-Gate im Admin-Layout.
- Object Storage: MinIO über `@aws-sdk/client-s3`, Path-Style. Buckets sind
  anonym lesbar; Supabase-Storage-Äquivalente wie `file_size_limit` gibt es
  nicht, das Limit sitzt in `lib/storage/object-store.ts`.

## Offene Follow-ups (bewusst nicht Teil dieses Umbaus)

- **Zero-Config Init-Flow**: weitgehend erledigt — `/setup` richtet den ersten
  Admin per Setup-Schlüssel ein, und `pnpm db:setup --preset=minimal` startet
  ohne Demo-Inhalte. Offen bleibt eine Preset-Auswahl in der UI statt auf der
  Kommandozeile.
- ~~Coaching-artige Platzhalter-Copy in den Page-Builder-Defaults~~ — erledigt:
  Seed und Code-Defaults sind auf neutrale Business-Copy umgeschrieben.
