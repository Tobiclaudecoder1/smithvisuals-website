// Selbstcheck der REST-Schnittstelle: `npx tsx lib/api/__check.ts`
// Keine DB, kein Framework — geprueft wird die Registry gegen sich selbst und
// gegen die Operations-Registry, aus der sie lebt.
import assert from "node:assert/strict";
import {
  API_OPERATIONS,
  API_BASE_PATH,
  OPERATIONS_BY_ID,
  buildOpenApiDocument,
  describeApi,
  isWrite,
  toolOf,
} from "./operations";
import { MCP_TOOLS } from "@/lib/mcp/tools";

// --- Registry ist in sich schluessig ---
{
  const ids = API_OPERATIONS.map((op) => op.id);
  assert.equal(new Set(ids).size, ids.length, "doppelte Operations-IDs");
  assert.equal(OPERATIONS_BY_ID.size, API_OPERATIONS.length);

  const routes = API_OPERATIONS.map((op) => `${op.method} ${op.path}`);
  assert.equal(new Set(routes).size, routes.length, "zwei Operationen auf derselben Route");

  for (const op of API_OPERATIONS) {
    assert.ok(op.path.startsWith("/"), `${op.id}: Pfad muss mit / beginnen`);
    assert.ok(!op.path.includes("//"), `${op.id}: doppelter Schraegstrich im Pfad`);
    assert.ok(op.summary.trim().length > 10, `${op.id}: Beschreibung zu duenn`);
    assert.ok([200, 201].includes(op.status), `${op.id}: unerwarteter Erfolgs-Status`);
  }
}

// --- Jede Operation zeigt auf ein existierendes Werkzeug ---
{
  // Ohne das faellt eine entfernte Operation erst zur Laufzeit auf — und zwar
  // dem Aufrufer, als 500.
  for (const op of API_OPERATIONS) {
    assert.doesNotThrow(() => toolOf(op), `${op.id}: Werkzeug "${op.tool}" gibt es nicht`);
  }
}

// --- Keine schreibende Operation hinter einer lesenden Methode ---
{
  // GET muss sicher sein. Eine schreibende Operation hinter GET waere ueber
  // einen Link, einen Prefetch oder einen Crawler ausloesbar.
  for (const op of API_OPERATIONS) {
    if (op.method === "GET") {
      assert.equal(isWrite(op), false, `${op.id}: GET darf nicht schreiben`);
    }
  }
}

// --- Methoden mit Body haben ein Body-Schema, und umgekehrt ---
{
  for (const op of API_OPERATIONS) {
    if (op.method === "GET" || op.method === "DELETE") {
      assert.equal(op.bodySchema, undefined, `${op.id}: ${op.method} sollte keinen Body erwarten`);
    }
    if (op.method === "POST" || op.method === "PATCH" || op.method === "PUT") {
      assert.ok(op.bodySchema, `${op.id}: ${op.method} ohne Body-Schema`);
      assert.equal(
        (op.bodySchema as Record<string, unknown>).additionalProperties, false,
        `${op.id}: additionalProperties muss false sein — sonst schickt ein Aufrufer ` +
          `erfundene Felder und wundert sich, dass nichts passiert`,
      );
    }
  }
}

// --- Jedes schreibende Werkzeug ist per REST erreichbar ---
{
  // Sonst gaebe es Faehigkeiten, die nur ein MCP-Client hat — und die
  // Schnittstellen driften auseinander, ohne dass es jemandem auffaellt.
  const reachable = new Set(API_OPERATIONS.map((op) => op.tool));
  for (const tool of MCP_TOOLS) {
    assert.ok(
      reachable.has(tool.name),
      `Werkzeug "${tool.name}" hat keine REST-Operation. Entweder eine in ` +
        `lib/api/operations.ts ergaenzen oder hier begruenden, warum nicht.`,
    );
  }
}

// --- Der Pfad gewinnt gegen den Body ---
{
  // `{...body, slug: p.slug}` statt `{slug: p.slug, ...body}`: andersherum
  // zeigte die Route auf eine Seite und schriebe auf eine andere, sobald
  // jemand denselben Namen in den Body legt.
  for (const op of API_OPERATIONS) {
    const names = [...op.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
    if (names.length === 0) continue;
    const params = Object.fromEntries(names.map((n) => [n, `__${n}__`]));
    const hostile = Object.fromEntries(names.map((n) => [n, "GEKAPERT"]));
    const args = op.args(params, { ...hostile, props: {}, status: "draft", componentKey: "x" });
    for (const name of names) {
      assert.equal(
        args[name], `__${name}__`,
        `${op.id}: ein "${name}" im Body ueberstimmt den Pfad`,
      );
    }
  }
}

// --- Pfadparameter kommen in den Argumenten an ---
{
  // Ein `{slug}` im Pfad, den `args()` nicht liest, ist eine Route, die immer
  // dieselbe Seite trifft — der teuerste Tippfehler dieser Datei.
  for (const op of API_OPERATIONS) {
    const names = [...op.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
    if (names.length === 0) continue;
    const params = Object.fromEntries(names.map((n) => [n, `__${n}__`]));
    const args = op.args(params, { props: {}, status: "draft", componentKey: "x" });
    const serialized = JSON.stringify(args);
    for (const name of names) {
      assert.ok(
        serialized.includes(`__${name}__`),
        `${op.id}: Pfadparameter "${name}" kommt in den Argumenten nicht an`,
      );
    }
  }
}

// --- OpenAPI-Dokument ist vollstaendig und passt zur Registry ---
{
  const doc = buildOpenApiDocument("https://example.test") as {
    paths: Record<string, Record<string, unknown>>;
    servers: Array<{ url: string }>;
  };
  assert.equal(doc.servers[0]!.url, `https://example.test${API_BASE_PATH}`);

  for (const op of API_OPERATIONS) {
    const entry = doc.paths[op.path]?.[op.method.toLowerCase()];
    assert.ok(entry, `${op.id}: fehlt im OpenAPI-Dokument`);
  }

  const documented = Object.values(doc.paths).reduce((n, methods) => n + Object.keys(methods).length, 0);
  assert.equal(documented, API_OPERATIONS.length, "OpenAPI-Dokument und Registry sind ungleich gross");
}

// --- Die Selbstbeschreibung nennt jede Operation ---
{
  const described = describeApi("https://example.test");
  assert.equal(described.operations.length, API_OPERATIONS.length);
  assert.ok(described.auth.includes("Bearer"));
  assert.ok(described.openapi.endsWith("/openapi.json"));
}

console.log("lib/api/__check.ts: alle Checks bestanden");
