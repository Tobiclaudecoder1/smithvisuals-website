-- ============================================================
-- nextCMS — Demo-Inhalte (Preset "demo")
--
-- Getrennt von seed.sql, damit eine frische Installation zwischen einem
-- leeren Start (Preset "minimal") und Beispieldaten wählen kann:
--   pnpm db:setup                  → Kern + Demo (Default)
--   pnpm db:setup --preset=minimal → nur der Kern
--   Demo nachträglich: pnpm db:setup nochmal ohne --preset laufen lassen
--   (Migrationen und Seeds sind idempotent, ON CONFLICT DO NOTHING)
--
-- Alles hier ist löschbar, ohne dass etwas kaputtgeht. Der Kern (Komponenten-
-- Registry, Seiten, Navigation, Einstellungen, Rechtstexte) steht in seed.sql.
-- Die Sequenz-Angleichung läuft danach separat aus seed-sequences.sql.
-- ============================================================

BEGIN;
-- ─────────────────────────────────────────────────────────────
-- Demo content (blog post, testimonial, event, quiz)
-- ─────────────────────────────────────────────────────────────

INSERT INTO public.blog_posts (title, slug, excerpt, content, status, author_name, published_at, meta_title, meta_description, reading_time_minutes, created_at, updated_at) VALUES (
  'Willkommen in eurem neuen CMS',
  'willkommen',
  'Ein kurzer Rundgang durch Page-Builder, Blog und Terminverwaltung.',
  -- Markdown, nicht HTML: blog_posts.content wird von renderMarkdown() gerendert,
  -- das rohes < / > bewusst escapet (XSS-Schutz).
  'Dieses Projekt ist ein CMS-Template mit Page-Builder, Blog, Terminverwaltung und Quiz-Engine. Alle Inhalte auf dieser Seite lassen sich im Admin-Bereich unter `/admin` bearbeiten.

Dieser Beitrag ist ein Platzhalter — ersetze ihn durch deinen eigenen ersten Blog-Post.',
  'published',
  'Team',
  now(),
  'Willkommen in eurem neuen CMS',
  'Ein kurzer Rundgang durch Page-Builder, Blog und Terminverwaltung.',
  2,
  now(),
  now()
) ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.testimonials (id, name, role, company, content, rating, is_featured, is_active, sort_order, created_at, updated_at) VALUES (
  1,
  'Jane Doe',
  'Projektleitung',
  'Beispiel GmbH',
  'Das CMS hat uns geholfen, unsere Website in wenigen Tagen live zu bringen — ohne Entwickler-Aufwand für jede kleine Änderung.',
  5,
  true,
  true,
  1,
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;

-- Datum relativ zu current_date, nicht fest verdrahtet — aus demselben Grund
-- wie bei den Slots weiter unten: ein festes Datum macht aus jeder Installation
-- nach diesem Tag einen abgelaufenen Termin, und /events zeigt nichts mehr.
INSERT INTO public.events (id, name, slug, description, event_date, event_time, event_end_date, event_end_time, location, registration_type, max_participants, registration_open, requires_payment, is_active, is_featured, sort_order, created_at, updated_at) VALUES (
  1,
  'Kickoff-Workshop',
  'kickoff-workshop',
  'Ein Einstiegs-Workshop, um das neue System kennenzulernen.',
  current_date + 21,
  '10:00:00',
  current_date + 21,
  '16:00:00',
  'Musterstraße 1, 12345 Musterstadt',
  'participant',
  30,
  true,
  false,
  true,
  true,
  1,
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;

-- Das Quiz-Modul ist per Default aus (lib/modules/types.ts) — wie bei Shop und
-- Kunden liegen die Daten nur bereit. Nach dem Einschalten unter
-- /admin/settings/modules ist /quiz erreichbar; der Menuepunkt wird unter
-- /admin/navigation angelegt (der Seed setzt keinen, der ins Leere zeigt).
INSERT INTO public.quizzes (id, slug, title, description, intro, mode, is_published, sort_order, result_intro, result_bands, created_at, updated_at) VALUES (
  '11111111-1111-1111-1111-111111111111',
  'wissens-quiz',
  'Wissens-Quiz',
  'Teste dein Wissen in ein paar kurzen Fragen.',
  'Drei kurze Fragen — mal sehen, wie gut du abschneidest.',
  'knowledge',
  true,
  1,
  'Dein Ergebnis',
  '[{"min_pct": 0, "title": "Ausbaufähig", "text": "Schau dir die Auflösungen nochmal an."}, {"min_pct": 67, "title": "Gut gemacht!", "text": "Du kennst dich gut aus."}]'::jsonb,
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.quiz_questions (id, quiz_id, sort_order, prompt, explanation, options) VALUES
  ('11111111-1111-1111-1111-111111111112', '11111111-1111-1111-1111-111111111111', 1, 'Aus wie vielen Zeichen sollte ein gutes Passwort mindestens bestehen?', 'Empfohlen werden mindestens 12 Zeichen.', '[{"label": "6", "correct": false}, {"label": "8", "correct": false}, {"label": "12", "correct": true}]'::jsonb),
  ('11111111-1111-1111-1111-111111111113', '11111111-1111-1111-1111-111111111111', 2, 'Welches Format eignet sich am besten für Web-Fotos mit Transparenz?', 'PNG (oder WebP) unterstützt Transparenz, JPEG nicht.', '[{"label": "JPEG", "correct": false}, {"label": "PNG", "correct": true}, {"label": "BMP", "correct": false}]'::jsonb),
  ('11111111-1111-1111-1111-111111111114', '11111111-1111-1111-1111-111111111111', 3, 'Wofür steht CMS?', NULL, '[{"label": "Content Management System", "correct": true}, {"label": "Computer Mail Service", "correct": false}, {"label": "Central Media Storage", "correct": false}]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Demo service + bookable slots for /booking.
--
-- auth_requirement 'none' and booking_number_required false, so the flagship
-- booking flow is completable on a fresh install without an invite key.
-- ─────────────────────────────────────────────────────────────

INSERT INTO public.services (id, name, slug, description, duration_minutes, price_cents, price_label, location, is_active, sort_order, auth_requirement, booking_number_required, max_per_slot, created_at, updated_at) VALUES (
  1,
  'Beratungstermin (Demo)',
  'beratungstermin',
  'Demo-Service aus dem Seed. Zeigt den kompletten Buchungsablauf. Unter /admin/termine/services bearbeiten oder löschen.',
  30,
  NULL,
  'Kostenlos',
  'Online (Videocall)',
  true,
  1,
  'none',
  false,
  2,
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;

-- Slot dates are generated relative to now(), not hardcoded: a fixed date would
-- turn every install after that date into the "keine Termine" empty state.
-- Next 14 days, weekdays only, three 30-minute windows per day.
INSERT INTO public.appointment_slots (service_id, slot_date, start_time, end_time, capacity, status)
SELECT 1, day::date, t.start_time, t.start_time + interval '30 minutes', 2, 'available'
FROM generate_series(current_date + 1, current_date + 14, interval '1 day') AS day
CROSS JOIN (VALUES (time '10:00'), (time '11:00'), (time '14:00')) AS t(start_time)
WHERE extract(isodow FROM day) < 6
  AND NOT EXISTS (SELECT 1 FROM public.appointment_slots);

-- ─────────────────────────────────────────────────────────────
-- Demo-Shop: zwei neutrale Produkte und ein Rabattcode.
-- Das Shop-Modul ist per Default aus (lib/modules/types.ts) — die Daten liegen
-- nur bereit, damit /admin/shop nach dem Einschalten nicht leer ist.
-- ─────────────────────────────────────────────────────────────
INSERT INTO public.shop_products (id, slug, sku, name, short_description, description, currency, price_cents, vat_rate, inventory_count, track_inventory, is_active, sort_order, created_at, updated_at) VALUES
(1, 'demo-produkt', 'DEMO-001', 'Demo-Produkt', 'Beispielprodukt aus dem Seed.', 'Demo-Produkt aus dem Seed. Unter /admin/shop bearbeiten oder löschen.', 'EUR', 2900, '19.00', 25, true, true, 1, now(), now()),
(2, 'demo-produkt-digital', 'DEMO-002', 'Demo-Produkt (digital)', 'Beispiel ohne Lagerbestand.', 'Digitales Demo-Produkt aus dem Seed, Bestandsführung deaktiviert.', 'EUR', 900, '19.00', 0, false, true, 2, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shop_discounts (id, code, discount_type, amount, currency, minimum_order_cents, max_redemptions, is_active, created_at, updated_at) VALUES
(1, 'DEMO10', 'percentage', 10, 'EUR', 0, 100, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Demo-Kundenstamm: je ein Privat- und ein Firmenkunde.
-- Das Kunden-Modul ist per Default aus (lib/modules/types.ts) — die Daten
-- liegen nur bereit, damit /admin/kunden nach dem Einschalten nicht leer ist.
-- ─────────────────────────────────────────────────────────────
INSERT INTO public.customers (id, kind, name, company_name, email, phone, billing_street, billing_postal_code, billing_city, billing_country, vat_id, notes, is_active, created_at, updated_at) VALUES
(1, 'person', 'Erika Mustermann', NULL, 'erika.mustermann@example.com', '+49 30 1234567', 'Musterweg 12', '10115', 'Berlin', 'Deutschland', NULL, 'Demo-Kunde aus dem Seed.', true, now(), now()),
(2, 'company', 'Muster GmbH', NULL, 'buchhaltung@muster-gmbh.example', '+49 40 7654321', 'Industriestraße 5', '20095', 'Hamburg', 'Deutschland', 'DE123456789', 'Demo-Firmenkunde aus dem Seed.', true, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.customer_contacts (id, customer_id, name, role, email, phone, created_at, updated_at) VALUES
(1, 2, 'Max Muster', 'Einkauf', 'max.muster@muster-gmbh.example', '+49 40 7654322', now(), now())
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Demo-Weiterleitung für /admin/redirects.
-- ─────────────────────────────────────────────────────────────
INSERT INTO public.redirects (source, destination, status_code, is_active, note) VALUES
('/alte-seite', '/', 301, true, 'Demo-Weiterleitung aus dem Seed.')
ON CONFLICT (source) DO NOTHING;

COMMIT;
