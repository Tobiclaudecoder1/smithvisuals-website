# /admin/mcp — Schnittstellen (API & MCP)

Verwaltet die Zugangstoken für die beiden Schnittstellen dieser Instanz und
zeigt das Änderungsprotokoll mit Rücknahme.

| Schnittstelle | Endpunkt | Wofür |
|---|---|---|
| REST | `/api/v1` | Skripte, Automatisierung, andere Anwendungen, `curl` |
| MCP | `/api/mcp` | KI-Werkzeuge (Claude Desktop, Cursor …) |

**Ein Token gilt für beide.** Sie sind zwei Transporte über derselben
Operations-Registry (`lib/mcp/tools.ts`) — dort steht die Fachlogik, hier nur
Auth, Protokoll und Formatumwandlung. Zwei Schnittstellen mit zwei
Verhaltensweisen wären zwei Fehlerquellen, von denen man nur eine repariert.

## Datenfluss

| Aktion | Tabelle | Weg |
|---|---|---|
| Tokens laden | `mcp_tokens` | `listMcpTokens()` (lib/mcp/tokens.ts) |
| Token anlegen | `mcp_tokens` | Server Action `createTokenAction` |
| Token sperren/freigeben | `mcp_tokens` | Server Action `toggleTokenAction` |
| Token löschen | `mcp_tokens` | Server Action `deleteTokenAction` |
| Protokoll laden | `mcp_audit_log` | `listAuditEntries()` (lib/mcp/audit.ts) |
| Änderung zurücknehmen | je nach Typ | Server Action `undoAction` → `applyUndo()` |
| Operationsliste anzeigen | — | `describeApi()` (lib/api/operations.ts), abgeleitet aus der Registry |

## Auth
- Zugang: `requireAdminAccess()` in `app/(admin)/layout.tsx`. Das erzwingt die
  **Admin-Rolle**, nicht nur einen Login — anonym → `/auth/login`, eingeloggt
  ohne Rolle → `/`. Der Cookie-Peek im Proxy ist nur ein Vorfilter.
- Server Actions guarden sich selbst. Ein Layout guarded keine Action: jede
  `"use server"`-Funktion ist ein eigener POST-Endpoint, erreichbar fuer jeden,
  der die ID erraet. `pnpm check guards` erzwingt das.
- Zusätzlich prüft jede Action das Modul-Gate (`requireMcpAdmin`): ist die
  Schnittstelle aus, lässt sich auch kein Token dafür anlegen.
- Modul-Gate: `mcp`. Ist das Modul aus, antworten **beide** Endpunkte und diese
  Seite mit **404** (`notFound()` im Default-Export, vor der `<Suspense>`-
  Grenze) und der Sidebar-Eintrag verschwindet. Schalter unter
  `/admin/settings/modules`.
- Datenzugriff laeuft ueber Drizzle (`lib/db/client`). Es gibt kein RLS und
  keine Service-Role; die Autorisierung liegt vollstaendig im Code.

**Die Endpunkte `/api/v1` und `/api/mcp` benutzen diese Guards NICHT.** Dort
gibt es keine Session, sondern ein Bearer-Token. Geprüft wird einmal zentral im
Route-Handler (`lib/api/handler.ts` bzw. `app/api/mcp/route.ts`) — genau wie
`/api/admin/*` seinen Admin-Guard einmal prüft. Die Operationen in
`lib/mcp/tools.ts` sind deshalb Repository-Code ohne eigene Guards und von außen
nicht erreichbar. Es gibt **keinen Cookie-Pfad** in die Schnittstellen; ein
zufällig als Admin eingeloggter Browser kommt dort nicht rein, und damit ist
CSRF gegen sie kein Thema.

## Hinweise / Fallen
- **Der Klartext eines Tokens existiert genau einmal.** Gespeichert wird nur
  ein SHA-256-Hash; nach dem Ausblenden gibt es keinen Weg, ihn wieder
  anzuzeigen. Verloren = neues Token.
- SHA-256 statt bcrypt/argon2 ist Absicht: ein Token ist 32 zufällige Bytes,
  kein von Menschen gewähltes Passwort. Es gibt nichts zu erraten, also braucht
  es auch keine künstliche Verlangsamung — die würde nur jeden Request teuer
  machen.
- **Wo der Inhalt einer Seite liegt, hängt am Seitentyp.** Eine `builder_page`
  steckt vollständig in einem JSON-Dokument in `page_documents`; ihre Texte
  stehen in den Blöcken, also `update_block_props` bzw.
  `PATCH /api/v1/pages/{slug}/blocks/{blockId}`. `update_page_props` wird für
  sie mit 409 abgelehnt — die Spalte `default_props` rendert dort niemand, ein
  Schreibvorgang dorthin wäre erfolgreich und wirkungslos zugleich. Code-Seiten
  (`landing_page` & Co.) sind umgekehrt: `default_props` ist richtig, plus
  optionale Extra-Sections in `page_sections`.
- **Eine Änderung an einer veröffentlichten Seite ist sofort öffentlich.** Der
  Save-Pfad schreibt bei `status = 'published'` Entwurf und veröffentlichten
  Stand — genau wie das Speichern im Editor. Bei einem Entwurf bleibt sie im
  Entwurf.
- `set_page_status` läuft für Builder-Seiten über den Save-Pfad und nicht per
  `UPDATE pages SET status`. Nur so entsteht das `published_document`; ohne das
  gälte die Seite als veröffentlicht und wäre öffentlich ein 404.
- Speichert jemand parallel im Editor, scheitert der schreibende Aufruf am
  Revisionskonflikt (409) statt den Editor-Stand zu überschreiben. Neu lesen und
  wiederholen ist die richtige Antwort darauf.
- **Rücknehmbar ist nur, was einen Vorzustand hat.** Lesende Aufrufe stehen mit
  `before = null` im Protokoll und haben keinen Knopf. Der Vorzustand wird im
  Moment der Änderung gesichert; nachträglich wäre er nicht mehr zu bekommen.
  Bei Builder-Seiten ist das bewusst das **ganze Dokument** und nicht der
  einzelne Block — das Dokument ist die Einheit, in der gespeichert wird.
- Die Rücknahme einer angelegten Seite wird **abgelehnt**, wenn die Seite
  inzwischen Inhalte hat — sonst wäre es ein Datenverlust, den niemand erwartet.
- Zwei Rate Limits je Schnittstelle: eines pro IP auf den Endpunkt, eines pro
  Token auf schreibende Aufrufe. Das zweite ist das wichtigere — ein Schlüssel
  darf die Datenbank nicht mit einer Schleife vollschreiben, auch nicht von
  vielen IPs aus.
- Das IP-Limit greift **vor** der Token-Prüfung. Sonst wäre das Durchprobieren
  von Tokens gratis.
- Ein 401 verrät nie, woran es lag: fehlend, falsch, abgelaufen und deaktiviert
  sind von außen ununterscheidbar.
- Das OpenAPI-Dokument unter `/api/v1/openapi.json` wird zur Laufzeit aus der
  Registry gebaut, nicht als Datei gepflegt. Es kann deshalb nicht veralten —
  und die Server-URL darin kommt aus `resolveSiteUrl()`, nicht aus dem Build
  (Eiserne Regel 5).
