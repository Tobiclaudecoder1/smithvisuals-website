// Selbstcheck des MCP-Moduls: `npx tsx lib/mcp/__check.ts`
// Keine DB, kein Framework — geprueft wird die Registry gegen sich selbst.
import assert from "node:assert/strict";
import { MCP_TOOLS, TOOLS_BY_NAME, TOOL_DEFINITIONS, deepMerge, statusOf } from "./tools";
import type { BlockWriteFailure } from "@/lib/page-builder/document-blocks";
import type { UndoPayload } from "./audit";

// --- Registry ist in sich schluessig ---
{
  const names = MCP_TOOLS.map((t) => t.name);
  assert.equal(new Set(names).size, names.length, "doppelte Werkzeugnamen");
  assert.equal(TOOLS_BY_NAME.size, MCP_TOOLS.length);
  assert.equal(TOOL_DEFINITIONS.length, MCP_TOOLS.length);

  for (const tool of MCP_TOOLS) {
    assert.ok(/^[a-z][a-z0-9_]*$/.test(tool.name), `${tool.name}: Name nicht snake_case`);
    assert.ok(tool.description.trim().length > 30, `${tool.name}: Beschreibung zu duenn`);
    const schema = tool.inputSchema as Record<string, unknown>;
    assert.equal(schema.type, "object", `${tool.name}: inputSchema.type muss "object" sein`);
    // Ohne das nimmt ein Modell erfundene Felder mit und wundert sich, dass
    // nichts passiert.
    assert.equal(
      schema.additionalProperties, false,
      `${tool.name}: additionalProperties muss false sein`,
    );
  }
}

// --- Kein gefaehrliches Werkzeug hat sich eingeschlichen ---
{
  // Die Schnittstelle ist bewusst grob und sicher geschnitten. Wer hier etwas
  // ergaenzt, das SQL, Dateien oder Prozesse anfasst, hebelt das Sicherheits-
  // versprechen des ganzen Moduls aus — dann bringt auch die Ruecknahme nichts.
  const VERBOTEN = /sql|query|exec|shell|file|write_file|eval|fetch|http|env|secret|token|user|password/i;
  for (const tool of MCP_TOOLS) {
    assert.ok(
      !VERBOTEN.test(tool.name),
      `${tool.name}: Name deutet auf ein Werkzeug hin, das die Schnittstelle nicht haben darf ` +
        `(kein SQL, keine Dateien, keine Prozesse, keine Zugangsdaten).`,
    );
  }
}

// --- Schreibende Werkzeuge liefern eine Ruecknahme ---
{
  // Nicht automatisch pruefbar, ob `undo` gesetzt wird — dafuer muesste der
  // Handler laufen. Aber die Absicht laesst sich festhalten: jedes schreibende
  // Werkzeug MUSS im Quelltext ein `undo:` enthalten.
  const writers = MCP_TOOLS.filter((t) => t.write).map((t) => t.name);
  assert.ok(writers.length > 0, "kein einziges schreibendes Werkzeug?");
  assert.deepEqual(
    writers.sort(),
    ["add_block", "create_page", "remove_block", "set_page_status", "update_block_props", "update_page_props"].sort(),
    "Liste der schreibenden Werkzeuge hat sich geaendert — Ruecknahme mitgedacht?",
  );
}

// --- Jeder Undo-Typ hat einen Handler ---
{
  // Der Compiler erzwingt das ueber das `never` im default-Zweig von
  // applyUndo(). Hier nur die Gegenprobe, dass die Union nicht leer ist und
  // die Namen stabil bleiben — sie stehen als Strings in der Datenbank.
  const kinds: UndoPayload["kind"][] = [
    "page_props",
    "page_section_added",
    "page_section_removed",
    "page_created",
    "page_document",
    "component_props",
    "page_status",
    "setting",
  ];
  assert.equal(new Set(kinds).size, kinds.length);
}

// --- Fehlergrund → HTTP-Status ---
{
  // Der Status ist Teil des Vertrags, nicht Kosmetik: bei 409 laedt ein
  // vernuenftiger Aufrufer neu und wiederholt, bei 400 gibt er auf. Wer den
  // Revisionskonflikt auf 400 abbildet, verliert damit still Schreibvorgaenge.
  const expected: Record<BlockWriteFailure, number> = {
    not_found: 404,
    conflict: 409,
    invalid: 400,
  };
  for (const [reason, status] of Object.entries(expected)) {
    assert.equal(statusOf(reason as BlockWriteFailure), status, `${reason} muss ${status} sein`);
  }
}

// --- deepMerge ersetzt nicht, was es nicht soll ---
{
  const base = { hero: { title: "alt", lead: "bleibt" }, faq: { items: [1, 2] } };
  const out = deepMerge(base, { hero: { title: "neu" } });
  assert.equal(out.hero && (out.hero as Record<string, unknown>).title, "neu");
  assert.equal(
    (out.hero as Record<string, unknown>).lead, "bleibt",
    "Geschwisterfeld wurde ueberschrieben — das waere Datenverlust bei jedem Teil-Update",
  );
  assert.deepEqual((out.faq as Record<string, unknown>).items, [1, 2]);

  // Arrays werden ERSETZT, nicht zusammengefuehrt: "die dritte Karte weg" ist
  // eine gueltige Absicht, und Zusammenfuehren machte sie unmoeglich.
  const arr = deepMerge({ items: [1, 2, 3] }, { items: [1, 2] });
  assert.deepEqual(arr.items, [1, 2]);

  // Die Basis bleibt unangetastet — sonst kaeme der Vorzustand veraendert ins
  // Protokoll und die Ruecknahme spielte den falschen Stand zurueck.
  assert.deepEqual(base.hero, { title: "alt", lead: "bleibt" });
}

console.log("lib/mcp/__check.ts: alle Checks bestanden");
