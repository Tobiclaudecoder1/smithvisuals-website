import { randomBytes, timingSafeEqual } from "node:crypto";
import { count, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { systemSettings, user as authUser } from "@/lib/db/schema";
import { CONFIGURED_SITE_URL, SITE_URL_FALLBACK } from "@/lib/site-url";

/**
 * Bootstrap-Schlüssel für eine Installation ohne Administrator.
 *
 * Warum es ihn gibt: vorher wurde schlicht der ERSTE Account einer leeren
 * Installation zum Admin promoted. Das ist ein Wettlauf, den jeder gewinnen
 * kann, der die URL kennt — zwischen `db:setup` und dem ersten Login steht die
 * Installation offen, und wer den Sign-up zuerst abschickt, besitzt sie. Auf
 * einer Kiste, die vor dem Setup schon erreichbar ist, ist das kein
 * theoretisches Fenster.
 *
 * Der Schlüssel schließt es: Admin wird nur, wer ein Geheimnis vorzeigt, das
 * ausschließlich im SERVER-LOG steht. Wer das lesen kann, hat die Installation
 * ohnehin. Er liegt in `system_settings` (nicht in einer Datei, nicht in der
 * Env), damit alle Instanzen derselben Datenbank denselben Schlüssel sehen und
 * er sich mit `consumeSetupKey()` in einem Zug verbrauchen lässt.
 *
 * Verbraucht wird er beim erfolgreichen Setup, und abgelaufen ist er nach
 * `SETUP_KEY_TTL_SECONDS` (Default 24 h) — ein Log-Auszug von vor drei Monaten
 * soll niemandem mehr nützen. Läuft er ab, ohne dass jemand ihn benutzt hat,
 * legt der nächste Zugriff auf /setup einen neuen an und schreibt ihn ins Log.
 * Es gibt also keinen Zustand, in dem sich die Installation nicht mehr
 * einrichten lässt.
 */

/** Header, mit dem sich ein Sign-up serverseitig als Bootstrap ausweist. */
export const SETUP_KEY_HEADER = "x-nextcms-setup-key";

const SETTINGS_KEY = "setup_key";

/** Ohne I/L/O/U und 0/1 — der Schlüssel wird aus einem Terminal abgetippt. */
const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
const GROUPS = 6;
const GROUP_LEN = 4;
const KEY_LEN = GROUPS * GROUP_LEN; // 24 Zeichen ≈ 117 Bit

/** Untergrenze 5 min: ein TTL, das schneller abläuft als jemand tippen kann,
 *  wäre eine Installation, die sich nicht einrichten lässt. */
const TTL_SECONDS = Math.max(
  300,
  Number(process.env.SETUP_KEY_TTL_SECONDS) || 24 * 60 * 60,
);

type StoredKey = { key: string; expiresAt: string };

export type SetupKey = {
  key: string;
  expiresAt: Date;
  /** true, wenn genau dieser Aufruf den Schlüssel angelegt hat. */
  created: boolean;
};

/**
 * Gleichverteilt über ALPHABET. `randomBytes` mod 30 wäre verzerrt (256 ist
 * kein Vielfaches von 30), deshalb Rejection Sampling ab 240.
 */
function generateKey(): string {
  const limit = 256 - (256 % ALPHABET.length);
  const chars: string[] = [];

  while (chars.length < KEY_LEN) {
    for (const byte of randomBytes(KEY_LEN * 2)) {
      if (byte >= limit) continue;
      chars.push(ALPHABET[byte % ALPHABET.length]);
      if (chars.length === KEY_LEN) break;
    }
  }

  return Array.from({ length: GROUPS }, (_, i) =>
    chars.slice(i * GROUP_LEN, (i + 1) * GROUP_LEN).join(""),
  ).join("-");
}

/** Trennstriche, Leerzeichen und Kleinschreibung sind Tippkomfort, kein Inhalt. */
export function normalizeSetupKey(raw: string | null | undefined): string {
  return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Hat die Installation mindestens einen Administrator?
 *
 * Das ist die einzige Bedingung des ganzen Flows: NICHT "keine Benutzer" —
 * sonst wäre eine Installation, deren einziger Admin gelöscht wurde, dauerhaft
 * unadministrierbar. Dass die Bedingung hier weicher sein darf als beim alten
 * Auto-Promote, ist genau der Gewinn des Schlüssels: der Zugang hängt am
 * Geheimnis, nicht daran, wer zuerst da war.
 */
export async function hasAdmin(): Promise<boolean> {
  const [row] = await db
    .select({ n: count() })
    .from(authUser)
    .where(eq(authUser.role, "admin"));
  return (row?.n ?? 0) > 0;
}

/**
 * Fail-closed: eine kaputte DB-Verbindung darf niemals als "richte mich ein"
 * gelesen werden. Im Fehlerfall gilt die Installation als eingerichtet.
 */
export async function installNeedsSetup(): Promise<boolean> {
  try {
    return !(await hasAdmin());
  } catch (error) {
    console.error(
      "[setup] admin lookup failed, assuming the install is set up:",
      error instanceof Error ? error.message : String(error),
    );
    return false;
  }
}

/** Der gespeicherte Schlüssel, oder null wenn keiner da / kaputt / abgelaufen. */
async function readStoredKey(): Promise<StoredKey | null> {
  const [row] = await db
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, SETTINGS_KEY))
    .limit(1);

  const value = row?.value as Partial<StoredKey> | undefined;
  if (!value || typeof value.key !== "string" || typeof value.expiresAt !== "string") {
    return null;
  }

  const expiresAt = new Date(value.expiresAt);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) return null;

  return { key: value.key, expiresAt: value.expiresAt };
}

