/**
 * Selbstcheck für die reinen Redirect-Regeln — ohne DB, ohne Next.
 * Lauf: `npx tsx lib/redirects/__check.ts`
 */
import assert from "node:assert/strict";
import {
  isValidDestination,
  isValidSource,
  normalizePath,
  resolveRedirect,
  validateRedirectInput,
  withQuery,
} from "./lookup";

// --- Normalisierung ---------------------------------------------------------
assert.equal(normalizePath("/Alte-Seite/"), "/alte-seite");
assert.equal(normalizePath("/alte-seite"), "/alte-seite");
assert.equal(normalizePath("  /Alte-Seite  "), "/alte-seite");
assert.equal(normalizePath("/a/b///"), "/a/b");
assert.equal(normalizePath("/"), "/", "Root darf nicht zu '' werden");
assert.equal(normalizePath("///"), "/");
assert.equal(normalizePath(""), "");

// --- Quelle validieren ------------------------------------------------------
assert.ok(isValidSource("/alte-seite"));
assert.ok(isValidSource("/"));
assert.ok(!isValidSource("alte-seite"), "ohne führenden Slash");
assert.ok(!isValidSource("//evil.com"), "protokoll-relativ = Host");
assert.ok(!isValidSource("https://example.com/x"), "Host verboten");
assert.ok(!isValidSource("/x?y=1"), "Query verboten");
assert.ok(!isValidSource("/x#frag"), "Fragment verboten");

// --- Ziel validieren --------------------------------------------------------
assert.ok(isValidDestination("/neu"));
assert.ok(isValidDestination("https://example.com/neu"));
assert.ok(isValidDestination("http://example.com"));
assert.ok(!isValidDestination(""));
assert.ok(!isValidDestination("example.com/neu"), "kein Schema, kein Pfad");
assert.ok(!isValidDestination("//example.com"));
assert.ok(!isValidDestination("/neu mit leerzeichen"));

// --- Query anhängen ---------------------------------------------------------
assert.equal(withQuery("/neu", "?a=1"), "/neu?a=1");
assert.equal(withQuery("/neu", ""), "/neu");
assert.equal(withQuery("/neu?b=2", "?a=1"), "/neu?b=2&a=1");
assert.equal(withQuery("https://x.de/neu", "?a=1&b=2"), "https://x.de/neu?a=1&b=2");
assert.equal(withQuery("/neu#top", "?a=1"), "/neu?a=1#top", "Fragment bleibt hinten");

// --- Auflösung + Selbst-Redirect -------------------------------------------
assert.deepEqual(resolveRedirect({ destination: "/neu", statusCode: 301 }, "/alt", "?a=1"), {
  destination: "/neu?a=1",
  statusCode: 301,
});
assert.equal(
  resolveRedirect({ destination: "/Alt/", statusCode: 301 }, "/alt", ""),
  null,
  "Ziel == Quelle (nach Normalisierung) → kein Redirect",
);

// --- Trust-Boundary-Validierung --------------------------------------------
const ok = validateRedirectInput({
  source: "/Alte-Seite/",
  destination: " /neu ",
  statusCode: "301",
  isActive: true,
  note: "  ",
});
assert.equal(ok.error, null);
assert.deepEqual(ok.error === null ? ok.value : null, {
  source: "/alte-seite",
  destination: "/neu",
  statusCode: 301,
  isActive: true,
  note: null,
});

assert.ok(validateRedirectInput({ source: "alt", destination: "/neu", statusCode: 301 }).error);
assert.ok(
  validateRedirectInput({ source: "/alt", destination: "kaputt", statusCode: 301 }).error,
);
assert.ok(
  validateRedirectInput({ source: "/alt", destination: "/neu", statusCode: 418 }).error,
  "nur 301/302/307/308",
);
assert.ok(
  validateRedirectInput({ source: "/alt/", destination: "/ALT", statusCode: 301 }).error,
  "Quelle == Ziel muss abgelehnt werden",
);

console.log("redirects: alle Checks grün");
