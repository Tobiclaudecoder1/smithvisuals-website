// Minimal, dependency-free Markdown → HTML renderer for admin-authored blog
// content. Covers the common subset: headings, bold/italic/code, links, lists,
// blockquotes, horizontal rules, tables, images, paragraphs. Content is authored
// in the admin (trusted), but we still HTML-escape source text first to be safe.
import { getImageCredit } from "@/lib/credits/image-credits";

/**
 * SICHERHEITSGRENZE. Das Ergebnis dieser Datei geht in
 * `dangerouslySetInnerHTML` (app/(default)/blog/[slug]/page.tsx) und laeuft bei
 * jedem Besucher des Beitrags.
 *
 * Die Anfuehrungszeichen sind kein Beiwerk: das Ergebnis landet nicht nur im
 * Textknoten, sondern auch IN ATTRIBUTEN — `src`, `alt`, `href`. Ohne sie
 * verlaesst ein Bildpfad sein Attribut und bringt ein eigenes mit:
 *
 *     ![bild](/x.png"onerror=alert`1`)
 *     → <img src="/x.png"onerror=alert`1`" alt="bild" …>
 *
 * Der Pfad laedt nicht, `onerror` feuert, und niemand muss dafuer klicken.
 * Backticks statt Klammern, weil `&` bereits escaped wird — die Nutzlast
 * braucht also weder `&` noch `(` noch ein Leerzeichen, und genau daran ist die
 * Luecke lange vorbeigegangen.
 */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(s: string): string {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g,
      '<a href="$2" rel="noopener noreferrer">$1</a>',
    );
}

function splitRow(line: string): string[] {
  // "| a | b |" → ["a", "b"] (tolerate missing outer pipes)
  return line
    .replace(/^\s*\|/, "")
    .replace(/\|\s*$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  // e.g. "|---|:--:|---:|"
  return /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)+\|?\s*$/.test(line);
}

export function renderMarkdown(md: string): string {
  const lines = (md ?? "").replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let para: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(" "))}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const items = list.items.map((i) => `<li>${inline(i)}</li>`).join("");
      out.push(`<${list.type}>${items}</${list.type}>`);
      list = null;
    }
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }

    // GitHub-style table: header row, separator row, then body rows.
    if (
      line.includes("|") &&
      idx + 1 < lines.length &&
      isTableSeparator(lines[idx + 1])
    ) {
      flushPara();
      flushList();
      const aligns = splitRow(lines[idx + 1]).map((c) => {
        const left = c.startsWith(":");
        const right = c.endsWith(":");
        if (left && right) return "center";
        if (right) return "right";
        if (left) return "left";
        return "";
      });
      const headCells = splitRow(line)
        .map(
          (c, i) =>
            `<th${aligns[i] ? ` style="text-align:${aligns[i]}"` : ""}>${inline(c)}</th>`,
        )
        .join("");
      const bodyRows: string[] = [];
      idx += 2; // skip header + separator
      while (idx < lines.length && lines[idx].trim().includes("|")) {
        const cells = splitRow(lines[idx].trimEnd())
          .map(
            (c, i) =>
              `<td${aligns[i] ? ` style="text-align:${aligns[i]}"` : ""}>${inline(c)}</td>`,
          )
          .join("");
        bodyRows.push(`<tr>${cells}</tr>`);
        idx++;
      }
      idx--; // step back so the for-loop's increment lands on the next line
      out.push(
        `<div class="table-scroll"><table><thead><tr>${headCells}</tr></thead><tbody>${bodyRows.join("")}</tbody></table></div>`,
      );
      continue;
    }
    // Bild als eigener Absatz: ![Alt-Text](/pfad "optionale Bildunterschrift")
    // Der Bildnachweis kommt aus lib/credits/image-credits.ts und wird an die
    // Bildunterschrift gehängt — CC-BY-Lizenzen verlangen die sichtbare Nennung.
    const img = line.match(/^!\[([^\]]*)\]\((\/[^\s)]+)(?:\s+"([^"]*)")?\)$/);
    if (img) {
      flushPara();
      flushList();
      const [, alt, src, caption] = img;
      const credit = getImageCredit(src);
      const creditText = credit
        ? `Foto: ${credit.author}${credit.license ? `, ${credit.license}` : ""}`
        : null;
      const parts = [caption ? inline(caption) : null, creditText ? escapeHtml(creditText) : null]
        .filter(Boolean)
        .join(" · ");
      out.push(
        `<figure class="blog-figure">` +
          `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" />` +
          (parts ? `<figcaption>${parts}</figcaption>` : "") +
          `</figure>`,
      );
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushPara();
      flushList();
      const level = heading[1].length + 1; // h2..h5 (h1 is the page title)
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      flushPara();
      flushList();
      out.push("<hr />");
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushPara();
      flushList();
      out.push(`<blockquote>${inline(line.replace(/^>\s?/, ""))}</blockquote>`);
      continue;
    }
    const ol = line.match(/^\d+\.\s+(.*)$/);
    const ul = line.match(/^[-*]\s+(.*)$/);
    if (ol || ul) {
      flushPara();
      const type = ol ? "ol" : "ul";
      if (!list || list.type !== type) {
        flushList();
        list = { type, items: [] };
      }
      list.items.push((ol ? ol[1] : ul![1]));
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();
  return out.join("\n");
}
