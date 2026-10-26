# NextCMS

Next.js 16 CMS template with Postgres + Drizzle + better-auth + MinIO, page builder, and admin dashboard.

Further documentation: **[docs/README.md](./docs/README.md)** says which document
is current and which is historical. The repo's binding rules live in
[CLAUDE.md](./CLAUDE.md). Every admin route also carries a `doc.md` next to its
`page.tsx` — data flow, auth, pitfalls for that one screen. Those are read in the
editor, not served by the app; `/admin/docs` is a separate, hand-written end-user
help page.

## Stack

- Next.js 16 (App Router, Turbopack)
- better-auth + Postgres (Drizzle ORM)
- MinIO (S3-compatible object storage)
- Tailwind CSS 4 + shadcn/ui + Radix UI
- Page Builder (dynamic pages with DB-driven props)
- Admin Dashboard (User, Contact, Blog, Media, SEO, Termine, Legal, Docs)
- Module System — 12 features individually toggleable, defaults in
  `lib/modules/types.ts` (see [Module System](#module-system))

---

## Quick Start

Requires Docker, Node 22+ and **pnpm** (`corepack enable`, or `npm i -g pnpm`).

> **This project uses pnpm, not npm.** `pnpm-lock.yaml` is the committed
> lockfile, and the security pins (`pnpm.overrides`) plus the post-install build
> allowlist (`pnpm.onlyBuiltDependencies`) live under package.json keys that
> **npm ignores silently** — `npm install` would resolve an unpinned tree.
> A `preinstall` guard therefore rejects npm/yarn with an explanatory error.
> Only *installing* is pnpm-only; the `npm run <script>` shorthands still work,
> and this README uses `pnpm <script>` for consistency.

**Two directories.** `docker-compose.yml` and `.env` live in the repo root, one
level up; everything else — pnpm, the scripts, the app — runs from `frontend/`.
The commands below say which is which. `frontend/.env` is a symlink to the root
`.env`, so both sides read one file (see the root
[README](../README.md#aufbau) for why).

```bash
# ── In the REPO ROOT (one level up — where docker-compose.yml lives) ─────────

# 1. Environment. It must be `.env` — NOT `.env.local`: scripts/load-env.ts only
#    ever reads `.env` (or whatever $ENV_FILE points at). It has to sit HERE,
#    not in frontend/: compose interpolates ${POSTGRES_PORT},
#    ${COMPOSE_PROJECT_NAME} and the DB/MinIO credentials only from a .env
#    beside itself. `frontend/.env` is a symlink to this file, so Next.js and
#    the scripts read the same bytes. Symlink missing after a fresh clone?
#    `ln -s ../.env frontend/.env`
cp .env.example .env

# 2. Generate a session secret and put it in .env as BETTER_AUTH_SECRET
openssl rand -base64 32

# 3. Start Postgres (host port 5433) and MinIO (9000 API / 9001 console).
#    Docker Desktop / the Docker daemon must already be RUNNING — otherwise this
#    dies with a raw `dial unix .../docker.sock` error, not a helpful message.
#    --wait blocks until both containers are healthy, so step 5 cannot race them.
#    Second clone on this machine? Set COMPOSE_PROJECT_NAME first — see below.
docker compose up -d --wait

# ── From here on in frontend/ ───────────────────────────────────────────────
cd frontend

# 4. Install dependencies (pnpm — see the note above)
pnpm install

# 5. Schema + neutral seed data. Creates all 54 tables; the success line reports
#    the 15 CORE tables it verifies, not the total — 'tables: 15' is not an error.
#    Add --preset=minimal to skip the demo content (blog post, event, quiz,
#    shop products, customers, bookable slots) and start with an empty CMS.
pnpm db:setup

# 6. Create the two MinIO buckets and make them publicly readable
pnpm storage:setup

# 7. Start the dev server
pnpm dev
```

Then create the first admin, either way:

- **Via the UI (recommended):** open <http://localhost:3000/admin>. An install
  without an administrator sends you to `/setup`, which asks for a **setup key**.
  That key is printed to the server console on startup — the terminal running
  `pnpm dev`, or `docker compose logs`:

  ```
  ────────────────────────────────────────────────────────────────
    NextCMS — diese Installation hat noch keinen Administrator.

    Setup-Schlüssel:  RH3Y-43RE-2343-3GX7-KQ78-MBAZ
    Gültig bis:       21.8.2026, 13:06:03
    Einrichten unter: http://localhost:3000/setup
  ────────────────────────────────────────────────────────────────
  ```

  Paste it into the form together with the email and password you want, and you
  land in `/admin` signed in. The key is consumed on success and expires after
  24 h (`SETUP_KEY_TTL_SECONDS`); if it lapses unused, the next visit to
  `/setup` mints a new one and logs it again — the install can never end up
  uncompletable.

  A plain sign-up at `/auth/sign-up` never yields an admin, no matter how empty
  the install is. That used to be the bootstrap, and it was a race anyone who
  knew the URL could win.
- **Headless / to reset a lost password:**
  ```bash
  pnpm create:admin you@example.com 'a-strong-password'
  ```
  Idempotent: an existing account with that email is promoted to admin and its
  password reset. `/setup` covers the same recovery case from the browser: an
  install whose only admin is gone has no admin, so it hands out a setup key
  again — and an email that already exists is promoted instead of re-created.

Public site: <http://localhost:3000> · Admin: <http://localhost:3000/admin>

Email is off by default (`ENABLE_SMTP=false`), which is fine — `requireEmailVerification`
is off too, so an unverified account can still sign in.

---

## Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm db:setup` | Apply Drizzle migrations + neutral seed data (`--preset=minimal` skips demo content) |
| `pnpm db:reset` | Drop the `public` and `drizzle` schemas (follow with `db:setup`) |
| `pnpm db:migrate` | Generate migrations from `lib/db/schema/` and apply them |
| `pnpm storage:setup` | Create the MinIO buckets and make them publicly readable |
| `pnpm create:admin <email> <password>` | Create or promote an admin user |
| `pnpm start` | Serve the production build from `next build` |
| `pnpm sync:builder-components` | Sync component registry from code to DB |
| `pnpm check guards` | Assert every server action calls an auth guard |
| `pnpm check contact-ownership` | Assert contact tickets stay owner-scoped |
| `pnpm check client-ip` | Assert client-IP derivation from X-Forwarded-For |
| `pnpm check auth-throttle` | Assert login/sign-up rate limiting holds |
| `pnpm check public-writes` | Assert the anonymous write endpoints stay bounded, race-free and size-capped |
| `pnpm check data-roundtrip` | Assert export → import reproduces the DB exactly |
| `pnpm check editor-labels` | Assert the page editor shows human-readable field labels |
| `pnpm check editor-reorder` | Assert section reordering in the page editor round-trips |
| `pnpm check lib-selfchecks` | Run every module self-check (`lib/**/__check*.ts`) — shop pricing, module registry, customer validation, pages, redirects, search |
| `pnpm cron:publish` | Trigger the scheduled-publishing run once (see below) |
| `pnpm check brand` | Assert no brand terms, trademarks, external account URLs or industry copy are left in the tree |

`pnpm check` runs every guard in `scripts/check-*`; `pnpm check <name>` runs one.
They are standalone regression checks, not a test framework.
Most talk to the live `DATABASE_URL`, and `check data-roundtrip` writes to it;
`check editor-labels` is pure and touches nothing.

---

## Environment

`.env.example` lives in the repo root, is annotated, and its defaults work
as-is against the bundled docker-compose stack. The only value you must change is `BETTER_AUTH_SECRET`.

| Variable | Description |
|---|---|
| `DATABASE_URL` | Postgres connection string. Required. |
| `BETTER_AUTH_SECRET` | Session signing secret. Required — `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | The app's own origin. Must match where it is actually served, or better-auth rejects the request. Serving on another port means changing this too. |
| `S3_ENDPOINT` / `S3_REGION` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | MinIO / S3, server-side. Required. |
| `NEXT_PUBLIC_S3_PUBLIC_ENDPOINT` | Public base URL for uploaded media. Baked into the browser bundle, so it must be reachable from the visitor's machine. |
| `NEXT_PUBLIC_SITE_NAME` | Displayed site name. Defaults to `NextCMS`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical base URL for SEO/OG. **Leave unset locally** — it falls back to `http://localhost:3000`, and a placeholder value crashes the root layout. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_EMAIL` / `SMTP_PASSWORD` / `ENABLE_SMTP` | Email sending. Can also be set at runtime under `/admin/settings`. |
| `POSTGRESPW` / `POSTGRES_PORT` / `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | Read by `docker-compose.yml` only, never by the app. |

Optional: `TRUSTED_PROXY`, `SIGNUP_MAX_PER_HOUR`, `SETUP_KEY_TTL_SECONDS`,
`PUBLIC_WRITE_GLOBAL_FACTOR`, `AUTH_DEBUG_LINKS`,
`PAGEBUILDER_ENABLE_FILE_WRITE`. All documented inline in `.env.example`.

### Ports

| Service | Host port | Why |
|---|---|---|
| Postgres | **5433** | 5432 is usually already taken by another local Postgres. `DATABASE_URL` and `POSTGRES_PORT` must be changed together. |
| MinIO API | 9000 | `S3_ENDPOINT`, `NEXT_PUBLIC_S3_PUBLIC_ENDPOINT` |
| MinIO console | 9001 | Web UI, `minioadmin` / `minioadmin` |
| Next.js | 3000 | Change it and change `BETTER_AUTH_URL` with it |

The compose project is named `nextcms` by default (the `name:` key in
`docker-compose.yml`, which reads `${COMPOSE_PROJECT_NAME:-nextcms}`) — this
directory is called `frontend`, which would otherwise make the containers
collide with any sibling checkout that has the same directory name.

#### Running a second clone on the same machine

The project name is what separates the Docker volumes (`<project>_postgres_data`,
`<project>_minio_data`). **A second clone that leaves the default alone attaches
to the first clone's Postgres and MinIO** — `docker compose up -d` reports
success while both checkouts quietly share one database. Give the second clone
its own name *and* its own host ports in the **root** `.env`:

```bash
COMPOSE_PROJECT_NAME=nextcms-clone2
POSTGRES_PORT=5533
MINIO_PORT=9100
MINIO_CONSOLE_PORT=9101
DATABASE_URL=postgresql://postgres:postgres@localhost:5533/nextcms
```

Check before starting anything — this prints the effective name and ports
without touching a container:

```bash
docker compose config | head -20
```

---

## Database

### Schema Model

`lib/db/schema/` is the **single source of truth**. Drizzle generates the SQL in
`lib/db/migrations/` from it; a fresh install replays those migrations.

| Path | Purpose |
|---|---|
| `lib/db/schema/` | Table definitions (TypeScript) |
| `lib/db/migrations/` | Generated + hand-written SQL migrations, applied in order |
| `lib/db/seed.sql` | Neutral core data (components, pages, nav, settings, legal), always applied |
| `lib/db/seed-demo.sql` | Demo content, applied unless `db:setup --preset=minimal` |
| `lib/db/seed-sequences.sql` | Realigns identity sequences after the seeds; always runs last |

### Starting Over

`db:reset` drops the `public` schema **and** the `drizzle` migration journal —
leaving the journal would make drizzle-kit think the now-gone migrations are
still applied. It destroys all data, including every user account.

```bash
pnpm db:reset && pnpm db:setup && pnpm storage:setup
pnpm create:admin you@example.com 'a-strong-password'   # or use /setup again
```

### Changing the Schema

Edit `lib/db/schema/`, then `pnpm db:migrate` (generates the SQL and applies it).
Triggers, functions and CHECK constraints are not derived from the TypeScript
schema — add them with `npx drizzle-kit generate --custom --name=<what>`.

### Seed Data

The seed is split into two presets. `pnpm db:setup` applies `lib/db/seed.sql`
(the core: components, pages, navigation, settings, legal texts) and then, with
the default preset `demo`, `lib/db/seed-demo.sql` on top. `--preset=minimal`
stops after the core, so a fresh install starts without example content;
running `pnpm db:setup` again later adds the demo data (both files are
`ON CONFLICT DO NOTHING`). `lib/db/seed-sequences.sql` runs last either way —
without it the first app-side INSERT reuses id 1 and collides.

Both files seed **neutral default data** — no brand-specific content:

- 4 pages: `home`, `about-me`, `contact`, `termine` (all landing type)
- 14 nav items — navbar: Home, Über mich, Termine, Kundenstimmen, Blog, Kontakt;
  footer: Home, Über mich, Kundenstimmen, Blog, Kontakt, AGB, Datenschutz, Impressum.
  Every entry points at a route that a default install actually serves — the
  core seed never links a module that is off by default
- 4 contact form templates (`general`, `hero_contact_quick`, `landing_contact`,
  `projektanfrage` — the last one demos select fields and a longer form)
- 77 page-builder components in the registry table
- 4 legal pages (`agb`, `datenschutz`, `impressum`, `nutzungsbedingungen`; each
  carries a DE and an EN column)

The `demo` preset (`seed-demo.sql`) adds on top:

- one demo blog post, testimonial and event. Their dates are relative
  (`now()` / `current_date + 21`), so the event never shows up already expired
- one demo quiz — behind the `quiz` module, which is off by default
- 2 shop products and a discount code, 2 customers with one contact person, one
  demo redirect — all behind modules that are off by default, so they only
  become visible once the module is switched on
- 1 demo service (`beratungstermin`) plus its bookable slots, so `/booking` is
  completable out of the box. The slot dates are generated relative to `now()`
  in the seed (next 14 days, weekdays, 10:00/11:00/14:00), not hardcoded — a
  fixed date would leave every later install with an empty booking page

Neutral means, precisely: no brand names, no third-party trademarks, no real
people, no brand images, no outbound link to any external account or CDN, and
no copy that presupposes an industry, a business model or a target audience.
The component defaults are demonstrative placeholders: they show what a
component is for without selling anything.
The only external URLs the seed contains are `example.com` placeholders and the
EU ODR platform link that German T&Cs are required to carry.

`pnpm check brand` is what enforces that. It runs two kinds of
check and exits non-zero on any hit:

1. **repo-wide** — brand names, real people, third-party trademarks (bare
   social-platform names included) and external social URLs
2. **content** — industry copy (coaching, training, nutrition, competition,
   … terms) in the files a fresh install actually renders: `lib/db/seed.sql`,
   `components/pagebuilder/`, `lib/site/` and the admin pagebuilder/docs pages

Both filter a short, commented allowlist: frozen registry identifiers
(`components.key` is referenced by saved pages, so `coach_intro_1` and friends
keep their keys even though the copy around them is neutral now), the social
link/icon registry where a platform name is the feature. Run the sweep after editing the seed. It is the definition of the claim
above, so treat a green run as the guarantee and nothing more.

The defaults are still *demo* copy, deliberately: an empty component teaches a
new user nothing, so each one ships a placeholder that shows what it is for
("Beispiel 1", "Team Member 1", "Score 42"). Replace it with real content under
`/admin/seiten` after setup (the Props Manager at `/admin/pagebuilder/props` is
the same data one layer rawer).

---

## Authorization

There is no RLS. The Supabase-era policies are gone, and the database grants the
app's role full access to every table — so **the only thing standing between a
request and the data is the check in the code path that serves it.**

- Server Actions each guard themselves. A Next.js layout does *not* run for a
  Server Action: every `"use server"` function is its own POST endpoint,
  reachable by anyone who can guess its id. `requireAdminAccess()` in
  `app/(admin)/layout.tsx` protects the *page*, not the actions.
- Guards live in `lib/admin/require-admin.ts` — `requireAdminAccess()` for pages
  and actions, `requireAdminApiAuth()` for `/api/admin/*` route handlers.
- User-scoped reads filter by the session user's id explicitly. Ownership is
  compared with exact equality, never a `LIKE`/prefix match.
- `pnpm check guards` parses the TypeScript AST of every server action and
  fails if one does not reach a guard. Actions that are public on purpose are
  listed by name in `scripts/check-action-guards.mjs`. Run it before you commit.

### Getting the first admin

The one request that cannot be authorized by a session, because on a fresh
install there is no account to hold one. It is authorized by a **setup key**
instead — 24 characters of entropy that exist in exactly two places: the
`system_settings` row that stores them and the server log that printed them.
`instrumentation.ts` writes the banner on every start while the install has no
administrator; `/setup` takes the key, creates the account and promotes it in a
single `update … where not exists (select 1 … role = 'admin')`, then deletes the
key row.

What this replaced: the first account on an install with zero users was
promoted automatically. Whoever reached `POST /api/auth/sign-up/email` first
owned the CMS, and between `db:setup` and the operator's first login that was
open to anyone who knew the URL. Nothing promotes on sign-up any more —
`pnpm check setup-key` and `pnpm check auth-throttle` (both with
`BOOTSTRAP_DB=1`) assert exactly that on an empty database.

The condition for `/setup` is "this install has **no administrator**", not "no
users" — otherwise an install whose only admin was deleted could never be
administered again. That is safe only because the key gates it: access hangs on
the secret, not on who showed up first.

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| `Missing DATABASE_URL` | Either the env file is `.env.local` instead of `.env` (only `.env` or `$ENV_FILE` is read), or `frontend/.env` is not a symlink to the root `.env` — check with `ls -l frontend/.env`, fix with `ln -s ../.env frontend/.env`. |
| `Cannot connect to the Docker daemon`, or `dial unix /var/run/docker.sock: connect: no such file or directory` | Docker Desktop (or the Docker daemon) is not running. Start it and wait until it reports "Engine running", then re-run `docker compose up -d --wait`. |
| `ECONNREFUSED ...:5433` | Containers not up. `docker compose up -d --wait` **from the repo root**. If they are up, the root `.env` and `DATABASE_URL` disagree on the port — `docker compose config \| grep published`. |
| Login fails with "User not found" | No admin exists yet — see Quick Start step after 7. |
| better-auth rejects a valid login | `BETTER_AUTH_URL` does not match the origin the app is served on. |
| Root layout throws on `new URL(...)` | `NEXT_PUBLIC_SITE_URL` holds a placeholder. Unset it locally. |
| `Parsing CSS source code failed` in `globals.css` at a line number the file does not have | Stale Turbopack cache. `rm -rf .next` and restart. |
| Port 5432 or a `frontend-*` container in `docker ps` | A different project. This one publishes 5433 and its containers are named `nextcms-*`. |

---

## Project Structure

```
app/
  (landing)/              # Home page (direct widget composition)
  (default)/              # Public pages (about-me, blog, booking, quiz, etc.)
  (admin)/admin/          # Admin dashboard
  api/
    admin/                # Admin API routes (auth required)
    public/               # Public API routes (no auth)
  setup/                  # First-admin bootstrap, gated by the setup key

components/
  pagebuilder/
    default-components/
      hero/               # Hero variants (hero1-hero7, hero1-withform)
      library/            # Extended component library (30+ animated/static)
      shared/             # Shared utilities (InViewLift, CountUpValue)
      pages/              # Landing page templates (landingPage1-11)
      *.tsx               # Core components (method, faq, kpi, coach-intro, etc.)
  admin/                  # Admin-specific components
  booking/                # Public booking flow
  layout/                 # Navigation, footer, loading
  ui/                     # shadcn/ui primitives

lib/
  db/                     # Drizzle schema, migrations, seed.sql, client
  auth/                   # better-auth server + store, setup key
  page-builder/           # Props store, page types, schema
  modules/                # Module toggle system (termine, events)
  email/                  # Email templates and sending
  appointments/           # Booking system types & repository

scripts/
  db-setup.ts             # Apply migrations + seed
  db-migrate.ts           # Generate + apply migrations
  db-reset.ts             # Drop public + drizzle schemas
  storage-setup.ts        # Create MinIO buckets
  create-admin.ts         # Create or promote an admin user
  sync-builder-components.ts  # Sync component registry to DB
  load-env.ts             # Reads `.env`, or $ENV_FILE if set
  check-*.ts              # Standalone regression checks (auth throttle, ownership, ...)

instrumentation.ts        # Runs once per server start; logs the setup key
.env -> ../.env           # Symlink. The real file is in the repo root.
```

One level up, in the repo root:

```
docker-compose.yml        # Postgres (5433) + MinIO (9000/9001), project name `nextcms`
.env                      # The one env file — compose and the app both read it
.env.example
LICENSE
README.md                 # Short front page; this file is the deep reference
```

---

## Architecture

### Page Builder

- **Pages** in `pages` table with `default_props` (JSONB)
- **Components** in `components` table with `default_props` and `props_schema`
- **Props resolution**: Component DB defaults → Page DB overrides (2-layer merge)
- **Props Manager** at `/admin/pagebuilder/props` for live editing per component/page
- **Builder** at `/admin/pagebuilder` for section composition

#### Props Schema Rules

When writing `props_schema` for components or pages:

- Groups use `"schema"` (not `"fields"`) for sub-fields
- Arrays of objects use `"type": "repeater"` with `"itemSchema"` (not `"type": "json"`)
- Scalar arrays use `"type": "text_list"`

### Component Design Rules

All default components follow these rules:

- No hardcoded string defaults — all content comes from DB
- Conditional rendering — empty fields render nothing
- CTA buttons only render when both label AND href are non-empty
- Array props safely handled with `Array.isArray()` checks

### Home Page

Direct widget composition — renders widgets independently, bypassing any wrapper component. Each widget resolves its own props from component defaults + page overrides.

### Module System

Twelve features can be toggled under Settings > Module. **`MODULES` in
`lib/modules/types.ts` is the single place a module is defined** — label,
description, group, default state, sidebar sections and dependencies. Keys,
`DEFAULT_MODULE_CONFIG` and `MODULE_SIDEBAR_MAP` are derived from it; only the
icon lives in the settings UI, with a fallback, so a module can never be
present in code but missing from the toggle page.

| On by default | Off by default |
|---|---|
| `termine`, `events`, `testimonials`, `blog`, `analytics` | `quiz`, `qrCodes`, `bugs`, `newsletter`, `shop`, `kunden`, `mcp` |

The seed deliberately writes **no** `modules` row. With the key unset,
`getModuleConfig()` returns `DEFAULT_MODULE_CONFIG` verbatim, so a fresh
install is exactly the table above and nothing else. A seeded row would be a
second definition of the same thing, free to drift from the code — which is
what happened before: it forced `quiz` on while `MODULES.quiz.default` was
`false`, and because it lived in the core seed, `--preset=minimal` inherited it
too. Ship a different cut by picking a `MODULE_PRESETS` entry in
`/admin/settings/modules`, not by seeding the row back.

A module's admin pages call `notFound()` when it is off, and that call sits in
the page's default export **above any `<Suspense>`**. Below a boundary the
response headers are already out, so `notFound()` can only stream 404 *content*
into a 200 — which is what `/admin/shop` did until the gates were hoisted.
`pnpm check module-gate-status` enforces the ordering and also fails if
`app/(admin)/layout.tsx` wraps `children` in Suspense again, since that one
boundary defeats every page below it.

**Dependencies are enforced, not just displayed.** A module lists what it needs
in `requires`; `normalizeModuleConfig()` switches off anything whose base is
missing, transitively, and it runs on both the write and the *read* path — the
config is a jsonb row that psql, an import or a backup restore can leave in a
state the UI would never produce. Switching a module on pulls its requirements
up with it; switching one off names in the UI what went with it. `MODULE_PRESETS`
(Website · Website + Shop · Betrieb · Minimal) sets a whole starting point at
once — the per-clone question is usually "what kind of customer is this", not
"which of eleven checkboxes". `npx tsx lib/modules/__check.ts` asserts the
registry is cycle-free, that every `requires` entry exists and that each preset
is a valid state.

A disabled module is meant to look like it does not exist:

- the admin sidebar hides the section (`MODULE_SIDEBAR_MAP` → `app/(admin)/layout.tsx`),
- its public pages and admin pages call `notFound()`,
- its `/api/public/*` and `/api/admin/*` routes return **404**, not 403,
- `app/sitemap.ts` skips both the entries and the queries behind them.

Two things this is *not*:

- **Not an authorization boundary.** Admin routes keep their
  `requireAdminAccess()` / `requireAdminApiAuth()` guard, and that guard runs
  *first* — an anonymous request gets 401 and never learns the module state.
  Server actions inside admin pages deliberately carry only the auth guard: an
  admin can flip the toggle back on anyway.
- **Not a link rewriter.** `components/layout/menu-data.ts` still hardcodes
  `/blog`, and a few pagebuilder demo blocks link there too. With the blog
  module off, those links point at a 404.

### Scheduled Publishing

`pages.publish_at` and `blog_posts.publish_at` hold the planned time; the
switch to `status = 'published'` happens when something calls
`POST /api/cron/publish`. **Nothing calls it out of the box** — without a
scheduler, `publish_at` does nothing.

```bash
# 1. Generate the token and put it in .env
openssl rand -hex 32          # → CRON_SECRET=…

# 2. Wire up a scheduler (hourly is plenty)
0 * * * * /path/to/repo/scripts/cron-publish.sh >>/var/log/nextcms-publish.log 2>&1
```

The endpoint is public and it writes, so `CRON_SECRET` is its only protection:
bearer token, constant-time comparison, fail closed — an unset variable means
every request gets 401. The run goes over HTTP rather than straight to the DB
because publishing has to call `revalidatePath()`, which only works inside a
Next.js request. Deployed via `scripts/deploy.sh`, the cron entry belongs on
the **host** and points at the public domain — the container has no cron.

### Shop Payment Flow

`createCheckout()` (`lib/shop/checkout.ts`) prices the cart **server-side** —
the client only ever sends `productId` and `quantity` — writes a `pending`
order plus items in one transaction, and hands Stripe the order number as
session metadata.

Everything after the payment lives in `lib/shop/fulfillment.ts`, driven by
`app/api/webhooks/stripe/route.ts`:

| Stripe event | Effect |
|---|---|
| `checkout.session.completed` | order → `paid`, stock decremented, discount `redeemed_count` incremented |
| `checkout.session.expired` | order → `cancelled` (only from `pending`) |
| `charge.refunded` | order → `refunded` — stock and redemption are **not** rolled back |

Stripe redelivers events, so every state change is a conditional
`UPDATE … WHERE status = 'pending' … RETURNING`: the second delivery hits zero
rows and books nothing twice. Known ceiling: stock is decremented on payment,
not reserved at checkout, so the same last item can be sold twice in the window
between cart and payment. `pnpm check shop` covers the booking rules.

### Appointment System

- Admin creates **Services** with auth requirements (none, key_only, registered_users)
- Admin manages time **Slots** with capacity and calendar view
- Public **booking page** at `/booking` with service selection, slot picker, booking form
- **Booking numbers** and **invite keys** for controlled access

### Contact System

- Dynamic **form templates** managed in admin
- **Ticket system** with conversation threads
- **Admin messaging** — send messages with embedded tool links (contact form, booking)

---

## Key Tables

| Table | Purpose |
|---|---|
| `auth_user` | Accounts. `role` is the single source of admin authority (`"admin"`). |
| `auth_account` / `auth_session` / `auth_verification` | better-auth credentials, sessions, tokens. Never exported by the backup tooling. |
| `pages` | Page definitions with default_props |
| `components` | Component registry with schemas |
| `page_sections` / `components_section` | Builder page composition |
| `contact_requests` / `contact_request_messages` | Ticket system |
| `contact_form_templates` | Dynamic forms |
| `user_profiles` | User profile data |
| `services` | Bookable services |
| `appointment_slots` | Time slots with capacity |
| `bookings` | Booking records |
| `booking_numbers` / `invite_keys` | Access control |
| `blog_posts` / `blog_categories` | Blog system |
| `page_seo` | SEO metadata per page |
| `nav_items` | Navigation links (navbar + footer) |
| `system_settings` | App-wide settings + module toggles |

---

### Content interfaces (REST API + MCP)

With the `mcp` module on, the instance exposes its own content through **two
transports over one registry of operations** (`lib/mcp/tools.ts`):

| | Endpoint | For |
|---|---|---|
| REST | **`/api/v1`** | scripts, automation, other applications, `curl` |
| MCP | **`/api/mcp`** | AI tools (Claude Desktop, Cursor …), Streamable HTTP, stateless, one server per request |

Both accept the **same tokens** (created under `/admin/mcp`), write the same
change log and share the same undo. The business logic lives in the registry and
nowhere else — two interfaces with two behaviours would mean a bug fixed in one
is still live in the other.

```
GET    /api/v1                                  self-description of the API
GET    /api/v1/openapi.json                     OpenAPI 3.1, derived from the registry
GET    /api/v1/pages                            list pages
POST   /api/v1/pages                            create a builder page (draft)
GET    /api/v1/pages/{slug}                     one page: props, schema, blocks
PATCH  /api/v1/pages/{slug}                     change props (code pages)
PUT    /api/v1/pages/{slug}/status              publish / back to draft
POST   /api/v1/pages/{slug}/blocks              append a block
PATCH  /api/v1/pages/{slug}/blocks/{blockId}    change a block's props
DELETE /api/v1/pages/{slug}/blocks/{blockId}    remove a block
GET    /api/v1/components                       available blocks with their field schemas
```

```bash
curl -H "Authorization: Bearer $TOKEN" https://example.test/api/v1/pages/home
curl -X PATCH -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"props":{"title":"New headline"}}' \
     https://example.test/api/v1/pages/home/blocks/BLOCK_ID
```

**Where a page's content lives depends on its type, and the interfaces respect
that.** A `builder_page` stores everything in one JSON document in
`page_documents` (draft + published, with a revision) — its text sits in the
blocks, so `update_block_props` is the way in, and `PATCH /pages/{slug}` is
refused with a 409 that says so rather than writing to a column nobody renders.
A code page (`landing_page` & co.) keeps its content in `pages.default_props`
and may carry extra `page_sections`; there `update_page_props` is correct. Both
paths meet behind the same tool names.

Nine operations, deliberately coarse and safe rather than fine and powerful:
`list_pages`, `get_page`, `list_blocks` (read) and `update_page_props`,
`update_block_props`, `add_block`, `remove_block`, `create_page`,
`set_page_status` (write). There is no `run_sql`, no `write_file`, no `exec` — a
model that gets it wrong should at worst put text in the wrong place, and that
is one click away from being undone.

Every call is logged. Every **change** stores the state from before it, so a
single button restores it — that is cheap here because it is all data: one
version back is an UPDATE, not a deployment. It is also the part that cannot be
retrofitted, since by then the previous state is already overwritten.

Authorization is the token, checked once centrally in the route handler — the
same shape as `/api/admin/*` checking its admin guard once. There is no session
or cookie path into either interface, which is also why CSRF is not a concern
here. Tokens are stored as a SHA-256 hash; the plaintext is shown exactly once.
A read-only token gets a 403 on every writing route. Two rate limits apply, one
per IP on the endpoint and one per token on writes; the IP limit runs *before*
the token check, so guessing tokens is not free.

`lib/mcp/__check.ts` refuses any tool whose name suggests SQL, files, processes
or credentials — that boundary is the whole security promise of the module.
`lib/api/__check.ts` holds the REST layer to the registry (every operation
points at a real tool, no writing operation hides behind a GET, every tool is
reachable), and `pnpm check content-api` drives the real handlers against the
database: anonymous is 401, read-only is 403, a block added through the API ends
up in the *page document*, publishing writes `published_document`, and a change
is undoable afterwards.

## Public Pages

Every route below is seeded and renders real content on a fresh install.

| Path | What it is |
|---|---|
| `/` | Home — direct widget composition, props from `pages.default_props` |
| `/about-me` | About page, same props mechanism |
| `/contact` | Contact form, driven by `contact_form_templates` |
| `/blog` · `/blog/[slug]` | Blog index and post |
| `/termine` | Public events/appointments list (DB-driven) |
| `/events/[slug]` | Event detail **with a registration form** (name, email, notes) |
| `/booking` | Booking flow: pick a service, pick a slot, submit. Seeded with one demo service ("Beratungstermin (Demo)") and 30-minute slots on the next 14 days' weekdays, generated relative to `now()` at seed time so they are never in the past |
| `/quiz` · `/quiz/[slug]` | Quiz index and quiz run |
| `/testimonials` | Testimonials and reviews. Client-rendered from `/api/public/testimonials` and `/api/public/reviews`, so the page's *server* HTML is intentionally chrome-only |
| `/agb` · `/datenschutz` · `/impressum` · `/nutzungsbedingungen` | Legal pages (plus their EN aliases) |
| `/bildnachweise` | Image credits |

`/events` (no slug) 308-redirects to `/termine` — that is deliberate, see the
`redirects()` block in `next.config.ts`. Switching the **Termine** module off
makes `/booking` return 404; `/termine` and `/events/[slug]` are not gated and
keep rendering (see Module System below).


### Public API envelope

Every `/api/public/*` handler answers with one shape:

```jsonc
// GET — read
{ "ok": true, "data": ... }        // `data` is the payload, always
// POST — write
{ "ok": true, "bookingId": "…" }   // `ok` plus whatever the write produced
// any method, on failure
{ "error": "message" }             // with a non-2xx status
```

On a GET, `data` is whatever the route is about: an array for collections
(`/services`, `/services/[slug]/slots`, `/events`, `/testimonials`,
`/reviews`, `/newsletter/categories`), a single object for single resources
(`/contact/forms?key=…`, `/events/[slug]`). Routes that carry extra metadata
put it beside `data`, never instead of it. No public route returns a bare
array — a bare array cannot grow a field later without breaking every caller.

---

## Admin Features

| Section | Path | Description |
|---|---|---|
| Dashboard | `/admin` | Overview |
| Analytics | `/admin/analytics` | Page view analytics |
| Pages | `/admin/seiten` | Simplified per-page content editor |
| Page Builder | `/admin/pagebuilder` | Section-based page editor |
| Props Manager | `/admin/pagebuilder/props` | Edit component/page props |
| Components | `/admin/components` | Component registry |
| Contact | `/admin/contact` | Tickets, forms, messaging |
| Termine | `/admin/termine` | Services, slots, calendar, bookings, codes. The section has no index page of its own — `/admin/termine` redirects to `/admin/termine/services`; the other four are `slots`, `calendar`, `bookings`, `keys` |
| Events | `/admin/events` | Events and registrations |
| Blog | `/admin/blog` | Posts and categories |
| Quiz | `/admin/quiz` | Quiz engine |
| Newsletter | `/admin/newsletter` | Subscribers and campaigns |
| Testimonials | `/admin/testimonials` | Testimonial entries |
| QR Codes | `/admin/qr-codes` | QR code generator |
| Media | `/admin/media` | Media library |
| Users | `/admin/users` | User management + roles |
| Navigation | `/admin/navigation` | Navbar and footer links |
| SEO | `/admin/seo` | SEO metadata manager |
| Security | `/admin/security` | Auth config, registration kill-switch |
| Interfaces (API & MCP) | `/admin/mcp` | Tokens and change log for `/api/v1` and `/api/mcp` |
| Shop | `/admin/shop` | Products, orders, discount codes |
| Customers | `/admin/kunden` | Private and company customers with contacts |
| Categories | `/admin/categories` | Page categories |
| Redirects | `/admin/redirects` | Source → destination with status code |
| Bugs | `/admin/bugs` | Bug tracker |
| Legal | `/admin/legal` | Legal pages editor |
| Docs | `/admin/docs` | Hand-written in-app help for editors (not the `doc.md` files) |
| Settings | `/admin/settings` | App settings + module toggles |

Sections belonging to a module that is switched off answer with a real
**404**, not an empty page — the gate runs in the page's default export,
above any `<Suspense>`. They are also hidden from the sidebar. Switch them
on under `/admin/settings/modules`.
