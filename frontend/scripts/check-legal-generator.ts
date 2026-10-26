/**
 * Selbst-Check für den Impressum-/AGB-Generator.
 * Ausführen: npx tsx scripts/check-legal-generator.ts
 *
 * Hintergrund: Das erzeugte HTML geht in `legal_pages.content_*` und von dort
 * über `dangerouslySetInnerHTML` an jeden Besucher
 * (components/legal/legal-page-view.tsx:63). Ein Profilwert, der ungeescapet
 * durchrutscht, ist damit Stored XSS — dieselbe Klasse Fehler, die der
 * Page-Builder-Sanitizer schon einmal hatte. Der Generator interpoliert
 * ausschliesslich über das Tagged Template `h`; genau das wird hier festgenagelt.
 *
 * Zusätzlich abgesichert: die Klauseln, die sich je nach Kundenkreis
 * ein- und ausblenden. Ein Widerrufsrecht in reinen B2B-AGB oder ein
 * Gerichtsstand gegenüber Verbrauchern (§ 38 ZPO) waere ein Rechtsfehler,
 * kein Schoenheitsfehler.
 *
 * Kein Test-Framework — ein Assert-Skript reicht.
 */
import assert from "node:assert/strict";

import {
  EMPTY_LEGAL_PROFILE,
  GENERATABLE_LEGAL_KEYS,
  generateLegalHtml,
  missingProfileFields,
  sanitizeLegalProfile,
  type LegalProfile,
} from "../lib/legal/generator";

const base: LegalProfile = {
  ...EMPTY_LEGAL_PROFILE,
  operatorName: "Muster GmbH",
  street: "Musterstraße 1",
  postalCode: "12345",
  city: "Musterstadt",
  email: "info@example.com",
  website: "example.com",
  representative: "Erika Mustermann",
  jurisdiction: "Musterstadt",
};

// ---------------------------------------------------------------------------
// Escaping — die Sicherheitsgrenze
// ---------------------------------------------------------------------------

const hostile = "<script>alert(1)</script>";

// Je Seite nur die Felder, die dort auch vorkommen — sonst prueft die zweite
// Assertion nichts (der Wert taucht gar nicht auf) statt das Escaping.
const ESCAPE_CASES = {
  impressum: [
    "operatorName",
    "city",
    "representative",
    "registerCourt",
    "supervisoryAuthority",
    "professionalInfo",
  ],
  agb: ["operatorName", "city", "contractSubject", "paymentMethods", "jurisdiction"],
  datenschutz: [
    "operatorName",
    "city",
    "dataProtectionOfficer",
    "hostingProvider",
    "mailProvider",
    "paymentProvider",
  ],
  nutzungsbedingungen: ["operatorName", "website", "contractSubject"],
} as const;

for (const [page, keys] of Object.entries(ESCAPE_CASES) as [
  keyof typeof ESCAPE_CASES,
  readonly (keyof LegalProfile)[],
][]) {
  for (const key of keys) {
    // "both" plus alle Verarbeitungen an: so steht jeder bedingte Abschnitt im
    // Ergebnis und die zweite Assertion prueft wirklich das Escaping.
    const html = generateLegalHtml(page, "de", {
      ...base,
      customerType: "both",
      usesAccounts: true,
      usesContactForm: true,
      usesBookings: true,
      usesNewsletter: true,
      usesShop: true,
      usesAnalytics: true,
      [key]: hostile,
    });
    assert.ok(
      !html.includes("<script>"),
      `${page}/${key}: rohes <script> darf nicht im Ergebnis stehen`,
    );
    assert.ok(
      html.includes("&lt;script&gt;"),
      `${page}/${key}: der Wert muss escaped im Ergebnis auftauchen`,
    );
  }
}

// Attribut-Ausbruch über die E-Mail-Adresse (landet in einem href).
const quoted = generateLegalHtml("impressum", "de", {
  ...base,
  email: '"><img src=x onerror=alert(1)>',
});
assert.ok(!quoted.includes("<img"), "E-Mail darf nicht aus dem href ausbrechen");
assert.ok(quoted.includes("&quot;"), "Anfuehrungszeichen wird escaped");

