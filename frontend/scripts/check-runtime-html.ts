/**
 * Ausführen: npx tsx scripts/check-runtime-html.ts
 *
 * `sanitizeBuilderRuntimeHtml()` ist eine Sicherheitsgrenze: das Ergebnis geht
 * in `dangerouslySetInnerHTML` und läuft bei jedem öffentlichen Besucher. Die
 * Vorgängerversion filterte nur *gequotete* Handler (`on…="…"`) — `<img src=x
 * onerror=alert(1)>` kam unverändert durch. Diese Vektoren müssen tot bleiben,
 * und legitimes Markup muss weiter durchkommen.
 */
import assert from "node:assert/strict";
import {
  renderBuilderRuntimeHtml,
  sanitizeBuilderRuntimeHtml,
} from "../lib/page-builder/runtime-html";

// 1. Kein Event-Handler überlebt — egal in welcher Schreib-/Quote-Weise.
const handlerVectors = [
  "<img src=x onerror=alert(1)>",
  '<img src=x onerror="alert(1)">',
  "<img src=x onerror='alert(1)'>",
  "<img src=x onerror\n=alert(1)>",
  "<div OnClick=alert(1)>x</div>",
  '<img/src="x"/onerror=alert(1)>',
  "<svg onload=alert(1)></svg>",
  "<svg><animate onbegin=alert(1) attributeName=x></svg>",
  "<body onload=alert(1)>",
];
for (const vector of handlerVectors) {
  const out = sanitizeBuilderRuntimeHtml(vector) ?? "";
  assert.ok(!/\son[a-z]+\s*=/i.test(out), `Event-Handler überlebt: ${vector} -> ${out}`);
}

// 2. Kein Script, kein javascript:-URL, kein srcdoc, kein data:text/html.
const scriptVectors = [
  "<script>alert(1)</script>",
  "<script >alert(1)</script >",
  "<scr<script>ipt>alert(1)</script>",
  "<a href=javascript:alert(1)>x</a>",
  '<a href="java\tscript:alert(1)">x</a>',
  '<a href="java&#9;script:alert(1)">x</a>',
  '<a href="&#106;avascript:alert(1)">x</a>',
  '<a href="data:text/html,<script>alert(1)</script>">x</a>',
  '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
  "<!--<img src=x onerror=alert(1)>-->",
  '<base href="//evil">',
];
for (const vector of scriptVectors) {
  const out = sanitizeBuilderRuntimeHtml(vector) ?? "";
  assert.ok(!/<script/i.test(out), `Script überlebt: ${vector} -> ${out}`);
  assert.ok(!/alert\(1\)/.test(out), `Payload überlebt: ${vector} -> ${out}`);
}

// 3. Legitimes Markup bleibt erhalten (Attribute, relative und https-URLs,
//    className -> class, Shade-Normalisierung der Klassenliste).
const kept = sanitizeBuilderRuntimeHtml(
  '<section class="rounded-xl p-4"><a href="/kontakt" class="text-red">K</a>' +
    '<img src="https://cdn.example.com/x.png" alt="Bild" width="200" />' +
    '<div className="p-4" data-x="1" aria-label="Test">Text &amp; mehr</div></section>',
) ?? "";
for (const fragment of [
  '<section class="rounded-xl p-4">',
  '<a href="/kontakt" class="text-red-500">',
  'src="https://cdn.example.com/x.png"',
  'alt="Bild"',
  'width="200"',
  '<div class="p-4" data-x="1" aria-label="Test">',
  "Text &amp; mehr",
]) {
  assert.ok(kept.includes(fragment), `Legitimes Markup verloren: ${fragment}\n${kept}`);
}

// 4. Text ist Text: ein einzelnes `<` darf den Rest nicht verschlucken.
assert.equal(sanitizeBuilderRuntimeHtml("a < b und c"), "a &lt; b und c");

// 5. Interpolierte Props sind Daten, nie Markup.
assert.equal(
  renderBuilderRuntimeHtml("<h1>{{title}}</h1>", { title: "<img src=x onerror=alert(1)>" }),
  "<h1>&lt;img src=x onerror=alert(1)&gt;</h1>",
);

console.log("check-runtime-html: ok");
