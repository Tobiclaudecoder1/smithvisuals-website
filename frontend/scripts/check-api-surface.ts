/**
 * Ausführen: npx tsx scripts/check-api-surface.ts
 *
 * `pnpm check guards` deckt Server Actions ab — Route-Handler nicht. Die sind
 * aber dieselbe Art Endpunkt: eine exportierte Funktion, erreichbar für jeden,
 * der den Pfad kennt. Ohne RLS hängt daran alles.
 *
 * Dieser Check macht aus der Konvention „ein Präfix, ein Konsument, eine
 * Autorisierungsart" eine Zusicherung. Jedes Präfix unter `app/api/` muss unten
 * stehen, mit der Prüfung, die seine Handler tragen müssen:
 *
 *   /api/admin      eigene Admin-UI          Session + Admin-Rolle
 *   /api/protected  eigene UI, eingeloggt    Session
 *   /api/public     eigene UI, anonym        keine, dafür Rate-Limit + Envelope
 *   /api/v1         fremde Clients           API-Token
 *   /api/mcp        KI-Clients               API-Token
 *   /api/oauth      KI-Clients (Anmeldung)   anonym, Rate-Limit + PKCE/Code
 *   /api/auth       better-auth              eigener Mechanismus
 *   /api/cron       Scheduler                CRON_SECRET
 *   /api/webhooks   Zahlungsanbieter         Signaturprüfung
 *   /api/health     Monitoring               offen, gibt nichts preis
 *
 * Ein neues Präfix schlägt hier fehl, bis jemand es einträgt. Das ist der Sinn:
 * die Angriffsfläche darf nicht still wachsen. Wer ein Präfix einträgt, trifft
 * eine reviewbare Entscheidung darüber, wer es aufrufen darf.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const API_DIR = path.join(process.cwd(), "app", "api");

type Rule = {
  /** Wofür der Endpunkt da ist — steht in der Fehlermeldung. */
  consumer: string;
  /** Mindestens eine dieser Zeichenfolgen muss im Handler vorkommen. */
  requires: string[];
  /** Warum genau die. */
  why: string;
};

const SURFACE: Record<string, Rule> = {
  admin: {
    consumer: "die eigene Admin-UI",
    requires: ["requireAdminApiAuth", "requireAdminAccess"],
    why: "Admin-Routen prüfen die Rolle, nicht nur den Login. Ein Layout guardet keinen Route-Handler.",
  },
  protected: {
    consumer: "die eigene UI, eingeloggt",
    requires: ["getCurrentUser", "requireAdminAccess"],
    why: "Ohne Session-Prüfung liest jeder fremde Profildaten.",
  },
  public: {
    consumer: "die eigene UI, anonym",
    requires: ["rateLimitGuard", "getModuleConfig", "notFound"],
    why: "Anonyme Endpunkte brauchen eine Mengenbegrenzung oder ein Modul-Gate — sonst sind sie unbegrenzt.",
  },
  v1: {
    consumer: "fremde Clients",
    requires: ["handleApiRequest", "authenticateMcpToken"],
    why: "Die externe API hängt am Token, nicht an einer Session.",
  },
  mcp: {
    consumer: "KI-Clients",
    requires: ["authenticateMcpToken"],
    why: "Der MCP-Endpunkt prüft das Token zentral im Route-Handler.",
  },
  oauth: {
    consumer: "KI-Clients bei der Anmeldung (DCR, Token, Widerruf)",
    requires: ["rateLimitGuard"],
    why: "Anonym erreichbar, wie OAuth es verlangt. Zugriff entsteht nur ueber einen vom Admin freigegebenen Code mit PKCE; ohne Rate-Limit waere das Raten von Codes und das Vollschreiben der Client-Tabelle gratis.",
  },
  auth: {
    consumer: "better-auth",
    requires: ["auth.handler", "toNextJsHandler"],
    why: "better-auth bringt seinen eigenen Mechanismus mit.",
  },
  cron: {
    consumer: "einen Scheduler",
    requires: ["CRON_SECRET"],
    why: "Der Endpunkt ist öffentlich und schreibt. Das Bearer-Token ist sein einziger Schutz.",
  },
  webhooks: {
    consumer: "Zahlungsanbieter",
    requires: ["constructEvent"],
    why: "Ein Webhook ohne Signaturprüfung nimmt Zahlungsereignisse von jedem entgegen.",
  },
  media: {
    consumer: "den Browser (Medien unter der eigenen Origin)",
    requires: ["PUBLIC_MEDIA_BUCKETS"],
    why: "Liest aus dem Object Store. Ohne Bucket-Positivliste wäre jeder Bucket lesbar, auch die Kontakt-Anhänge.",
  },
  health: {
    consumer: "Monitoring",
    requires: [],
    why: "Bewusst offen — die Antwort ist status und Zeitstempel, sonst nichts.",
  },
  "dev-revalidate": {
    consumer: "die Entwicklung",
    requires: ['NODE_ENV === "production"'],
    why: "Cache-Invalidierung ohne Auth. Muss im Produktionsbuild tot sein.",
  },
};

