"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import PropsEditorPanel from "@/components/admin/props/props-editor-panel";
import { MediaPickerProvider, useMediaPicker } from "@/components/admin/media/use-media-picker";
import type { BuilderPropsSchema, PropSchemaEntry } from "@/lib/page-builder/types";
import { loadInlineEditData, saveInlineGroup } from "@/lib/admin/inline-edit-actions";
import {
  addBuilderSectionToPage,
  listAvailableBuilderComponents,
  type AvailableComponent,
} from "@/lib/admin/builder-section-actions";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { Loader2, Pencil, Plus, X } from "lucide-react";

// ---------------------------------------------------------------------------
// Frontend-Edit-Mode (aktiv via ?editmode=true, nur Admins):
// 1. Auto-Matching: Text-Elemente, deren Inhalt eindeutig einem Prop-Wert
//    entspricht, werden direkt editierbar (Klick → Cursor, Enter/Blur → Save).
//    Bilder mit eindeutigem src-Match öffnen die Mediathek.
// 2. Fallback: ✏️-Button pro Sektion → Drawer mit allen Feldern der Sektion.
// Saves mergen NUR die betroffene Sektion in pages.default_props.
// ---------------------------------------------------------------------------

type EditData = {
  props: Record<string, unknown>;
  schema: BuilderPropsSchema;
};

type SectionHit = { key: string; el: HTMLElement };

/** value(normalisiert) → alle Pfade, die diesen Wert tragen (+ Zahl-Flag) */
type IndexEntry = { path: string[]; num: boolean };
type ValueIndex = Map<string, IndexEntry[]>;

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Eine Sektion, deren Eintrag eine Gruppe ist, wird im Drawer AUSGEPACKT: der
 * Editor zeigt direkt die Unterfelder. Zwei Gruppenarten, zwei Speicherziele —
 * `entry.flat` entscheidet, und genau diese Unterscheidung fehlte hier:
 *   normale Gruppe → Werte liegen unter `props[sektionsKey]`
 *   flache Gruppe  → Werte liegen NEBEN ihr, direkt auf Seiten-Ebene
 * Ohne die Prüfung schrieb der Inline-Modus flache Gruppen verschachtelt weg —
 * Props, die die Seite nie liest.
 */
function groupEntry(entry: PropSchemaEntry | undefined) {
  if (!entry || entry.type !== "group" || !entry.schema) return null;
  return { schema: entry.schema, flat: entry.flat === true };
}

/** Alle String-/Zahl-Werte der Seite mit Pfad indexieren (inkl. Duplikate). */
function buildValueIndex(props: Record<string, unknown>): ValueIndex {
  const index: ValueIndex = new Map();
  const add = (value: string, path: string[], num: boolean) => {
    const key = norm(value);
    if (key.length < 1) return;
    const list = index.get(key) ?? [];
    list.push({ path, num });
    index.set(key, list);
  };
  const walk = (value: unknown, path: string[]) => {
    if (typeof value === "string") {
      add(value, path, false);
    } else if (typeof value === "number") {
      add(String(value), path, true);
    } else if (Array.isArray(value)) {
      value.forEach((v, i) => walk(v, [...path, String(i)]));
    } else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) walk(v, [...path, k]);
    }
  };
  for (const [groupKey, groupValue] of Object.entries(props)) {
    if (groupKey === "widgetOrder" || groupKey === "sectionVisibility") continue;
    walk(groupValue, [groupKey]);
  }
  return index;
}

/** Eindeutigen Treffer innerhalb einer Sektion finden (Mehrdeutigkeit pro Sektion auflösen). */
function uniqueMatch(index: ValueIndex, text: string, sectionKey: string): IndexEntry | null {
  const entries = index.get(norm(text));
  if (!entries) return null;
  const inSection = entries.filter((e) => e.path[0] === sectionKey);
  const pool = inSection.length > 0 ? inSection : entries;
  return pool.length === 1 ? pool[0] : null;
}

/** Nested set (immutabel, JSON-Clone reicht für Props). */
function setDeep(root: unknown, path: string[], value: unknown): unknown {
  const clone = JSON.parse(JSON.stringify(root ?? {})) as unknown;
  let cur = clone as Record<string, unknown> | unknown[];
  for (let i = 0; i < path.length - 1; i++) {
    cur = (cur as Record<string, unknown>)[path[i]] as Record<string, unknown> | unknown[];
  }
  (cur as Record<string, unknown>)[path[path.length - 1]] = value;
  return clone;
}

