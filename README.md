# NextCMS

Ein generisches CMS-Template: Next.js 16 (App Router) mit Postgres, Drizzle ORM,
better-auth und MinIO. Page-Builder, Blog, Termine/Buchung, Events, Quiz, Shop,
Kundenstamm, Medienbibliothek, SEO, Rechtstexte, KI-Schnittstelle (MCP),
Admin-Dashboard.

Gedacht als Ausgangspunkt pro Kundenprojekt: klonen, `NEXT_PUBLIC_SITE_NAME`
setzen, Module zuschneiden, Inhalte im Admin pflegen — ohne Codeänderung.

## Aufbau

```
.                     ← Repo-Root: Infrastruktur
├── docker-compose.yml    Postgres (Host-Port 5433) + MinIO (9000/9001)
├── .env                  EINE Env-Datei für alles (siehe unten)
├── .env.example
└── frontend/             die Anwendung — hier läuft pnpm
```

Die `.env` liegt im Root, weil `docker-compose.yml` hier steht: Compose löst
`${POSTGRES_PORT}`, `${COMPOSE_PROJECT_NAME}` und die Credentials **nur** aus
einer `.env` neben sich auf. `frontend/.env` ist ein Symlink hierher, damit
Next.js und `scripts/load-env.ts` dieselbe Datei lesen. Eine Wahrheit — sonst
zeigt `DATABASE_URL` auf einen anderen Port als den, den Postgres publiziert.

## Start

Vorausgesetzt: Docker (laufend), Node 22+ und **pnpm** (`corepack enable`).

```bash
# 1. Environment — im Root, neben docker-compose.yml
cp .env.example .env
# BETTER_AUTH_SECRET erzeugen und eintragen:
openssl rand -base64 32

# 2. Infrastruktur hochfahren, damit Schema und Buckets angelegt werden können
docker compose up -d --wait postgres minio

# 3. Schema, Seed und Buckets — einmalig, vom Host
cd frontend
pnpm install
pnpm db:setup          # Migrationen + Seed (--preset=minimal ohne Demo-Inhalte)
pnpm storage:setup     # MinIO-Buckets `frontend` und `form`
cd ..

# 4. Alles starten, inklusive Anwendung
docker compose up -d --build --wait
```

Danach läuft die Seite auf `APP_PORT` (Standard 3000): <http://localhost:3000>
und <http://localhost:3000/admin>. Der erste Account einer leeren Installation
wird automatisch Admin — einfach unter `/auth/sign-up` registrieren. Headless
geht auch: `cd frontend && pnpm create:admin mail@example.com 'passwort'`.

Schritt 3 muss vor Schritt 4 laufen, weil das Standalone-Image keine
devDependencies enthält — weder `tsx` noch `drizzle-kit`, also auch kein
`db:setup`. Die Anwendung startet zwar gegen eine leere Datenbank, kann dann
aber nichts anzeigen.

### Entwickeln

Zum Entwickeln lässt man die Anwendung **nicht** im Container laufen, sondern
auf dem Host — sonst gibt es kein Hot Reload:

```bash
docker compose up -d --wait postgres minio   # nur die Infrastruktur
cd frontend && pnpm dev
```

Ein `docker compose up -d` ohne Servicenamen startet immer alle drei, inklusive
Anwendung. Wer beides gleichzeitig laufen lässt, hat zwei Server auf
verschiedenen Ports gegen dieselbe Datenbank — das geht, ist aber selten
gewollt.

Alle `NEXT_PUBLIC_*` werden beim **Bauen** in das Browser-Bundle
einkompiliert und sind danach nicht mehr per Container-Variable änderbar; sie
stehen deshalb unter `build.args` und nicht unter `environment`. Nach einer
Änderung daran braucht es ein `--build`. Die öffentliche Basis-URL gehört
**nicht** dazu: sie heißt `SITE_URL` (ohne Präfix), wird zur Laufzeit gelesen
und lässt sich pro Container setzen.

## Env

`frontend/.env` ist als Symlink mitversioniert, ein Klon bringt ihn also mit.
Fehlt er trotzdem — Windows ohne Developer Mode, oder versehentlich gelöscht —:
`ln -s ../.env frontend/.env`. `scripts/load-env.ts` erkennt beide Fälle und
sagt es, statt später mit „Missing DATABASE_URL" zu enden.

Der erste Account einer leeren Installation wird automatisch Admin — einfach
unter `/auth/sign-up` registrieren. Headless geht auch:
`pnpm create:admin mail@example.com 'passwort'`.

Danach: <http://localhost:3000> und <http://localhost:3000/admin>.

## Was eine frische Installation mitbringt

54 Tabellen, 77 Page-Builder-Komponenten, 4 Seiten, Navigation, Rechtstexte und
neutrale Demo-Inhalte (Blog-Beitrag, Event, Kundenstimme, buchbarer
Demo-Service mit Zeitfenstern). Keine Marken, keine echten Personen, keine
Branchen-Copy.

Der Zustand ist exakt der Code-Default: der Seed schreibt **keine**
`modules`-Zeile, die Modul-Defaults stehen allein in
`frontend/lib/modules/types.ts`. Standardmäßig an sind Blog, Kundenstimmen,
Termine, Events und Analyse; aus sind Quiz, Shop, Kunden, Newsletter,
QR-Codes, Bug-Tracker und die KI-Schnittstelle (MCP). Deren Routen antworten
mit 404 und verschwinden aus der Sidebar, bis du sie unter
`/admin/settings/modules` einschaltest — die Demo-Daten dafür liegen bereits
bereit.

## Weiterlesen

| Wo | Was |
|---|---|
| [`frontend/README.md`](./frontend/README.md) | Die ausführliche Referenz: Scripts, Ports, Datenbank, Routen, Tabellen, Architektur, Troubleshooting |
| [`frontend/CLAUDE.md`](./frontend/CLAUDE.md) | Die eisernen Regeln des Repos — verbindlich für jede Änderung |
| [`frontend/docs/README.md`](./frontend/docs/README.md) | Index der übrigen Dokumente, samt Angabe, welches noch gilt |
| [`CLAUDE.md`](./CLAUDE.md) | Kurzorientierung für dieses Verzeichnis |

## Zwei Fallstricke

**Zweiter Klon auf derselben Maschine:** `COMPOSE_PROJECT_NAME` in der Root-`.env`
setzen, dazu eigene Ports (`POSTGRES_PORT`, `MINIO_PORT`, `MINIO_CONSOLE_PORT`)
und passend `DATABASE_URL`. Ohne das hängt sich der zweite Klon still an die
Volumes des ersten und beide teilen sich eine Datenbank. Prüfen mit
`docker compose config | head -20`.

**Autorisierung liegt vollständig im Anwendungscode.** Es gibt kein RLS und
keine zweite Verteidigungslinie. Jede neue Query trägt ihre eigene Prüfung;
`pnpm check` erzwingt das für Server Actions. Details in
[`frontend/CLAUDE.md`](./frontend/CLAUDE.md).

## Lizenz

Proprietär, alle Rechte vorbehalten — siehe [LICENSE](./LICENSE).