/**
 * Der gültige Schlüssel dieser Installation — angelegt, falls keiner existiert
 * oder der vorhandene abgelaufen ist. `null`, sobald es einen Admin gibt.
 *
 * Das Anlegen läuft in EINEM Statement, dessen `do update` an der abgelaufenen
 * Frist hängt: zwei gleichzeitig startende Instanzen schreiben sich damit nicht
 * gegenseitig den Schlüssel weg, den die andere gerade ins Log geschrieben hat.
 * Gelesen wird danach immer die Zeile, nicht der eigene Kandidat.
 */
export async function ensureSetupKey(): Promise<SetupKey | null> {
  if (await hasAdmin()) return null;

  const existing = await readStoredKey();
  if (existing) {
    return { key: existing.key, expiresAt: new Date(existing.expiresAt), created: false };
  }

  const candidate: StoredKey = {
    key: generateKey(),
    expiresAt: new Date(Date.now() + TTL_SECONDS * 1000).toISOString(),
  };

  await db.execute(sql`
    insert into system_settings (key, value, updated_at)
    values (${SETTINGS_KEY}, ${JSON.stringify(candidate)}::jsonb, now())
    on conflict (key) do update
      set value = excluded.value, updated_at = now()
      where coalesce(
        (system_settings.value ->> 'expiresAt')::timestamptz,
        to_timestamp(0)
      ) <= now()
  `);

  const stored = await readStoredKey();
  if (!stored) return null;

  return {
    key: stored.key,
    expiresAt: new Date(stored.expiresAt),
    created: stored.key === candidate.key,
  };
}

/**
 * Konstantzeit-Vergleich gegen den gespeicherten Schlüssel. Gibt für jeden
 * ungültigen Eingabewert false zurück — inklusive "kein Schlüssel hinterlegt"
 * und "abgelaufen", beides erledigt `readStoredKey()`.
 */
export async function verifySetupKey(
  input: string | null | undefined,
): Promise<boolean> {
  const candidate = normalizeSetupKey(input);
  if (candidate.length !== KEY_LEN) return false;

  const stored = await readStoredKey();
  if (!stored) return false;

  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(normalizeSetupKey(stored.key), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Nach erfolgreichem Setup: der Schlüssel ist verbraucht, die Zeile fliegt. */
export async function consumeSetupKey(): Promise<void> {
  await db.delete(systemSettings).where(eq(systemSettings.key, SETTINGS_KEY));
}

function setupUrl(): string {
  return `${CONFIGURED_SITE_URL ?? process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "") ?? SITE_URL_FALLBACK}/setup`;
}

/**
 * Der einzige Ort, an dem der Schlüssel im Klartext auftaucht: das Server-Log.
 * Nie in eine HTTP-Antwort, nie in die Seite — sonst wäre er kein Geheimnis
 * mehr, sondern nur ein zusätzlicher Klick.
 *
 * `onlyWhenCreated` unterscheidet die beiden Aufrufer: der Serverstart schreibt
 * den Banner immer (wer das Log gerade offen hat, soll ihn sehen, auch nach
 * einem Neustart), das Rendern von /setup nur bei einem frisch angelegten
 * Schlüssel — sonst würde jeder anonyme Seitenaufruf das Log zumüllen.
 */
export async function announceSetupKey(
  opts: { onlyWhenCreated?: boolean } = {},
): Promise<SetupKey | null> {
  let setup: SetupKey | null;
  try {
    setup = await ensureSetupKey();
  } catch (error) {
    console.error(
      "[setup] could not prepare the setup key:",
      error instanceof Error ? error.message : String(error),
    );
    return null;
  }

  if (!setup) return null;
  if (opts.onlyWhenCreated && !setup.created) return setup;

  const line = "─".repeat(64);
  console.warn(
    [
      "",
      line,
      "  NextCMS — diese Installation hat noch keinen Administrator.",
      "",
      `  Setup-Schlüssel:  ${setup.key}`,
      `  Gültig bis:       ${setup.expiresAt.toLocaleString("de-DE")}`,
      `  Einrichten unter: ${setupUrl()}`,
      "",
      "  Der Schlüssel steht ausschliesslich hier. Er wird beim Anlegen des",
      "  ersten Admins verbraucht; laeuft er ab, erzeugt der naechste Aufruf",
      "  von /setup einen neuen und schreibt ihn wieder hierhin.",
      line,
      "",
    ].join("\n"),
  );

  return setup;
}
