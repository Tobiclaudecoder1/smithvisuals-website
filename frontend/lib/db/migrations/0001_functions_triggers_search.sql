-- Schema objects Drizzle cannot express in lib/db/schema/*.ts:
-- the updated_at trigger function + its per-table triggers, two CHECK
-- constraints, and GENERATED tsvector columns for search.
-- Kept as a separate migration so `drizzle-kit generate` never tries to
-- reconcile them against the schema snapshot.

-- Auto-touch `updated_at` on every UPDATE.
--
-- The legacy schema did this with 22 BEFORE UPDATE triggers (`set_updated_at`,
-- `trg_set_updated_at`, `quiz_set_updated_at`, ...). Drizzle was generated from
-- table/column definitions only, so they were lost and `updated_at` silently
-- stopped moving on every write path that does not set it by hand (nav_items,
-- page_categories, page_seo, components.default_props, pages.status, ...).
--
-- One trigger per table beats auditing 60+ call sites, and it keeps covering
-- write paths nobody has written yet.
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- An explicitly supplied value wins, so a backup restore (ON CONFLICT DO
  -- UPDATE) keeps the timestamps it imports instead of stamping them all now().
  IF new.updated_at IS NOT DISTINCT FROM old.updated_at THEN
    new.updated_at := now();
  END IF;
  RETURN new;
END;
$$;
--> statement-breakpoint
-- Attaches to every table that exists when this migration runs — which, since
-- 0000 is the complete baseline, is every table in the schema. A table added by
-- a LATER migration needs a follow-up migration re-running this DO block for
-- itself; cheaper than an event trigger nobody would remember either.
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.table_name
    FROM information_schema.columns c
    JOIN information_schema.tables tb
      ON tb.table_schema = c.table_schema
     AND tb.table_name = c.table_name
     AND tb.table_type = 'BASE TABLE'
    WHERE c.table_schema = 'public' AND c.column_name = 'updated_at'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t);
  END LOOP;
END $$;
-- Second half of the legacy `pages_normalize_validate_slug` trigger.
--
-- The app already normalizes (`normalizeBuilderSlug`), rejects empty slugs,
-- dots and reserved names (`lib/page-builder/reserved-slugs.ts`) — but not the
-- charset. A slug with a `/` or an umlaut still inserts fine and then never
-- resolves through the `[slug]` route. A CHECK covers every write path,
-- including the backup restore, without a trigger or another app-side guard.
ALTER TABLE "pages"
  ADD CONSTRAINT "pages_slug_format"
  CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
-- Volltextsuche ohne eigene Index-Tabelle: generierte tsvector-Spalten direkt
-- auf den Quelltabellen. Postgres haelt sie bei jedem Write selbst aktuell, es
-- gibt also keinen Sync-Job und keine Chance auf Drift.
--
-- Die Spalten stehen bewusst NICHT im TS-Schema (lib/db/schema/pages.ts,
-- blog.ts): `drizzle-kit generate` diffed das TS-Schema gegen seinen eigenen
-- Snapshot unter migrations/meta/, nie gegen die laufende DB. Was nie in einem
-- Snapshot landet, taucht im Diff nicht auf und wird nie gedroppt. Umgekehrt
-- wuerde eine Abbildung als `text` Drizzle dazu bringen, eine normale Spalte
-- anlegen zu wollen — Kollision mit der GENERATED-Definition.
ALTER TABLE public.pages
  ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('german',
      coalesce(title, '') || ' ' || coalesce(slug, '') || ' ' || coalesce(default_props::text, ''))
  ) STORED;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pages_search_vector_idx ON public.pages USING gin (search_vector);
--> statement-breakpoint
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('german',
      coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce(content, ''))
  ) STORED;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS blog_posts_search_vector_idx ON public.blog_posts USING gin (search_vector);
--> statement-breakpoint
-- Nur echte HTTP-Redirect-Codes. Ohne CHECK landet ein Tippfehler aus dem Admin
-- als 3011 in der Antwort des Redirect-Handlers.
ALTER TABLE public.redirects
  ADD CONSTRAINT redirects_status_code_check CHECK (status_code IN (301, 302, 307, 308));