/** Original-Quelle eines <img> (Next/Image-Optimizer-URLs auspacken). */
function originalSrc(img: HTMLImageElement): string {
  try {
    const u = new URL(img.src, window.location.origin);
    if (u.pathname === "/_next/image") {
      return decodeURIComponent(u.searchParams.get("url") ?? "");
    }
    return u.origin === window.location.origin ? u.pathname : img.src;
  } catch {
    return img.src;
  }
}

export default function EditMode(props: { slug: string; lang?: string }) {
  return (
    <MediaPickerProvider>
      <EditModeInner {...props} />
    </MediaPickerProvider>
  );
}

function EditModeInner({ slug, lang }: { slug: string; lang?: string }) {
  const router = useRouter();
  const mediaPicker = useMediaPicker();
  const [data, setData] = useState<EditData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [sections, setSections] = useState<SectionHit[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addComponents, setAddComponents] = useState<AvailableComponent[] | null>(null);
  const [addSelected, setAddSelected] = useState("");
  const [addPending, setAddPending] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const sectionsRef = useRef<SectionHit[]>([]);
  const indexRef = useRef<ValueIndex>(new Map());
  const dataRef = useRef<EditData | null>(null);
  const editingElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    dataRef.current = data;
    indexRef.current = data ? buildValueIndex(data.props) : new Map();
  }, [data]);

  const labelFor = useCallback(
    (key: string) =>
      PAGE_SECTION_DEFS[slug]?.find((d) => d.key === key)?.label ?? key,
    [slug],
  );

  // Editor-Daten laden
  useEffect(() => {
    let alive = true;
    loadInlineEditData(slug, lang).then((d) => {
      if (!alive) return;
      if (d) setData(d);
      else setLoadError(true);
    });
    return () => {
      alive = false;
    };
  }, [slug, lang]);

  // Sektionen einsammeln (auch nach router.refresh() — Elemente werden ersetzt)
  const collect = useCallback(() => {
    if (!dataRef.current) return;
    const d = dataRef.current;
    const els = Array.from(document.querySelectorAll<HTMLElement>('[id^="sec-"]'));
    const hits = els
      .map((el) => ({ key: el.id.slice(4), el }))
      .filter((s) => s.key in d.schema || s.key in d.props);
    const prev = sectionsRef.current;
    const same =
      prev.length === hits.length &&
      prev.every((p, i) => p.el === hits[i].el && p.key === hits[i].key);
    if (!same) {
      sectionsRef.current = hits;
      setSections(hits);
    }
  }, []);

  useEffect(() => {
    if (!data) return;
    collect();
    let t: ReturnType<typeof setTimeout> | null = null;
    const mo = new MutationObserver(() => {
      if (t) clearTimeout(t);
      t = setTimeout(collect, 250);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      if (t) clearTimeout(t);
    };
  }, [data, collect]);

  // Sektions-Outline + Auto-Matching-Tagging (Texte & Bilder)
  useEffect(() => {
    const index = indexRef.current;
    const tagged: HTMLElement[] = [];
    // Über den Ref lesen, nicht über den `sections`-State: der React Compiler
    // hält State-Werte für unveränderlich und flaggt jede DOM-Mutation daran.
    // `sectionsRef.current` ist dieselbe Liste (in `collect` zusammen gesetzt);
    // `sections` bleibt in den Deps, damit der Effekt bei Änderung neu läuft.
    const els = sectionsRef.current;

    for (const { el } of els) {
      // `el` ist ein echter DOM-Knoten, der nur über den Ref transportiert wird.
      // Der React Compiler hält alles an einem Hook-Wert für unveränderlich und
      // flaggt deshalb die Dekoration; das Cleanup unten nimmt sie zurück.
      // eslint-disable-next-line react-hooks/immutability
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.style.outline = "2px dashed rgba(82,183,193,0.5)";
      el.style.outlineOffset = "-2px";

      // Texte/Bilder taggen. Rückwärts (Kinder vor Eltern) → tiefstes Element
      // gewinnt; Eltern mit bereits getaggtem Nachfahren werden übersprungen.
      const sectionKey = el.id.slice(4);
      const nodes = Array.from(el.querySelectorAll<HTMLElement>("*")).reverse();
      for (const node of nodes) {
        if (node.dataset.editPath || node.dataset.editImg) continue;
        if (node instanceof HTMLImageElement) {
          const hit = uniqueMatch(index, originalSrc(node), sectionKey);
          if (hit) {
            node.dataset.editImg = hit.path.join(".");
            tagged.push(node);
          }
          continue;
        }
        if (node.querySelector("[data-edit-path],[data-edit-img]")) continue;
        const text = node.textContent ?? "";
        if (!norm(text)) continue;
        const hit = uniqueMatch(index, text, sectionKey);
        if (!hit) continue;
        node.dataset.editPath = hit.path.join(".");
        if (hit.num) node.dataset.editNum = "1";
        tagged.push(node);
      }
    }

    return () => {
      for (const { el } of els) {
        el.style.outline = "";
        el.style.outlineOffset = "";
      }
      for (const node of tagged) {
        delete node.dataset.editPath;
        delete node.dataset.editImg;
        delete node.dataset.editNum;
      }
    };
  }, [sections, data]);

  // Save eines einzelnen Pfads (Merge auf Gruppen-Ebene)
  const savePath = useCallback(
    async (path: string[], value: unknown): Promise<{ error: string | null }> => {
      const d = dataRef.current;
      if (!d) return { error: "Keine Daten." };
      const [groupKey, ...rest] = path;
      const groupValue =
        rest.length === 0 ? value : setDeep(d.props[groupKey], rest, value);
      const result = await saveInlineGroup(slug, groupKey, groupValue, lang);
      if (!result.error) {
        setData((prev) =>
          prev ? { ...prev, props: { ...prev.props, [groupKey]: groupValue } } : prev,
        );
      }
      return result;
    },
    [slug, lang],
  );

  // Inline-Text-Editing starten. `unwrap`: Element ist ein temporärer Span um
  // einen einzelnen Textknoten (Caret-Edit in zusammengesetzten Absätzen) und
  // wird nach dem Edit wieder durch reinen Text ersetzt.
  const beginTextEdit = useCallback(
    (el: HTMLElement, opts: { unwrap?: boolean } = {}) => {
      if (editingElRef.current === el) return;
      editingElRef.current = el;
      const original = el.textContent ?? "";
      const path = (el.dataset.editPath ?? "").split(".");
      el.setAttribute("contenteditable", "plaintext-only");
      el.focus();

      const cleanup = () => {
        el.removeAttribute("contenteditable");
        el.removeEventListener("keydown", onKey);
        el.removeEventListener("blur", onBlur);
        editingElRef.current = null;
      };

      const flash = (target: HTMLElement, color: string) => {
        target.style.outline = `2px solid ${color}`;
        setTimeout(() => {
          target.style.outline = "";
        }, 1200);
      };

      const finish = (finalText: string) => {
        const host = el.parentElement;
        if (opts.unwrap) {
          el.replaceWith(document.createTextNode(finalText));
        } else {
          el.textContent = finalText;
        }
        return opts.unwrap ? (host ?? el) : el;
      };

      const commit = async () => {
        const nextText = norm(el.textContent ?? "");
        cleanup();
        if (!nextText || nextText === norm(original)) {
          finish(original);
          return;
        }
        // Zahl-Props als Zahl zurückschreiben (z. B. Statistiken)
        const isNum = el.dataset.editNum === "1";
        const parsed = Number(nextText.replace(/\./g, "").replace(",", "."));
        const next: string | number =
          isNum && Number.isFinite(parsed) ? parsed : nextText;
        el.style.opacity = "0.5";
        const result = await savePath(path, next);
        el.style.opacity = "";
        if (result.error) {
          flash(finish(original), "#ef4444");
        } else {
          flash(finish(el.textContent ?? String(next)), "#22c55e");
        }
      };

      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Enter") {
          e.preventDefault();
          el.blur();
        } else if (e.key === "Escape") {
          el.textContent = original;
          el.blur();
        }
      };
      const onBlur = () => void commit();

      el.addEventListener("keydown", onKey);
      el.addEventListener("blur", onBlur);
    },
    [savePath],
  );

  // Zusammengesetzte Absätze (z. B. Hero-Lead: <span>Name</span> + Fließtext):
  // Textknoten unter dem Mauszeiger einzeln matchen und temporär editierbar
  // wickeln — deckt Texte ab, die als Element-Match mehrdeutig/unmöglich sind.
  const tryTextNodeEdit = useCallback(
    (e: MouseEvent, sectionKey: string): boolean => {
      type CaretPos = { offsetNode: Node } | null;
      const doc = document as Document & {
        caretPositionFromPoint?: (x: number, y: number) => CaretPos;
        caretRangeFromPoint?: (x: number, y: number) => Range | null;
      };
      let node: Node | null = null;
      if (doc.caretPositionFromPoint) {
        node = doc.caretPositionFromPoint(e.clientX, e.clientY)?.offsetNode ?? null;
      } else if (doc.caretRangeFromPoint) {
        node = doc.caretRangeFromPoint(e.clientX, e.clientY)?.startContainer ?? null;
      }
      if (!node || node.nodeType !== Node.TEXT_NODE) return false;
      const textNode = node as Text;
      const hit = uniqueMatch(indexRef.current, textNode.data, sectionKey);
      if (!hit) return false;

      const span = document.createElement("span");
      span.dataset.editPath = hit.path.join(".");
      if (hit.num) span.dataset.editNum = "1";
      textNode.parentNode?.replaceChild(span, textNode);
      span.appendChild(textNode);
      beginTextEdit(span, { unwrap: true });
      return true;
    },
    [beginTextEdit],
  );

  // Delegierter Klick-Handler für getaggte Texte & Bilder
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (editingElRef.current === target) return; // schon im Edit

      const textEl = target.closest<HTMLElement>("[data-edit-path]");
      if (textEl) {
        e.preventDefault();
        e.stopPropagation();
        beginTextEdit(textEl);
        return;
      }

      const imgEl = target.closest<HTMLElement>("[data-edit-img]");
      if (imgEl) {
        e.preventDefault();
        e.stopPropagation();
        const path = (imgEl.dataset.editImg ?? "").split(".");
        mediaPicker.open({
          mode: "image",
          onSelect: (url) => {
            void savePath(path, url).then((r) => {
              if (!r.error) router.refresh();
            });
          },
        });
        return;
      }

      const secEl = target.closest<HTMLElement>('[id^="sec-"]');
      if (secEl) {
        const key = secEl.id.slice(4);
        e.preventDefault();
        e.stopPropagation();
        // Zusammengesetzte Absätze: einzelnen Textknoten unter dem Cursor
        // matchen und direkt editieren …
        if (tryTextNodeEdit(e, key)) return;
        // … sonst Fallback: Sektions-Drawer (ALLES max. einen Klick entfernt).
        // Navigation ist im Edit-Mode bewusst unterbunden.
        const d = dataRef.current;
        if (d && (key in d.schema || key in d.props)) {
          setActiveKey(key);
        }
      }
    };
    // capture: vor Link-Navigation etc. abfangen
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [beginTextEdit, tryTextNodeEdit, mediaPicker, savePath, router]);

  // Drawer-Save (ganze Sektion) — Fallback-Editor.
  // `flatKeys` gesetzt → die Sektion war eine flache Gruppe: ihre Felder sind
  // eigenständige Seiten-Props und werden einzeln gespeichert. Sonst geht der
  // komplette Wert unter den Sektions-Key.
  const handleSave = useCallback(
    async (
      groupKey: string,
      flatKeys: string[] | null,
      newProps: Record<string, unknown>,
    ): Promise<{ error: string | null }> => {
      if (flatKeys) {
        const patch: Record<string, unknown> = {};
        for (const key of flatKeys) {
          const result = await saveInlineGroup(slug, key, newProps[key], lang);
          if (result.error) return result;
          patch[key] = newProps[key];
        }
        setData((prev) => (prev ? { ...prev, props: { ...prev.props, ...patch } } : prev));
        router.refresh();
        return { error: null };
      }
      const value = newProps[groupKey];
      const result = await saveInlineGroup(slug, groupKey, value, lang);
      if (!result.error) {
        setData((prev) =>
          prev ? { ...prev, props: { ...prev.props, [groupKey]: value } } : prev,
        );
        router.refresh();
      }
      return result;
    },
    [slug, lang, router],
  );

  if (loadError) {
    return (
      <div className="fixed bottom-4 left-1/2 z-[210] -translate-x-1/2 rounded-md bg-red-600 px-4 py-2 text-xs text-white">
        Edit-Mode: Daten konnten nicht geladen werden (Rechte? Seite in DB?).
      </div>
    );
  }

  // Drawer für die aktive Sektion
  let drawer: React.ReactNode = null;
  if (activeKey && data) {
    const entry = data.schema[activeKey];
    const group = groupEntry(entry);
    const value = data.props[activeKey];

    // Drei Formen, in denen eine Sektion im Drawer erscheint:
    //   flache Gruppe  → ihre Felder sind eigenständige Seiten-Props
    //   normale Gruppe → ausgepackt, alle Werte liegen unter dem Sektions-Key
    //   Einzelfeld     → ein Feld unter seinem eigenen Key
    const flatKeys = group?.flat ? Object.keys(group.schema) : null;
    const panelSchema: BuilderPropsSchema = group
      ? group.schema
      : entry
        ? { [activeKey]: entry }
        : {};
    const panelValues: Record<string, unknown> = flatKeys
      ? Object.fromEntries(flatKeys.map((key) => [key, data.props[key]]))
      : group
        ? (value && typeof value === "object" && !Array.isArray(value)
            ? (value as Record<string, unknown>)
            : {})
        : { [activeKey]: value };

    drawer = (
      <div className="fixed bottom-0 right-0 top-9 z-[210] flex w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Abschnitt bearbeiten
            </p>
            <p className="text-sm font-semibold">{labelFor(activeKey)}</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveKey(null)}
            className="rounded-md border border-border p-1.5 hover:bg-accent"
            aria-label="Schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden p-3">
          <PropsEditorPanel
            key={activeKey}
            items={[
              {
                id: activeKey,
                key: activeKey,
                label: labelFor(activeKey),
                defaultProps: panelValues,
                schema: panelSchema,
              },
            ]}
            saveAction={(_k, props) =>
              // Die ausgepackte normale Gruppe wieder unter ihren Sektions-Key
              // legen; flach und Einzelfeld tragen ihre Keys schon selbst.
              handleSave(
                activeKey,
                flatKeys,
                group && !flatKeys ? { [activeKey]: props } : props,
              )
            }
            hideList
          />
        </div>
      </div>
    );
  }

  const openAddPicker = () => {
    setAddOpen(true);
    setAddError(null);
    if (!addComponents) {
      void listAvailableBuilderComponents().then(setAddComponents);
    }
  };

  const handleAddSection = () => {
    if (!addSelected) return;
    setAddPending(true);
    setAddError(null);
    void addBuilderSectionToPage(slug, addSelected).then((r) => {
      setAddPending(false);
      if (r.error) {
        setAddError(r.error);
      } else {
        setAddOpen(false);
        setAddSelected("");
        // Neue Sektion + neue Editor-Daten laden
        router.refresh();
        void loadInlineEditData(slug, lang).then((d) => {
          if (d) setData(d);
        });
      }
    });
  };

  return (
    <>
      {/* Hover-Styles für direkt editierbare Texte/Bilder */}
      <style>{`
        [data-edit-path] { cursor: text; transition: outline-color .15s; outline: 1px dotted rgba(82,183,193,.45); outline-offset: 2px; }
        [data-edit-path]:hover { outline: 2px solid rgba(82,183,193,.9); background: rgba(82,183,193,.08); }
        [data-edit-path][contenteditable] { outline: 2px solid #F57A26; background: rgba(245,122,38,.10); }
        [data-edit-img] { cursor: pointer; outline: 1px dotted rgba(82,183,193,.45); outline-offset: 2px; }
        [data-edit-img]:hover { outline: 3px solid rgba(82,183,193,.9); }
      `}</style>

      {sections.map(({ key, el }) =>
        createPortal(
          <button
            type="button"
            onClick={() => setActiveKey(key)}
            className="absolute right-3 top-3 z-[150] flex items-center gap-1.5 rounded-md bg-[#1d2327] px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg hover:bg-[#2c3338]"
          >
            <Pencil className="h-3 w-3 text-[#F57A26]" />
            {labelFor(key)}
          </button>,
          el,
          `edit-${key}`,
        ),
      )}
      {drawer}

      {/* Builder-Sektion in die Seite einfügen */}
      <div className="fixed bottom-4 left-1/2 z-[205] -translate-x-1/2">
        {addOpen ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2 shadow-2xl">
            <select
              value={addSelected}
              onChange={(e) => setAddSelected(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="">
                {addComponents ? "Komponente wählen…" : "Lade Komponenten…"}
              </option>
              {(addComponents ?? []).map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name} ({c.key})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!addSelected || addPending}
              onClick={handleAddSection}
              className="flex h-8 items-center gap-1.5 rounded-md bg-[#F57A26] px-3 text-xs font-semibold text-[#2e2723] disabled:opacity-50"
            >
              {addPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Einfügen
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border hover:bg-accent"
              aria-label="Schließen"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            {addError ? <span className="px-1 text-xs text-destructive">{addError}</span> : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={openAddPicker}
            className="flex items-center gap-1.5 rounded-full bg-[#1d2327] px-4 py-2 text-xs font-semibold text-white shadow-2xl hover:bg-[#2c3338]"
          >
            <Plus className="h-3.5 w-3.5 text-[#F57A26]" />
            Sektion einfügen
          </button>
        )}
      </div>
    </>
  );
}
