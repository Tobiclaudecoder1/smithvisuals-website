import { eq, sql } from "drizzle-orm";
import { redirects } from "@/lib/db/schema/redirects";
import { REDIRECT_STATUS_CODES } from "./status-codes";

/**
 * Redirect-Auflösung für den Proxy — plus die Normalisierungs- und
 * Validierungsregeln, die Proxy und Admin-UI teilen MÜSSEN.
 *
 * Entscheidung "Edge oder Node?": **Node, direkter DB-Lookup.** `proxy.ts`
 * läuft in dieser Next-16-Konfiguration in der Node-Runtime — der Proxy liest
 * über `updateSession()` → `getMaintenanceConfig()` → `getSetting()` schon
 * heute per node-postgres aus `system_settings`. Ein interner Route-Handler als
 * Umweg wäre also ein zusätzlicher HTTP-Roundtrip für Daten, die wir direkt
 * abfragen können.
 * `unstable_cache` ist im Proxy nicht verfügbar (siehe Kommentar in
 * `lib/maintenance/maintenance-store.ts`), deshalb dieselbe Lösung wie dort:
 * die komplette aktive Redirect-Map im Modulscope mit kurzer TTL.
 * Schreibende Server Actions rufen `invalidateRedirectCache()` — im selben
 * Prozess greift eine Änderung damit sofort, die TTL begrenzt nur die
 * Staleness bei Änderungen von außen.
 *
 * Nur exakter Pfad-Match, kein Wildcard/Regex. Der Slug-Rename-Fall
 * ist damit abgedeckt; Muster-Redirects erst, wenn jemand danach fragt.
 */

export type { RedirectStatusCode } from "./status-codes";

/** 60s — Redirects ändern sich selten, ein Admin-Save invalidiert sofort. */
const CACHE_TTL_MS = 60_000;

type Entry = { id: number; destination: string; statusCode: number };

let cache: { map: Map<string, Entry>; expires: number } | null = null;

// --------------- Reine Helfer (auch vom Selbstcheck getestet) ---------------

/**
 * Kanonische Form eines Quellpfads: klein geschrieben, ohne trailing Slash
 * (außer "/" selbst). Proxy und Admin-Speichern benutzen dieselbe Funktion —
 * sonst findet der Lookup Einträge nicht wieder.
 */
export function normalizePath(path: string): string {
  const trimmed = path.trim().toLowerCase();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "") || "/";
}

