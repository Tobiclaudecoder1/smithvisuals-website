# docs/

Vier Dokumente, sehr unterschiedlich verbindlich. Diese Seite sagt, welchem
davon man trauen kann — ohne sie landet man leicht in einem Planungspapier und
haelt es fuer eine Beschreibung des Ist-Stands.

## Was gilt

| Dokument | Art | Verbindlichkeit |
|---|---|---|
| [`../README.md`](../README.md) | Setup, Scripts, Ports, Routen, Tabellen | **Ist-Stand.** Der Einstieg. |
| [`../CLAUDE.md`](../CLAUDE.md) | Die eisernen Regeln des Repos | **Ist-Stand.** Verbindlich fuer jede Aenderung. |
| [`i18n.md`](./i18n.md) | Wie Mehrsprachigkeit gebaut ist | **Ist-Stand.** Aktuell nur Deutsch aktiv. |
| [`THEME-EDITOR.md`](./THEME-EDITOR.md) | Theme-Editor | **Geplant, nicht gebaut.** Entwurf, kein Feature. |
| [`EXTENSIBILITY-ROADMAP.md`](./EXTENSIBILITY-ROADMAP.md) | Content-Type-Builder und internes Modul-SDK | **Geplant, nicht gebaut.** Verbindliche Richtung. |
| [`IDEE.md`](./IDEE.md) | Externe Plugins und weitere Ideen | **Ideenspeicher.** Nicht beschlossen. |
| [`ROADMAP.md`](./ROADMAP.md) | Ziele und Pagebuilder-Umbau | **Teilweise ueberholt.** Siehe unten. |
| [`DATA-ARCHITECTURE.md`](./DATA-ARCHITECTURE.md) | Datenmodell-Analyse und Zielmodell | **Teilweise ueberholt.** Siehe unten. |

Dazu 73 `doc.md` direkt neben den Routen (`app/(admin)/admin/*/doc.md`). Die
beschreiben je eine Seite — Datenfluss, Auth, Fallen — und sind Ist-Stand. Sie
werden **nicht** von der Anwendung ausgeliefert: kein Code liest sie, man liest
sie im Editor neben der `page.tsx`. Die Admin-Route `/admin/docs` ist etwas
anderes, naemlich eine handgeschriebene Hilfeseite fuer Redakteure.

## Die zwei ueberholten Dokumente

`ROADMAP.md` und `DATA-ARCHITECTURE.md` sind **vor** der Supabase-Migration
geschrieben. Beide tragen oben eine Tabelle, die Aussage fuer Aussage auffuehrt,
was nicht mehr stimmt. Kurzfassung: alles zu Supabase, RLS, `supabase/setup.sql`
und `db:init` ist tot. Es gibt keine RLS-Policies mehr, und **Autorisierung liegt
ausschliesslich im Anwendungscode** — der wichtigste Satz ueber dieses Repo
ueberhaupt, siehe `../CLAUDE.md`.

Was in beiden weiterhin gilt, ist die Pagebuilder-Analyse: wie `pages`,
`page_sections` und `components_section` zusammenhaengen, wo Content-Pfade sich
ueberschneiden und wohin das Zielmodell will. Dafuer sind sie aufgehoben.

Sie sind bewusst nicht "aufgeraeumt" worden. Ein Planungspapier nachtraeglich so
umzuschreiben, als haette es immer den heutigen Stand beschrieben, kostet die
Begruendung — und die Begruendung ist der einzige Grund, es zu behalten.
