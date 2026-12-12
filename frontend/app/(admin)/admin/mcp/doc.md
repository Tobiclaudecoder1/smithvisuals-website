# /admin/mcp — Schnittstellen (API & MCP)

Verwaltet die Zugangstoken für die beiden Schnittstellen dieser Instanz und
zeigt das Änderungsprotokoll mit Rücknahme.

| Schnittstelle | Endpunkt | Wofür |
|---|---|---|
| REST | `/api/v1` | Skripte, Automatisierung, andere Anwendungen, `curl` |
| MCP | `/api/mcp` | KI-Assistenten (ChatGPT, Claude, Cursor …) |

**Ein Token gilt für beide.** Sie sind zwei Transporte über derselben
Operations-Registry (`lib/mcp/tools.ts`) — dort steht die Fachlogik, hier nur
Auth, Protokoll und Formatumwandlung. Zwei Schnittstellen mit zwei
Verhaltensweisen wären zwei Fehlerquellen, von denen man nur eine repariert.

## OAuth — „Verbinden“ aus ChatGPT und Claude

ChatGPT und Claude.ai nehmen keine kopierten Tokens, sie verlangen OAuth 2.1
mit Discovery und Dynamic Client Registration. Der Ablauf:

1. Client ruft `/api/mcp` ohne Token → **401** mit
   `WWW-Authenticate: Bearer resource_metadata="…/.well-known/oauth-protected-resource/api/mcp"`
2. Discovery: `/.well-known/oauth-protected-resource[/api/mcp]` (RFC 9728) →
   `/.well-known/oauth-authorization-server` (RFC 8414)
3. `POST /api/oauth/register` (RFC 7591) — anonym, rate-limitiert. Gewährt
   nichts, legt nur Name + erlaubte Redirect-URIs fest (`mcp_oauth_clients`).
4. Browser → `/oauth/authorize` — Admin-Login (mit `?next=` zurück), dann
   Zustimmungsseite. Freigeben darf nur, wer `interfaces.manage` hat; Haken
   „darf schreiben“ = Schreibrecht der Verbindung.
5. `POST /api/oauth/token` — Code + PKCE (S256 Pflicht) → Access-Token (1 h)
   + Refresh-Token (30 Tage gleitend, rotiert bei jedem Refresh).
6. `POST /api/oauth/revoke` (RFC 7009) trennt die Verbindung.

**Eine Verbindung ist eine Zeile in `mcp_tokens` mit `kind = 'oauth'`.** Damit
gilt für sie dieselbe Prüfung (`authenticateMcpToken`), dieselbe Schreibsperre,
dasselbe Protokoll — und Sperren/Löschen in der Liste trennt sie. Es gibt
keinen zweiten Autorisierungspfad. `token_hash` ist das jeweils aktuelle
Access-Token, `access_expires_at` sein Ablauf, `expires_at` der der Verbindung.

Code: `lib/mcp/oauth.ts` (Logik, keine Guards), `lib/mcp/oauth-http.ts`
(CORS, Fehlerformat), `lib/mcp/oauth-actions.ts` (Zustimmung, Guard +
Modul-Gate), `app/oauth/authorize/`, `app/api/oauth/*`, `app/.well-known/*`.

Fallen:
- **Issuer und Resource kommen aus `resolveSiteUrl()`.** Ohne korrektes
  `SITE_URL` stimmen Discovery-URLs nicht, und ChatGPT/Claude brechen ab.
  Die Instanz muss per HTTPS aus dem Internet erreichbar sein.
- Unbekannte Client-ID oder nicht registrierte `redirect_uri` → Fehlerseite,
  **nie** Weiterleitung (Open Redirect). Alle anderen Fehler gehen per
  Redirect mit `error=` an den Client.
- Die Zustimmungs-Action prüft die komplette Anfrage neu — die versteckten
  Felder sind Benutzereingabe. Sie gibt die Ziel-URL zurück, der Browser
  navigiert per `window.location` (CSP `form-action 'self'` bleibt intakt).
- Ein Code ist einmalig, auch nach einem Fehlversuch (`DELETE … RETURNING`).
- Nur-Lese-Verbindungen bekommen in `tools/list` keine schreibenden Werkzeuge
  angeboten; ein Aufruf trotzdem endet als Werkzeug-Fehler (`isError`), nicht
  als HTTP 403 — einen 403 werten die Clients als kaputte Verbindung.
- `/oauth` und `/.well-known` stehen in `SKIP_PREFIXES` (kein Locale-Redirect)
  und in `MAINTENANCE_ALLOW_PREFIXES` (Wartungsmodus trennt keine Clients).

## Datenfluss

| Aktion | Tabelle | Weg |
|---|---|---|
| Tokens laden | `mcp_tokens` | `listMcpTokens()` (lib/mcp/tokens.ts) |
| Token anlegen | `mcp_tokens` | Server Action `createTokenAction` |
| Token sperren/freigeben | `mcp_tokens` | Server Action `toggleTokenAction` |
| Token löschen | `mcp_tokens` | Server Action `deleteTokenAction` |
| OAuth-Client registrieren | `mcp_oauth_clients` | `POST /api/oauth/register` |
| Zugriff freigeben | `mcp_oauth_codes` | Server Action `approveAuthorizationAction` |
| Code/Refresh → Token | `mcp_tokens` (`kind = 'oauth'`) | `POST /api/oauth/token` |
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
CSRF gegen sie kein Thema. Einzige Stelle, an der die Session zählt, ist die
OAuth-Zustimmung (`/oauth/authorize`) — dort entsteht ein Code, kein Zugriff,
und die Server Action trägt Next' eingebauten Origin-Check.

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
