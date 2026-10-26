/**
 * Selbst-Check für die Einwilligungs-Logik (lib/cookies/consent.ts).
 * Ausführen: npx tsx scripts/check-consent-gate.ts
 * Kein Test-Framework — ein Assert-Skript reicht für vier Funktionen.
 */
import assert from "node:assert/strict";

// Minimales localStorage-Stub, bevor das Modul geladen wird.
const store = new Map<string, string>();
Object.assign(globalThis, {
  window: {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  },
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const consent = require("../lib/cookies/consent") as typeof import("../lib/cookies/consent");
const { readConsent, writeConsent, clearConsent, hasCategoryConsent, hasDecided } = consent;

// Ausgangszustand: keine Entscheidung → nichts ist erlaubt.
assert.equal(hasDecided(), false);
assert.equal(hasCategoryConsent("analytics"), false);

// "Nur Notwendiges": Entscheidung liegt vor, Analytics bleibt aus.
writeConsent(["essential"]);
assert.equal(hasDecided(), true);
assert.equal(hasCategoryConsent("essential"), true);
assert.equal(hasCategoryConsent("analytics"), false);

// Zustimmung → Tracker darf senden.
writeConsent(["essential", "analytics"]);
assert.equal(hasCategoryConsent("analytics"), true);
assert.ok((readConsent()?.timestamp ?? 0) > 0);

// Widerruf → zurück auf null, nichts ist mehr erlaubt.
clearConsent();
assert.equal(readConsent(), null);
assert.equal(hasDecided(), false);
assert.equal(hasCategoryConsent("analytics"), false);

// Kaputter/fremder Inhalt darf nicht als Einwilligung durchgehen.
store.set("cookie-consent", "not-json");
assert.equal(hasCategoryConsent("analytics"), false);
store.set("cookie-consent", JSON.stringify({ timestamp: 1, accepted: "analytics" }));
assert.equal(hasCategoryConsent("analytics"), false);

console.log("✓ consent gate ok");
