# NextCMS — Repo-Root

Orientierung für dieses Verzeichnis. Das Inhaltliche steht woanders:

- **[README.md](./README.md)** — was das Projekt ist und wie man es startet
- **[frontend/README.md](./frontend/README.md)** — die ausführliche Referenz
- **[frontend/CLAUDE.md](./frontend/CLAUDE.md)** — die eisernen Regeln,
  verbindlich für jede Änderung

## Layout

Zwei Ebenen, und die Trennung ist keine Kosmetik:

```
.                     Infrastruktur — hier läuft `docker compose`
├── docker-compose.yml
├── .env              die EINE Env-Datei
└── frontend/         die Anwendung — hier läuft `pnpm`
    └── .env -> ../.env
```

Die `.env` muss im Root liegen: Compose interpoliert `${POSTGRES_PORT}`,
`${COMPOSE_PROJECT_NAME}` und die Credentials ausschließlich aus einer `.env`
neben sich selbst. `frontend/.env` ist ein Symlink darauf, damit Next.js und
`scripts/load-env.ts` dieselben Bytes lesen. Zwei getrennte Dateien wären zwei
Wahrheiten — und die erste Folge davon ist ein `DATABASE_URL`, das auf einen
anderen Port zeigt als den, den Postgres publiziert.

## Herkunft

Der Code entstand nicht auf der grünen Wiese, sondern wurde aus mehreren
aufeinander aufbauenden Kundenprojekten herausgelöst und auf einen generischen
CMS-Kern zurückgebaut. Alle Marken-, Branchen- und Personenbezüge sind entfernt
— Routen, Admin-Bereiche, Components, Content-Module, Scripts, Migrationen,
Seed, Assets, i18n-Dictionaries.

Praktische Folge fürs Arbeiten hier: **Stößt du auf Inhalt, der eine bestimmte
Branche, ein Geschäftsmodell oder eine reale Person voraussetzt, ist das ein
Rest — kein Feature.** `pnpm check brand` prüft das (case-insensitive, inklusive
Amts- und Branchen-Vokabular), aber es prüft Wörter. Frühere Durchgänge haben
genau hier zu eng gesucht: die Werte waren längst neutral, die Struktur
drumherum nicht. Also Inhalte lesen, nicht nur greppen.

Ebenfalls abgeschlossen: die Ablösung von Supabase. Auth, Postgres und Storage
laufen über better-auth, Drizzle und MinIO. Wichtigste Folge — die 139
RLS-Policies sind weg, **Autorisierung lebt ausschließlich im Anwendungscode**,
jede neue Query braucht ihre eigene Prüfung. Details in `frontend/CLAUDE.md`.

## Richtung

**Vorrang hat der generische CMS-Kern**, nicht neue Fachmodule. Ziel ist ein
Template, aus dem sich ein Kundenprojekt ohne Codeänderung aufsetzen lässt.

Branchen-Vertikalen (Handwerk, Kleintierpraxis, Abrechnung) sind gestrichen —
zu spezifisch für den Aufwand, kein Betrieb hat sie angefragt. Gebaut und
behalten ist davon nur der Kundenstamm (`kunden`, Default aus).

Ein Klon pro Projekt ist schlicht, was ein Template ist; das braucht keine
Regel. Praktisch relevant bleibt nur: zweiter Klon auf derselben Maschine =
eigener `COMPOSE_PROJECT_NAME` plus eigene Ports in der Root-`.env`, sonst
teilen sich beide still eine Datenbank.

## Von außen bissig

- Das Compose-Projekt heißt `nextcms` (Container `nextcms-postgres-1`,
  `nextcms-minio-1`, Postgres auf Host-Port **5433**). Ein `frontend-*`-
  Container auf 5432 in `docker ps` gehört einem **fremden Projekt** — nie
  anfassen, nie `docker compose down` außerhalb dieses Verzeichnisses.
- Kein aktives Deployment. Die Deploy-Mechanik in `frontend/scripts/deploy.sh`
  ist vollständig über `DEPLOY_*`-Variablen parametrisiert.