// Auch die Website landet in einem href. Entscheidend ist nicht, ob das Wort
// "onmouseover" im Ergebnis steht — escaped im Attributwert ist es wirkungslos —
// sondern dass kein unescaptes Anfuehrungszeichen den Wert beenden kann.
const site = generateLegalHtml("impressum", "de", { ...base, website: '"onmouseover="x' });
assert.ok(!/onmouseover\s*=\s*"/.test(site), "Website darf kein echtes Attribut anhaengen");
assert.ok(site.includes("&quot;onmouseover=&quot;"), "Anfuehrungszeichen bleiben escaped");

// ---------------------------------------------------------------------------
// Sanitizer
// ---------------------------------------------------------------------------

const cleaned = sanitizeLegalProfile({
  operatorName: "  Muster GmbH  ",
  customerType: "unsinn",
  disputeResolution: "obliged",
  unbekannt: "weg damit",
});
assert.equal(cleaned.operatorName, "Muster GmbH", "Werte werden getrimmt");
assert.equal(cleaned.customerType, "consumer", "ungueltiges Enum faellt auf den Default");
assert.equal(cleaned.disputeResolution, "obliged", "gueltiges Enum bleibt");
assert.ok(!("unbekannt" in cleaned), "unbekannte Keys werden verworfen");
assert.equal(cleaned.country, "Deutschland", "leeres Land bekommt den Default");
assert.deepEqual(sanitizeLegalProfile(null), EMPTY_LEGAL_PROFILE, "null ergibt ein leeres Profil");

assert.deepEqual(
  missingProfileFields({ ...EMPTY_LEGAL_PROFILE }),
  ["operatorName", "street", "postalCode", "city", "email"],
  "leeres Profil meldet alle Pflichtfelder",
);
assert.deepEqual(missingProfileFields(base), [], "vollstaendiges Profil meldet nichts");

// ---------------------------------------------------------------------------
// Klauseln nach Kundenkreis
// ---------------------------------------------------------------------------

const b2c = generateLegalHtml("agb", "de", { ...base, customerType: "consumer" });
const b2b = generateLegalHtml("agb", "de", { ...base, customerType: "business" });
const both = generateLegalHtml("agb", "de", { ...base, customerType: "both" });

assert.ok(b2c.includes("Widerrufsrecht"), "B2C-AGB brauchen den Widerrufs-Abschnitt");
assert.ok(!b2b.includes("Widerrufsrecht"), "reine B2B-AGB haben kein Widerrufsrecht");
assert.ok(both.includes("Widerrufsrecht"), "gemischte AGB brauchen ihn ebenfalls");

// § 38 ZPO: Gerichtsstand ist gegenueber Verbrauchern nicht frei vereinbar.
assert.ok(!b2c.includes("Gerichtsstand"), "kein Gerichtsstand in reinen Verbraucher-AGB");
assert.ok(b2b.includes("Gerichtsstand"), "gegenueber Unternehmern ist er zulaessig");

// ---------------------------------------------------------------------------
// Leere Abschnitte fallen weg statt leer zu erscheinen
// ---------------------------------------------------------------------------

const minimal = generateLegalHtml("impressum", "de", {
  ...EMPTY_LEGAL_PROFILE,
  operatorName: "Max Mustermann",
  street: "Weg 2",
  postalCode: "10115",
  city: "Berlin",
  email: "max@example.com",
});
assert.ok(!minimal.includes("Registereintrag"), "ohne Register kein Register-Abschnitt");
assert.ok(!minimal.includes("Aufsichtsbehörde"), "ohne Aufsicht kein Aufsichts-Abschnitt");
assert.ok(!/<p class="[^"]*"><\/p>/.test(minimal), "keine leeren Absaetze");
assert.ok(minimal.includes("Betreiber"), "der Betreiber-Abschnitt steht immer");
assert.ok(
  minimal.includes("§ 18 Abs. 2 MStV: Max Mustermann"),
  "ohne Vertretung faellt der Verantwortliche auf den Betreiber zurueck",
);

// ---------------------------------------------------------------------------
// Datenschutz: nur angehakte Verarbeitungen erscheinen
// ---------------------------------------------------------------------------

const allOff = generateLegalHtml("datenschutz", "de", {
  ...base,
  usesAccounts: false,
  usesContactForm: false,
  usesBookings: false,
  usesNewsletter: false,
  usesShop: false,
  usesAnalytics: false,
});
for (const absent of ["Nutzerkonto", "Kontaktaufnahme", "Terminbuchung", "Newsletter", "Bestellungen", "Reichweitenmessung"]) {
  assert.ok(!allOff.includes(absent), `abgeschaltet: „${absent}" darf nicht erscheinen`);
}
// Was immer gilt, bleibt trotzdem stehen.
assert.ok(allOff.includes("Verantwortlicher"), "Verantwortlicher steht immer");
assert.ok(allOff.includes("Ihre Rechte"), "Betroffenenrechte stehen immer");
assert.ok(allOff.includes("Server-Logdaten"), "Server-Logdaten stehen immer");

const allOn = generateLegalHtml("datenschutz", "de", {
  ...base,
  paymentProvider: "Stripe Payments Europe Ltd., Dublin",
  usesAccounts: true,
  usesContactForm: true,
  usesBookings: true,
  usesNewsletter: true,
  usesShop: true,
  usesAnalytics: true,
});
for (const present of ["Nutzerkonto", "Kontaktaufnahme", "Terminbuchung", "Newsletter", "Bestellungen", "Reichweitenmessung"]) {
  assert.ok(allOn.includes(present), `angehakt: „${present}" muss erscheinen`);
}
assert.ok(allOn.includes("Stripe Payments Europe"), "Zahlungsdienstleister wird genannt");
assert.ok(
  allOn.includes("Double-Opt-in"),
  "Newsletter-Abschnitt nennt das Double-Opt-in-Verfahren",
);
// Die Analytics-Tabelle speichert nachweislich keine IP (Migration 0009 hat die
// Spalten gedroppt). Die Erklaerung muss das sagen und darf es nicht verlieren.
assert.ok(allOn.includes("IP-Adresse wird nicht gespeichert"), "Analytics: IP-Aussage fehlt");
// Schriftarten kommen aus next/font und liegen auf dem eigenen Server — die
// ueblichen Generatoren behaupten hier faelschlich eine Google-Einbindung.
assert.ok(!allOn.includes("Google"), "keine erfundene Google-Fonts-Einbindung");
assert.ok(allOn.includes("eigenen Server ausgeliefert"), "Selbst-Hosting der Fonts steht drin");

// Ein Zahlungsdienstleister ohne Shop gehoert nicht in die Empfaengerliste.
const shopOff = generateLegalHtml("datenschutz", "de", {
  ...base,
  paymentProvider: "Stripe Payments Europe Ltd., Dublin",
  usesShop: false,
});
assert.ok(!shopOff.includes("Stripe"), "ohne Shop kein Zahlungsdienstleister");

// ---------------------------------------------------------------------------
// Nutzungsbedingungen: Konto-Abschnitte haengen am Schalter
// ---------------------------------------------------------------------------

const termsWithAccounts = generateLegalHtml("nutzungsbedingungen", "de", {
  ...base,
  usesAccounts: true,
});
const termsWithout = generateLegalHtml("nutzungsbedingungen", "de", {
  ...base,
  usesAccounts: false,
});
assert.ok(termsWithAccounts.includes("Nutzerkonto"), "mit Konten gibt es den Konto-Abschnitt");
assert.ok(!termsWithout.includes("Nutzerkonto"), "ohne Konten faellt er weg");
assert.ok(
  termsWithAccounts.includes("Sie sichern zu, über die erforderlichen Rechte zu verfügen"),
  "mit Konten gibt es die Rechteeinräumung für Nutzerinhalte",
);
assert.ok(termsWithout.includes("Zulässige Nutzung"), "die Nutzungsregeln stehen immer");

// ---------------------------------------------------------------------------
// Alle vier Seiten, beide Sprachen
// ---------------------------------------------------------------------------

for (const page of GENERATABLE_LEGAL_KEYS) {
  for (const lang of ["de", "en"] as const) {
    const html = generateLegalHtml(page, lang, base);
    assert.ok(html.length > 200, `${page}/${lang} darf nicht leer sein`);
    assert.ok(!/<p class="[^"]*">\s*<\/p>/.test(html), `${page}/${lang}: keine leeren Absaetze`);
    assert.ok(!html.includes("undefined"), `${page}/${lang}: kein "undefined" im Text`);
  }
}

console.log("✓ check:legal-generator — alle Assertions gruen");