/**
 * Endpunkte, die bewusst kein JSON-Envelope liefern. Jeder Eintrag ist eine
 * Entscheidung, kein Versehen — deshalb namentlich und mit Begründung.
 */
const ENVELOPE_EXCEPTIONS: Record<string, string> = {
  "public/contact/claim": "Redirect-Endpunkt: ein Link, den Menschen klicken, keine JSON-Antwort.",
  "public/contact/upload": "Antwortet mit der Objekt-URL des Uploads.",
  "public/contact/thread/[id]/upload": "Antwortet mit der Objekt-URL des Uploads.",
};

function routeFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) routeFiles(full, out);
    else if (entry === "route.ts") out.push(full);
  }
  return out;
}

const files = routeFiles(API_DIR);
assert.ok(files.length > 0, "Keine Route-Handler gefunden — stimmt das Arbeitsverzeichnis?");

const problems: string[] = [];

for (const file of files) {
  const rel = path.relative(API_DIR, file).replace(/\/route\.ts$/, "");
  const prefix = rel.split(path.sep)[0];
  const source = readFileSync(file, "utf-8");

  const rule = SURFACE[prefix];
  if (!rule) {
    problems.push(
      `/api/${prefix} ist ein nicht deklariertes Praefix (${rel}).\n` +
        `      Trag es in SURFACE ein und entscheide dabei, wer es aufrufen darf.`,
    );
    continue;
  }

  if (rule.requires.length > 0 && !rule.requires.some((needle) => source.includes(needle))) {
    problems.push(
      `/api/${rel} traegt keine der erwarteten Pruefungen (${rule.requires.join(" | ")}).\n` +
        `      Praefix ist fuer ${rule.consumer}. ${rule.why}`,
    );
  }

  // Envelope: `/api/public/*` antwortet laut README ueberall gleich. Ein
  // nackter Wert liesse sich spaeter nicht um ein Feld erweitern, ohne jeden
  // Aufrufer zu brechen.
  if (prefix === "public" && /export async function GET/.test(source)) {
    const key = rel.split(path.sep).join("/");
    const exempt = key in ENVELOPE_EXCEPTIONS;
    const hasEnvelope = /ok:\s*true/.test(source) && /\bdata\b/.test(source);
    if (!exempt && !hasEnvelope) {
      problems.push(
        `/api/${rel} (GET) liefert kein { ok: true, data } — oder es fehlt ein\n` +
          `      begruendeter Eintrag in ENVELOPE_EXCEPTIONS.`,
      );
    }
    if (exempt && hasEnvelope) {
      problems.push(
        `/api/${rel} steht in ENVELOPE_EXCEPTIONS, liefert aber ein Envelope.\n` +
          `      Ausnahme streichen, sonst deckt sie irgendwann einen echten Fehler.`,
      );
    }
  }
}

if (problems.length > 0) {
  console.error(`API-Oberflaeche: ${problems.length} Problem(e)\n`);
  for (const problem of problems) console.error(`  - ${problem}\n`);
  process.exit(1);
}

const byPrefix = new Map<string, number>();
for (const file of files) {
  const prefix = path.relative(API_DIR, file).split(path.sep)[0];
  byPrefix.set(prefix, (byPrefix.get(prefix) ?? 0) + 1);
}
const summary = [...byPrefix.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([prefix, count]) => `${prefix}:${count}`)
  .join(" ");
console.log(`api-surface: ${files.length} Route-Handler, alle Praefixe deklariert — ${summary}`);