/** Pfad mit führendem Slash, ohne Host, ohne Query/Fragment. */
export function isValidSource(source: string): boolean {
  // "//host" wäre protokoll-relativ, also doch ein Host — ablehnen.
  return /^\/[^?#\s]*$/.test(source) && !source.startsWith("//");
}

/** Entweder "/pfad" oder eine absolute http(s)-URL. */
export function isValidDestination(destination: string): boolean {
  if (!destination || /\s/.test(destination)) return false;
  if (destination.startsWith("//")) return false;
  if (destination.startsWith("/")) return true;
  return /^https?:\/\/[^\s]+$/i.test(destination);
}

/** Query des Requests ans Ziel anhängen; ein Fragment im Ziel bleibt hinten. */
export function withQuery(destination: string, search: string): string {
  const query = search.startsWith("?") ? search.slice(1) : search;
  if (!query) return destination;
  const hashAt = destination.indexOf("#");
  const base = hashAt === -1 ? destination : destination.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : destination.slice(hashAt);
  return `${base}${base.includes("?") ? "&" : "?"}${query}${hash}`;
}

/**
 * Trust-Boundary-Validierung für alles, was aus dem Admin-Formular kommt.
 * Gibt entweder den normalisierten Datensatz oder eine deutsche Fehlermeldung.
 */
export function validateRedirectInput(input: {
  source?: unknown;
  destination?: unknown;
  statusCode?: unknown;
  isActive?: unknown;
  note?: unknown;
}):
  | {
      error: null;
      value: {
        source: string;
        destination: string;
        statusCode: number;
        isActive: boolean;
        note: string | null;
      };
    }
  | { error: string } {
  const source = normalizePath(String(input.source ?? ""));
  const destination = String(input.destination ?? "").trim();
  const statusCode = Number(input.statusCode);

  if (!isValidSource(source)) {
    return {
      error: "Quelle muss ein Pfad mit führendem / sein — ohne Host, ohne ? und ohne #.",
    };
  }
  if (!isValidDestination(destination)) {
    return { error: "Ziel muss ein Pfad (/…) oder eine vollständige http(s)-URL sein." };
  }
  if (!(REDIRECT_STATUS_CODES as readonly number[]).includes(statusCode)) {
    return { error: "Statuscode muss 301, 302, 307 oder 308 sein." };
  }
  if (normalizePath(destination) === source) {
    return { error: "Quelle und Ziel sind identisch — das wäre eine Endlosschleife." };
  }

  const note = String(input.note ?? "").trim();
  return {
    error: null,
    value: {
      source,
      destination,
      statusCode,
      isActive: input.isActive !== false,
      note: note || null,
    },
  };
}

/** Ziel für genau einen Treffer bauen; `null` = Redirect überspringen. */
export function resolveRedirect(
  entry: { destination: string; statusCode: number },
  source: string,
  search: string,
): { destination: string; statusCode: number } | null {
  // Schleifenschutz: Ziel == Quelle. Rekursiv aufgelöst wird ohnehin nie —
  // der Proxy fragt pro Request genau einmal.
  if (normalizePath(entry.destination) === source) return null;
  return {
    destination: withQuery(entry.destination, search),
    statusCode: entry.statusCode,
  };
}

// --------------- DB-Pfad ---------------

export function invalidateRedirectCache(): void {
  cache = null;
}

async function getMap(): Promise<Map<string, Entry>> {
  if (cache && cache.expires > Date.now()) return cache.map;

  // Dynamisch, damit dieses Modul ohne DATABASE_URL importierbar bleibt
  // (`lib/redirects/__check.ts` prüft die reinen Helfer ohne DB).
  const { db } = await import("@/lib/db/client");
  const rows = await db
    .select({
      id: redirects.id,
      source: redirects.source,
      destination: redirects.destination,
      statusCode: redirects.statusCode,
    })
    .from(redirects)
    .where(eq(redirects.isActive, true));

  const map = new Map<string, Entry>(
    rows.map((r) => [
      normalizePath(r.source),
      { id: r.id, destination: r.destination, statusCode: r.statusCode },
    ]),
  );
  cache = { map, expires: Date.now() + CACHE_TTL_MS };
  return map;
}

async function countHit(id: number): Promise<void> {
  const { db } = await import("@/lib/db/client");
  await db
    .update(redirects)
    .set({ hitCount: sql`${redirects.hitCount} + 1`, lastHitAt: new Date() })
    .where(eq(redirects.id, id));
}

/**
 * Genau eine Auflösung pro Request. `null` = kein Redirect (auch bei
 * DB-Fehler: fail open, ein Lookup-Problem darf die Seite nie lahmlegen).
 */
export async function lookupRedirect(
  pathname: string,
  search: string,
): Promise<{ destination: string; statusCode: number } | null> {
  let map: Map<string, Entry>;
  try {
    map = await getMap();
  } catch (error) {
    console.error("Redirect lookup failed in proxy:", error);
    return null;
  }

  const source = normalizePath(pathname);
  const entry = map.get(source);
  if (!entry) return null;

  const resolved = resolveRedirect(entry, source, search);
  if (!resolved) return null;

  // Fire-and-forget: die Statistik darf den Redirect nicht ausbremsen.
  // Ein UPDATE pro Treffer, kein Batching — Redirects sind seltener
  // Traffic. Wenn das je heiß wird, hier puffern und periodisch flushen.
  void countHit(entry.id).catch(() => {});

  return resolved;
}
