const COLOR_NAMES = new Set([
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
]);

const NON_SHADE_COLORS = new Set(["transparent", "current", "black", "white"]);

function withDefaultShade(token: string) {
  const match = token.match(
    /^(bg|text|border|from|to|via|ring|decoration|outline)-([a-z]+)$/i,
  );
  if (!match) return token;

  const prefix = match[1].toLowerCase();
  const color = match[2].toLowerCase();

  if (NON_SHADE_COLORS.has(color)) {
    return `${prefix}-${color}`;
  }

  if (!COLOR_NAMES.has(color)) {
    return token;
  }

  return `${prefix}-${color}-500`;
}

export function normalizeRuntimeClassList(input: string) {
  return input
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0)
    .map(withDefaultShade)
    .join(" ");
}

/**
 * SICHERHEITSGRENZE. Das Ergebnis geht bei jedem öffentlichen Besucher durch
 * `dangerouslySetInnerHTML` (component-registry.tsx).
 *
 * Deshalb Allowlist statt Blacklist: jedes Tag wird zerlegt und aus geprüften
 * Attributen neu zusammengesetzt. Eine Blacklist über den Rohtext reicht nicht —
 * die alte Variante verlangte Anführungszeichen (`on…="…"`) und ließ
 * `<img src=x onerror=alert(1)>` unverändert durch.
 */
const TAG = /<[^>]*>?/g;
const ATTR = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]*)))?/g;
const ATTR_NAME = /^[a-z_:][-a-z0-9_:.]*$/;
/** Tags, deren bloße Existenz die Seite kapert — Inhalt bzw. Tag fliegt ganz raus. */
const BLOCKED_TAGS = new Set(["script", "base", "meta"]);
/** Attribute, deren Wert eine URL ist und deshalb ein Schema-Check braucht. */
const URL_ATTRS = new Set([
  "href", "src", "srcset", "action", "formaction", "poster", "data",
  "background", "ping", "xlink:href",
]);
const SAFE_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * Relative URLs sind immer erlaubt; mit Schema nur die harmlosen. Browser
 * ignorieren Steuerzeichen innerhalb einer URL, `java&#9;script:` ist für sie
 * `javascript:` — vor dem Vergleich also raus damit.
 */
function isSafeUrl(value: string) {
  const url = value
    .replace(/&[#a-z0-9]+;?/gi, "")
    .replace(/[\u0000-\u0020]/g, "")
    .toLowerCase();
  const scheme = /^[a-z][a-z0-9+.-]*:/.exec(url);
  if (!scheme) return true;
  if (SAFE_SCHEMES.has(scheme[0])) return true;
  // data:-Bilder ja, aber kein SVG — das führt eingebettetes Script aus.
  return url.startsWith("data:image/") && !url.startsWith("data:image/svg");
}

function escapeAttributeValue(value: string) {
  return value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function sanitizeAttributes(raw: string) {
  const out: string[] = [];

  for (const match of raw.matchAll(ATTR)) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4];

    if (!ATTR_NAME.test(name)) continue;
    // Event-Handler in jeder Schreibweise, egal ob gequotet.
    if (name.startsWith("on")) continue;
    // `srcdoc` ist ein komplettes HTML-Dokument im Attribut.
    if (name === "srcdoc") continue;

    const attribute = name === "classname" ? "class" : name;

    if (value === undefined) {
      out.push(attribute);
      continue;
    }
    if (URL_ATTRS.has(attribute) && !isSafeUrl(value)) continue;

    const finalValue = attribute === "class" ? normalizeRuntimeClassList(value) : value;
    out.push(`${attribute}="${escapeAttributeValue(finalValue)}"`);
  }

  return out;
}

export function sanitizeBuilderRuntimeHtml(input: string | null) {
  if (!input || typeof input !== "string") return null;

  return (
    input
      // Script samt Inhalt; der Schluss-Tag darf löchrig sein (`</script >`).
      .replace(/<script\b[\s\S]*?(?:<\/script[^>]*>|$)/gi, "")
      .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
      // Jedes verbleibende `<` wird hier konsumiert, roh kommt keines durch.
      // `>` innerhalb eines Attributwerts beendet das Tag zu früh und
      // schneidet den Rest zu Text ab — seltener Fall, und er fällt sicher aus.
      .replace(TAG, (tag) => {
        const open = /^<([a-z][a-z0-9:-]*)([\s\S]*?)\/?>?$/i.exec(tag);
        const close = /^<\/([a-z][a-z0-9:-]*)/i.exec(tag);

        if (close) {
          return BLOCKED_TAGS.has(close[1].toLowerCase()) ? "" : `</${close[1].toLowerCase()}>`;
        }
        // Doctype/Processing-Instruction fliegt raus, alles andere ist kein Tag,
        // sondern Text („a < b") und wird als solcher escaped — sonst
        // verschluckt der Scanner ihn samt eines evtl. folgenden echten Tags.
        if (!open) {
          return /^<[!?]/.test(tag)
            ? ""
            : tag.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }

        const name = open[1].toLowerCase();
        if (BLOCKED_TAGS.has(name)) return "";

        const attributes = sanitizeAttributes(open[2]);
        const selfClosing = /\/>?$/.test(tag) ? " /" : "";
        return `<${[name, ...attributes].join(" ")}${selfClosing}>`;
      })
  );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getValueByPath(
  props: Record<string, unknown>,
  path: string,
): unknown {
  const segments = path.split(".").map((segment) => segment.trim());
  let current: unknown = props;

  for (const segment of segments) {
    if (!segment) {
      return undefined;
    }

    if (!current || typeof current !== "object") {
      return undefined;
    }

    current = (current as Record<string, unknown>)[segment];
  }

  return current;
}

function toTemplateValue(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return escapeHtml(value);
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  try {
    return escapeHtml(JSON.stringify(value));
  } catch {
    return "";
  }
}

export function interpolateBuilderTemplate(
  templateHtml: string,
  props: Record<string, unknown> = {},
) {
  return templateHtml.replace(
    /{{\s*([a-zA-Z0-9_.-]+)\s*}}|{([a-zA-Z0-9_.-]+)}/g,
    (_full, curlyKey, singleKey) => {
      const rawKey = typeof curlyKey === "string" ? curlyKey : singleKey;
      const key = typeof rawKey === "string" ? rawKey.trim() : "";
      if (!key) return "";
      return toTemplateValue(getValueByPath(props, key));
    },
  );
}

export function renderBuilderRuntimeHtml(
  templateHtml: string | null,
  props: Record<string, unknown> = {},
) {
  if (!templateHtml || typeof templateHtml !== "string") {
    return null;
  }

  return sanitizeBuilderRuntimeHtml(interpolateBuilderTemplate(templateHtml, props));
}

export function getPropsClassName(props: Record<string, unknown>) {
  if (typeof props.className === "string" && props.className.trim().length > 0) {
    return normalizeRuntimeClassList(props.className);
  }

  if (typeof props.classname === "string" && props.classname.trim().length > 0) {
    return normalizeRuntimeClassList(props.classname);
  }

  return undefined;
}
