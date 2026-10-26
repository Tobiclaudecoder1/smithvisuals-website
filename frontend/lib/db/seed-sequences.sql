-- ============================================================
-- nextCMS — Identity-/Serial-Sequenzen angleichen
--
-- seed.sql und seed-demo.sql setzen feste IDs. Ohne dieses Nachziehen vergibt
-- der erste INSERT aus der Anwendung erneut id 1 und kollidiert. Läuft als
-- letzter Schritt von db:setup — idempotent, beliebig oft wiederholbar.
-- ============================================================

BEGIN;

-- ─────────────────────────────────────────────────────────────
-- Realign identity/serial sequences with the explicit ids above.
-- Without this the first app-side INSERT reuses id 1 and collides.
-- ─────────────────────────────────────────────────────────────
DO $seed$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT c.oid::regclass AS tbl, a.attname AS col,
           pg_get_serial_sequence(c.oid::regclass::text, a.attname) AS seq
    FROM pg_class c
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
    WHERE c.relnamespace = 'public'::regnamespace
      AND c.relkind = 'r'
      AND pg_get_serial_sequence(c.oid::regclass::text, a.attname) IS NOT NULL
  LOOP
    EXECUTE format(
      'SELECT setval(%L, COALESCE((SELECT max(%I) FROM %s), 0) + 1, false)',
      r.seq, r.col, r.tbl
    );
  END LOOP;
END
$seed$;
COMMIT;
