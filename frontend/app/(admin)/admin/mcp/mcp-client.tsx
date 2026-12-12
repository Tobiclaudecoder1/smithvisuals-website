"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { McpTokenRow } from "@/lib/mcp/tokens";
import type { AuditRow } from "@/lib/mcp/audit";
import { Check, Copy, RotateCcw, Trash2 } from "lucide-react";

type ApiOperationInfo = {
  id: string;
  method: string;
  path: string;
  summary: string;
  write: boolean;
};

type Props = {
  tokens: McpTokenRow[];
  audit: AuditRow[];
  mcpEndpoint: string;
  apiEndpoint: string;
  operations: ApiOperationInfo[];
  createToken: (fd: FormData) => Promise<{ error: string | null; plaintext?: string }>;
  toggleToken: (id: string, isActive: boolean) => Promise<{ error: string | null }>;
  deleteToken: (id: string) => Promise<{ error: string | null }>;
  undo: (auditId: string) => Promise<{ error: string | null }>;
};

function fmt(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
}

export default function McpClient(props: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  /** Der Klartext existiert genau einmal — bis zum Neuladen der Seite. */
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string, id: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
    });
  };

  return (
    <div className="space-y-8">
      {error && (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* ── Endpunkte ───────────────────────────────────────────── */}
      <section className="rounded-lg border border-border p-5">
        <h2 className="text-base font-semibold">Endpunkte</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Zwei Zugänge auf dieselben Inhalte, mit denselben Token und demselben
          Protokoll. Beide laufen in dieser Instanz und arbeiten nur auf ihren
          eigenen Daten.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <p className="text-sm font-medium">REST-API — für Skripte, Automatisierung, andere Anwendungen</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 rounded bg-secondary px-3 py-2 font-mono text-sm">{props.apiEndpoint}</code>
              <Button variant="outline" size="sm" onClick={() => copy(props.apiEndpoint, "api")}>
                {copied === "api" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Selbstbeschreibung: <code className="font-mono">GET {props.apiEndpoint}</code> ·
              OpenAPI: <code className="font-mono">{props.apiEndpoint}/openapi.json</code> (importierbar in
              Postman, Insomnia oder einen Client-Generator)
            </p>
          </div>

          <div>
            <p className="text-sm font-medium">MCP — für KI-Assistenten (ChatGPT, Claude, Cursor …)</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 rounded bg-secondary px-3 py-2 font-mono text-sm">{props.mcpEndpoint}</code>
              <Button variant="outline" size="sm" onClick={() => copy(props.mcpEndpoint, "mcp")}>
                {copied === "mcp" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        <details className="mt-4 rounded-md border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
            Erster Aufruf mit curl
          </summary>
          <pre className="overflow-x-auto border-t border-border px-3 py-3 font-mono text-xs leading-relaxed">
{`# Seiten auflisten
curl -H "Authorization: Bearer $TOKEN" ${props.apiEndpoint}/pages

# Eine Seite mit ihren Bloecken lesen
curl -H "Authorization: Bearer $TOKEN" ${props.apiEndpoint}/pages/home

# Text eines Blocks aendern (blockId stammt aus dem Aufruf darueber)
curl -X PATCH -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \\
  -d '{"props":{"title":"Neue Ueberschrift"}}' \\
  ${props.apiEndpoint}/pages/home/blocks/BLOCK_ID`}
          </pre>
        </details>

        <details className="mt-3 rounded-md border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
            Alle Operationen ({props.operations.length})
          </summary>
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full text-sm">
              <tbody>
                {props.operations.map((op) => (
                  <tr key={op.id} className="border-b border-border last:border-0">
                    <td className="py-2 pl-3 pr-3 align-top font-mono text-xs font-medium">{op.method}</td>
                    <td className="py-2 pr-3 align-top font-mono text-xs">{op.path}</td>
                    <td className="py-2 pr-3 align-top text-muted-foreground">{op.summary}</td>
                    <td className="py-2 pr-3 align-top text-xs text-muted-foreground">
                      {op.write ? "schreibt" : "liest"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      {/* ── KI-Assistent verbinden ──────────────────────────────── */}
      <section className="rounded-lg border border-border p-5">
        <h2 className="text-base font-semibold">KI-Assistent verbinden</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          ChatGPT und Claude melden sich per OAuth an: MCP-Adresse eintragen, auf
          &bdquo;Verbinden&ldquo; klicken, hier einloggen und freigeben. Kein Token nötig —
          die Verbindung erscheint danach unten in der Liste und lässt sich dort sperren
          oder löschen.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-md border border-border p-3 text-sm">
            <p className="font-medium">Claude (claude.ai, Desktop, Mobile)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>Einstellungen → Konnektoren → <em>Benutzerdefinierten Konnektor hinzufügen</em></li>
              <li>Name frei wählen, URL: <code className="font-mono text-xs">{props.mcpEndpoint}</code></li>
              <li>Hinzufügen → Verbinden → hier freigeben</li>
            </ol>
          </div>
          <div className="rounded-md border border-border p-3 text-sm">
            <p className="font-medium">ChatGPT</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>Einstellungen → Apps &amp; Konnektoren → Erweitert → <em>Entwicklermodus</em> an</li>
              <li><em>Erstellen</em>, MCP-Server-URL: <code className="font-mono text-xs">{props.mcpEndpoint}</code></li>
              <li>Authentifizierung: OAuth → Erstellen → hier freigeben</li>
            </ol>
          </div>
          <div className="rounded-md border border-border p-3 text-sm md:col-span-2">
            <p className="font-medium">Claude Code, Cursor &amp; Co.</p>
            <p className="mt-1 text-muted-foreground">
              Per OAuth (Login im Browser) oder mit einem Token von unten:
            </p>
            <pre className="mt-2 overflow-x-auto rounded bg-secondary px-3 py-2 font-mono text-xs leading-relaxed">
{`# OAuth — danach in Claude Code /mcp → nextcms → Authenticate
claude mcp add --transport http nextcms ${props.mcpEndpoint}

# oder mit Token
claude mcp add --transport http nextcms ${props.mcpEndpoint} \
  --header "Authorization: Bearer $TOKEN"`}
            </pre>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Voraussetzung: die Instanz ist unter ihrer öffentlichen HTTPS-Adresse erreichbar
          (<code className="font-mono">SITE_URL</code>). ChatGPT und Claude.ai verbinden sich aus dem
          Internet, nicht von deinem Rechner.
        </p>
      </section>

      {/* ── Neues Token ─────────────────────────────────────────── */}
      <section className="rounded-lg border border-border p-5">
        <h2 className="text-base font-semibold">Neues Token</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Gilt für beide Endpunkte. &bdquo;darf schreiben&ldquo; aus lassen, wenn der Zugang
          nur lesen soll — dann werden alle ändernden Aufrufe abgelehnt.
        </p>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          action={(fd) =>
            start(async () => {
              setError(null);
              const res = await props.createToken(fd);
              if (res.error) setError(res.error);
              else setFreshToken(res.plaintext ?? null);
            })
          }
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Name</span>
            <input
              name="name"
              required
              placeholder="z. B. Claude Desktop oder Deploy-Skript"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">Gültig für (Tage)</span>
            <input
              name="expiresInDays"
              inputMode="numeric"
              placeholder="leer = unbegrenzt"
              className="h-9 w-40 rounded-md border border-input bg-background px-3 text-sm"
            />
          </label>
          <label className="flex h-9 items-center gap-2 text-sm">
            <input type="checkbox" name="canWrite" defaultChecked className="h-4 w-4" />
            <span>darf schreiben</span>
          </label>
          <Button type="submit" disabled={pending}>Token erzeugen</Button>
        </form>

        {freshToken && (
          <div className="mt-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-4">
            <p className="text-sm font-medium">
              Einmalig sichtbar — jetzt kopieren. Danach ist der Klartext weg.
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 break-all rounded bg-background px-3 py-2 font-mono text-sm">
                {freshToken}
              </code>
              <Button variant="outline" size="sm" onClick={() => copy(freshToken, "tok")}>
                {copied === "tok" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setFreshToken(null)}>
              Verstanden, ausblenden
            </Button>
          </div>
        )}
      </section>

      {/* ── Tokens ──────────────────────────────────────────────── */}
      <section className="rounded-lg border border-border p-5">
        <h2 className="text-base font-semibold">Tokens &amp; Verbindungen</h2>
        {props.tokens.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Noch kein Token und keine Verbindung.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="pb-2 pr-4">Name</th>
                  <th className="pb-2 pr-4">Kennung</th>
                  <th className="pb-2 pr-4">Rechte</th>
                  <th className="pb-2 pr-4">Zuletzt benutzt</th>
                  <th className="pb-2 pr-4">Gültig bis</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {props.tokens.map((t) => (
                  <tr key={t.id} className="border-t border-border">
                    <td className="py-2 pr-4">
                      {t.name}
                      <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {t.kind === "oauth" ? "OAuth" : "Token"}
                      </span>
                      {!t.isActive && (
                        <span className="ml-1 rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-destructive">
                          gesperrt
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">{t.prefix}…</td>
                    <td className="py-2 pr-4">{t.canWrite ? "lesen + schreiben" : "nur lesen"}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{fmt(t.lastUsedAt)}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{fmt(t.expiresAt)}</td>
                    <td className="py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const res = await props.toggleToken(t.id, !t.isActive);
                            if (res.error) setError(res.error);
                          })
                        }
                      >
                        {t.isActive ? "Sperren" : "Freigeben"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const res = await props.deleteToken(t.id);
                            if (res.error) setError(res.error);
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Protokoll ───────────────────────────────────────────── */}
      <section className="rounded-lg border border-border p-5">
        <h2 className="text-base font-semibold">Änderungsprotokoll</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Jeder Aufruf steht hier. Änderungen lassen sich einzeln zurücknehmen —
          das ist ein Datenbank-Update, kein Deployment, und damit sofort wirksam.
        </p>
        {props.audit.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Noch keine Aufrufe.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {props.audit.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border px-3 py-2 text-sm"
              >
                <span className="font-mono text-xs text-muted-foreground">{fmt(a.createdAt)}</span>
                <span className={a.ok ? "font-medium" : "font-medium text-destructive"}>{a.tool}</span>
                <span className="flex-1 text-muted-foreground">
                  {a.summary ?? a.error ?? (a.ok ? "—" : "fehlgeschlagen")}
                </span>
                {a.tokenName && (
                  <span className="rounded bg-secondary px-2 py-0.5 text-xs">{a.tokenName}</span>
                )}
                {a.undoneAt ? (
                  <span className="text-xs text-muted-foreground">zurückgenommen</span>
                ) : a.undoable ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        setError(null);
                        const res = await props.undo(a.id);
                        if (res.error) setError(res.error);
                      })
                    }
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Zurücknehmen
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
