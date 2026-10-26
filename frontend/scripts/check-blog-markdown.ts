/**
 * Ausführen: npx tsx scripts/check-blog-markdown.ts
 *
 * `renderMarkdown()` ist eine Sicherheitsgrenze: das Ergebnis geht in
 * `dangerouslySetInnerHTML` und läuft bei jedem Besucher eines Blogbeitrags.
 *
 * Der Renderer escaped die Quelle, bevor er sein eigenes Markup einsetzt — das
 * war schon immer die Absicht, nur unvollständig: `"` und `'` fehlten, während
 * das Ergebnis in Attribute geschrieben wird (`src`, `alt`, `href`). Ein
 * Bildpfad konnte damit sein Attribut verlassen und ein eigenes mitbringen.
 *
 * Der Beitrag stammt aus dem Admin, aber „aus dem Admin" ist keine
 * Vertrauensstufe mehr, sobald es Rollen unterhalb von Admin gibt: wer Blog
 * schreiben darf, hätte damit jede Admin-Session bekommen.
 */
import assert from "node:assert/strict";
import { renderMarkdown } from "../lib/blog/render-markdown";

/**
 * Die Eigenschaft, um die es geht, laesst sich einfacher pruefen als „steht da
 * ein Handler": ein Attributwert darf nicht frueher enden, als der Renderer es
 * vorsieht. Nach dem Escaping ist jedes rohe `"` im Ergebnis ein Trennzeichen
 * des Renderers — es steht entweder direkt hinter einem `=` (oeffnend) oder vor
 * Leerzeichen, `/` oder `>` (schliessend). Alles andere heisst: der Wert wurde
 * zugemacht und etwas Eigenes drangehaengt.
 */
function hasBrokenAttribute(html: string): boolean {
  return /(?<!=)"(?![\s/>])/.test(html);
}

const vectors = [
  // Bild: feuert ohne Zutun, weil der Pfad nicht laedt.
  '![bild](/x.png"onerror=alert`1`)',
  '![bild](/x.png"/onerror=alert`1`)',
  // Link: dasselbe ueber href.
  '[klick](/a"onmouseover=alert`1`)',
  '[klick](https://x.tld/a"onfocus=alert`1`tabindex=0)',
  // Alt-Text und Bildunterschrift landen ebenfalls in Attributen bzw. im Markup.
  '![" onerror=alert`1` x="](/bild.png)',
  '![bild](/bild.png "Unterschrift\\" onmouseover=alert`1`")',
  // Und der klassische Weg, der schon vorher zu war.
  "<img src=x onerror=alert(1)>",
  "<script>alert(1)</script>",
];

for (const vector of vectors) {
  const html = renderMarkdown(vector);
  assert.ok(!hasBrokenAttribute(html), `Attributwert vorzeitig geschlossen: ${vector}\n  -> ${html}`);
  assert.ok(!/<script/i.test(html), `Script ueberlebt: ${vector}\n  -> ${html}`);
}

// Und die andere Haelfte: der Renderer muss weiter rendern.
const legit = renderMarkdown(
  [
    "## Überschrift",
    "",
    'Ein Absatz mit **fett**, *kursiv*, `code` und "Anführungszeichen".',
    "",
    "- Punkt eins",
    "- Punkt zwei",
    "",
    "[Kontakt](/contact)",
    "",
    '![Alt-Text](/bild.png "Eine Unterschrift")',
  ].join("\n"),
);

for (const fragment of [
  "<h3>Überschrift</h3>",
  "<strong>fett</strong>",
  "<em>kursiv</em>",
  "<code>code</code>",
  "<li>Punkt eins</li>",
  '<a href="/contact" rel="noopener noreferrer">Kontakt</a>',
  '<img src="/bild.png" alt="Alt-Text"',
  "<figcaption>Eine Unterschrift</figcaption>",
]) {
  assert.ok(legit.includes(fragment), `Legitimes Markdown verloren: ${fragment}\n  -> ${legit}`);
}

// Anfuehrungszeichen im Fliesstext bleiben lesbar (als Entity, nicht als Muell).
assert.ok(
  legit.includes("&quot;Anführungszeichen&quot;"),
  "Anfuehrungszeichen im Text falsch behandelt",
);

console.log("blog-markdown: Attribut-Ausbruch geschlossen, Rendering unveraendert.");
