import type { BuilderComponent, BuilderSection, EditorPageData } from "@/lib/page-builder/types";

export type PreviewMode = "desktop" | "mobile";

export type LocalComponent = BuilderComponent & { localId: string };

export type LocalSection = Omit<BuilderSection, "components"> & {
  localId: string;
  components: LocalComponent[];
};

export type LocalPage = Omit<EditorPageData, "sections"> & {
  sections: LocalSection[];
};

/** Was im Inspector gerade bearbeitet wird. */
export type Selection =
  | { kind: "page" }
  | { kind: "section"; sectionId: string }
  | { kind: "component"; sectionId: string; componentId: string };

export function localId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function toNullableNumber(value: string) {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toInputValue(value: number | null | undefined) {
  return typeof value === "number" ? String(value) : "";
}

export function previewStyle(
  previewMode: PreviewMode,
  desktop: number | null | undefined,
  mobile: number | null | undefined,
) {
  const value = previewMode === "mobile" ? (mobile ?? desktop) : (desktop ?? mobile);
  return typeof value === "number" ? `${value}px` : undefined;
}

// ── Background CSS helpers ──────────────────────────────────────────────────
// bg-position / bg-size werden als plain CSS im section.css-Feld abgelegt
// (z. B. "background-position: center; background-size: cover;"). Diese Helfer
// lesen/schreiben genau diese Deklarationen, ohne anderes CSS anzufassen.

export function extractBgCssProp(css: string | null | undefined, prop: string): string | null {
  if (!css) return null;
  const match = css.match(new RegExp(`${prop}\\s*:\\s*([^;]+)`));
  return match ? match[1].trim() : null;
}

export function setBgCssProp(
  css: string | null | undefined,
  prop: string,
  value: string,
): string | null {
  const current = css ?? "";
  const declaration = `${prop}: ${value}`;
  const regex = new RegExp(`${prop}\\s*:[^;]*;?`);
  if (regex.test(current)) {
    const updated = current.replace(regex, `${declaration};`).trim();
    return updated || null;
  }
  const joined = current.trim() ? `${current.trim()}; ${declaration};` : `${declaration};`;
  return joined;
}

export function toImageList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith("[")) {
      try {
        return toImageList(JSON.parse(trimmed));
      } catch {
        // Fallback auf Newline/Komma-Parsing unten.
      }
    }

    return value
      .split(/\r?\n|,/g)
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  return [];
}

/**
 * Hält ein schwebendes Panel im sichtbaren Bereich: rechts bzw. unten bleiben
 * immer 80px Breite und die 48px hohe Kopfzeile greifbar, nach links darf es
 * bis auf dieselben 80px hinausgeschoben werden. Idempotent — darf beim Mount,
 * beim Resize und während des Ziehens beliebig oft laufen.
 */
export function clampFloatToViewport(
  x: number,
  y: number,
  w: number,
  viewportW: number,
  viewportH: number,
) {
  return {
    x: Math.max(8 - w + 80, Math.min(x, viewportW - 80)),
    y: Math.max(0, Math.min(y, viewportH - 48)),
  };
}

/** Verschiebt ein Element innerhalb einer Liste. Gibt bei No-op dieselbe Referenz zurück. */
export function reorder<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
}

/**
 * Verschiebt eine Komponente innerhalb einer Section oder zwischen zwei
 * Sections. Erst entfernen, dann einfügen — `toIndex` bezieht sich also auf die
 * Liste *nach* dem Entfernen, genau wie beim nativen Drag&Drop-Verhalten.
 */
export function moveComponentInSections(
  sections: LocalSection[],
  fromSectionId: string,
  componentLocalId: string,
  toSectionId: string,
  toIndex: number,
): LocalSection[] {
  const from = sections.find((section) => section.localId === fromSectionId);
  if (!from) return sections;
  const fromIndex = from.components.findIndex((c) => c.localId === componentLocalId);
  if (fromIndex < 0) return sections;

  if (fromSectionId === toSectionId) {
    const moved = reorder(from.components, fromIndex, toIndex);
    if (moved === from.components) return sections;
    return sections.map((section) =>
      section.localId === fromSectionId ? { ...section, components: moved } : section,
    );
  }

  const target = sections.find((section) => section.localId === toSectionId);
  if (!target) return sections;

  const component = from.components[fromIndex];
  return sections.map((section) => {
    if (section.localId === fromSectionId) {
      return {
        ...section,
        components: section.components.filter((c) => c.localId !== componentLocalId),
      };
    }
    if (section.localId === toSectionId) {
      const next = [...section.components];
      next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, component);
      return { ...section, components: next };
    }
    return section;
  });
}

/**
 * Setzt ein Prop auf einer Komponente. `props` ist der aufgelöste Stand
 * (Defaults + Overrides) und treibt Vorschau und Inspector, `instanceProps` ist
 * der rohe Override, der in die Spalte `instance_props` geschrieben wird.
 * Beide müssen zusammen wandern: schreibt man nur `props`, geht beim Speichern
 * der Unterschied „nicht gesetzt" vs. „gesetzt" verloren und Änderungen an
 * `default_props` erreichen die Instanz nie mehr.
 */
export function withProp(
  component: LocalComponent,
  propKey: string,
  value: unknown,
): LocalComponent {
  return {
    ...component,
    props: { ...component.props, [propKey]: value },
    instanceProps: { ...(component.instanceProps ?? {}), [propKey]: value },
  };
}

export function sameSelection(a: Selection | null, b: Selection | null) {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "page") return true;
  if (a.kind === "section" && b.kind === "section") return a.sectionId === b.sectionId;
  if (a.kind === "component" && b.kind === "component") {
    return a.sectionId === b.sectionId && a.componentId === b.componentId;
  }
  return false;
}
