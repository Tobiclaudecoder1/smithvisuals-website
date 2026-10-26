"use client";

import { cn } from "@/lib/utils";
import {
  CornerDownRight,
  GripVertical,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { DbNavItem } from "./page";
import { LOCALE_DIR, LOCALE_LABELS, SECONDARY_LOCALES } from "@/lib/i18n/config";
import MediaPickerDialog from "@/components/admin/media/media-picker-dialog";

export type HrefSuggestion = { href: string; label: string; group: string };

/** Menu positions ("Menü-Positionen"), WordPress style. */
const SCOPES = ["landing", "default", "footer_main", "footer", "admin"] as const;

const SCOPE_LABELS: Record<string, string> = {
  landing: "Navbar (Startseite)",
  default: "Navbar (Unterseiten)",
  footer_main: "Footer-Menü",
  footer: "Footer — Rechtliches",
  admin: "Admin-Sidebar",
  other: "Ohne Position",
};

const SCOPE_HINTS: Record<string, string> = {
  landing: "Hauptmenü im Header der Startseite.",
  default: "Hauptmenü im Header aller Unterseiten.",
  footer_main: "Eigenes Footer-Menü — greift nur, wenn unter Navigation → Footer die Menü-Quelle auf „Eigenes Footer-Menü“ steht.",
  footer: "Kleine Link-Zeile unten im Footer (Impressum, Datenschutz …).",
  admin: "Sidebar im Admin-Bereich.",
  other: "Einträge ohne zugewiesene Position — werden nirgends angezeigt.",
};
type ManagedScope = (typeof SCOPES)[number];
type ScopeKey = ManagedScope | "other";

type NavItemsClientProps = {
  navItems: DbNavItem[];
  hrefSuggestions: HrefSuggestion[];
  saveNavItem: (formData: FormData) => Promise<{ error: string | null }>;
  toggleNavItemActive: (id: number, isActive: boolean) => Promise<{ error: string | null }>;
  deleteNavItem: (id: number) => Promise<{ error: string | null }>;
  reorderNavItems: (updates: Array<{ id: number; sort_order: number; parent_id: number | null }>) => Promise<{
    error: string | null;
  }>;
};

type EditingItem = Partial<DbNavItem> & { _new?: boolean };
type NavTreeNode = { item: DbNavItem; children: NavTreeNode[] };
type DropPosition = "before" | "inside" | "after";

type DragState = {
  dragId: number;
  scope: ScopeKey;
  overId: number | null;
  position: DropPosition | "root-end" | null;
};

const SCOPE_ORDER: ScopeKey[] = ["landing", "default", "footer_main", "footer", "admin", "other"];

function sortByOrder(a: DbNavItem, b: DbNavItem) {
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  return a.id - b.id;
}

function getPrimaryScope(item: DbNavItem): ScopeKey {
  const scopes = item.scopes ?? [];
  for (const scope of SCOPES) {
    if (scopes.includes(scope)) return scope;
  }
  return "other";
}

function buildTree(items: DbNavItem[]): NavTreeNode[] {
  const map = new Map<number, NavTreeNode>();
  for (const item of items) {
    map.set(item.id, { item, children: [] });
  }

  const roots: NavTreeNode[] = [];
  for (const item of items) {
    const node = map.get(item.id);
    if (!node) continue;
    if (item.parent_id === null) {
      roots.push(node);
      continue;
    }

    const parent = map.get(item.parent_id);
    if (!parent) {
      roots.push(node);
      continue;
    }

    parent.children.push(node);
  }

  const sortNodes = (nodes: NavTreeNode[]) => {
    nodes.sort((a, b) => sortByOrder(a.item, b.item));
    for (const node of nodes) {
      sortNodes(node.children);
    }
  };

  sortNodes(roots);
  return roots;
}

function siblingIdsForParent(items: DbNavItem[], scope: ScopeKey, parentId: number | null): number[] {
  return items
    .filter((item) => getPrimaryScope(item) === scope && (item.parent_id ?? null) === parentId)
    .sort(sortByOrder)
    .map((item) => item.id);
}

function wouldCreateCycle(
  byId: Map<number, DbNavItem>,
  movingId: number,
  nextParentId: number | null,
): boolean {
  let cursor = nextParentId;
  const seen = new Set<number>();

  while (cursor !== null) {
    if (cursor === movingId) return true;
    if (seen.has(cursor)) return true;
    seen.add(cursor);

    const parent = byId.get(cursor);
    cursor = parent?.parent_id ?? null;
  }

  return false;
}

function moveItemWithinScope({
  items,
  scope,
  movingId,
  targetParentId,
  targetIndex,
}: {
  items: DbNavItem[];
  scope: ScopeKey;
  movingId: number;
  targetParentId: number | null;
  targetIndex: number;
}): { items: DbNavItem[]; error?: string } {
  const byId = new Map<number, DbNavItem>();
  for (const item of items) {
    byId.set(item.id, { ...item });
  }

  const moving = byId.get(movingId);
  if (!moving) {
    return { items, error: "Zu verschiebender Eintrag wurde nicht gefunden." };
  }

  if (wouldCreateCycle(byId, movingId, targetParentId)) {
    return {
      items,
      error: "Ungültige Struktur: Ein Eintrag kann nicht in sein eigenes Untermenü verschoben werden.",
    };
  }

  const oldParentId = moving.parent_id ?? null;
  const oldSiblingIds = siblingIdsForParent(Array.from(byId.values()), scope, oldParentId).filter(
    (id) => id !== movingId,
  );

  const newSiblingBase =
    oldParentId === targetParentId
      ? oldSiblingIds
      : siblingIdsForParent(Array.from(byId.values()), scope, targetParentId).filter(
          (id) => id !== movingId,
        );

  const boundedIndex = Math.max(0, Math.min(targetIndex, newSiblingBase.length));
  const newSiblingIds = [...newSiblingBase];
  newSiblingIds.splice(boundedIndex, 0, movingId);

  moving.parent_id = targetParentId;

  const assignSortOrder = (ids: number[]) => {
    ids.forEach((id, index) => {
      const current = byId.get(id);
      if (current) {
        current.sort_order = index;
      }
    });
  };

  if (oldParentId === targetParentId) {
    assignSortOrder(newSiblingIds);
  } else {
    assignSortOrder(oldSiblingIds);
    assignSortOrder(newSiblingIds);
  }

  return {
    items: items.map((item) => byId.get(item.id) ?? item),
  };
}

function collectLayoutUpdates(
  current: DbNavItem[],
  initial: DbNavItem[],
): Array<{ id: number; sort_order: number; parent_id: number | null }> {
  const initialMap = new Map<number, DbNavItem>(initial.map((item) => [item.id, item]));
  const updates: Array<{ id: number; sort_order: number; parent_id: number | null }> = [];

  for (const item of current) {
    const previous = initialMap.get(item.id);
    if (!previous) continue;

    const nextParent = item.parent_id ?? null;
    const prevParent = previous.parent_id ?? null;

    if (item.sort_order !== previous.sort_order || nextParent !== prevParent) {
      updates.push({
        id: item.id,
        sort_order: item.sort_order,
        parent_id: nextParent,
      });
    }
  }

  return updates;
}

function getDepth(itemId: number, byId: Map<number, DbNavItem>): number {
  let depth = 0;
  let cursor = byId.get(itemId)?.parent_id ?? null;
  const seen = new Set<number>();

  while (cursor !== null) {
    if (seen.has(cursor)) break;
    seen.add(cursor);
    depth += 1;
    if (depth >= 8) break;
    cursor = byId.get(cursor)?.parent_id ?? null;
  }

  return depth;
}

function parseSortOrderInput(
  rawValue: FormDataEntryValue | null | undefined,
  fallback = 0,
): number {
  if (typeof rawValue !== "string") return fallback;
  const normalized = rawValue.trim().replace(",", ".");
  if (!normalized) return fallback;
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.trunc(parsed));
}

function ScopeBadge({ scope }: { scope: string }) {
  const colors: Record<string, string> = {
    landing: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
    default: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    footer_main: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    footer: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
    admin: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  };

  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        colors[scope] ?? "bg-secondary text-secondary-foreground",
      )}
    >
      {SCOPE_LABELS[scope] ?? scope}
    </span>
  );
}

function HrefAutocomplete({
  defaultValue,
  suggestions,
}: {
  defaultValue: string;
  suggestions: HrefSuggestion[];
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  const query = value.toLowerCase();
  const filtered = query
    ? suggestions.filter(
        (entry) =>
          entry.href.toLowerCase().includes(query) || entry.label.toLowerCase().includes(query),
      )
    : suggestions;

  const grouped = filtered.reduce<Record<string, HrefSuggestion[]>>((acc, entry) => {
    (acc[entry.group] ??= []).push(entry);
    return acc;
  }, {});

  return (
    <div className="relative">
      <input
        name="href"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          setFocused(true);
          setOpen(true);
        }}
        onBlur={() => {
          setTimeout(() => {
            setFocused(false);
            setOpen(false);
          }, 180);
        }}
        placeholder="/about-me"
        autoComplete="off"
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
      />

      {open && focused && Object.keys(grouped).length > 0 ? (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border bg-popover shadow-lg">
          {Object.entries(grouped).map(([group, entries]) => (
            <div key={group}>
              <div className="sticky top-0 bg-muted px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group}
              </div>
              {entries.map((entry) => (
                <button
                  key={entry.href}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setValue(entry.href);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left text-sm hover:bg-accent"
                >
                  <span className="font-mono text-xs text-primary">{entry.href}</span>
                  <span className="ml-2 truncate text-xs text-muted-foreground">{entry.label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function NavItemForm({
  item,
  allItems,
  hrefSuggestions,
  onSave,
  onCancel,
}: {
  item: EditingItem;
  allItems: DbNavItem[];
  hrefSuggestions: HrefSuggestion[];
  onSave: (formData: FormData) => Promise<{ error: string | null }>;
  onCancel: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedScopes, setSelectedScopes] = useState<string[]>(item.scopes ?? []);
  const [opensNewTab, setOpensNewTab] = useState(item.opens_new_tab ?? false);
  const [isActive, setIsActive] = useState(item.is_active ?? true);
  const [parentId, setParentId] = useState(item.parent_id ? String(item.parent_id) : "");
  // Mega-menu image (controlled so the media picker can write into it).
  const [imageUrl, setImageUrl] = useState(item.image_url ?? "");
  const [imagePickerOpen, setImagePickerOpen] = useState(false);

  const allById = useMemo(() => new Map<number, DbNavItem>(allItems.map((entry) => [entry.id, entry])), [allItems]);

  const possibleParents = useMemo(() => {
    const effectiveScopes = selectedScopes.length > 0 ? selectedScopes : item.scopes ?? [];

    return allItems
      .filter((candidate) => {
        if (candidate.id === item.id) return false;

        if (effectiveScopes.length > 0) {
          const candidateScopes = candidate.scopes ?? [];
          if (!effectiveScopes.some((scope) => candidateScopes.includes(scope))) {
            return false;
          }
        }

        if (item.id && wouldCreateCycle(allById, item.id, candidate.id)) {
          return false;
        }

        return true;
      })
      .sort(sortByOrder);
  }, [allById, allItems, item.id, item.scopes, selectedScopes]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (selectedScopes.length === 0) {
      setError("Bitte mindestens einen Scope auswählen.");
      return;
    }

    const fd = new FormData(event.currentTarget);
    fd.set("scopes", selectedScopes.join(","));
    fd.set("opens_new_tab", String(opensNewTab));
    fd.set("is_active", String(isActive));
    fd.set("parent_id", parentId);
    fd.set("sort_order", String(parseSortOrderInput(fd.get("sort_order"), item.sort_order ?? 0)));

    startTransition(async () => {
      setError(null);
      const result = await onSave(fd);
      if (result.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-base font-semibold">
          {item._new ? "Neues Navigation Item" : `Edit: ${item.label ?? item.key}`}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Pflichtfelder sauber pflegen, dann Struktur per Drag-and-drop im linken Bereich steuern.
        </p>
      </div>

      <input type="hidden" name="id" value={item.id ?? ""} />

      <div className="grid gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Key <span className="text-red-500">*</span>
          </label>
          <input
            name="key"
            defaultValue={item.key ?? ""}
            required
            placeholder="home"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">Keine Leerzeichen. Wird als technischer Identifier verwendet.</p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Label <span className="text-red-500">*</span>
          </label>
          <input
            name="label"
            defaultValue={item.label ?? ""}
            required
            placeholder="Home"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">Deutsch (Basis). Übersetzungen unten — leer = fällt auf Deutsch zurück.</p>
        </div>

        <details open className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            🌐 Übersetzungen (Label) — pro Sprache
          </summary>
          <p className="mt-1 text-xs text-muted-foreground">
            Leer = fällt auf das deutsche Label oben zurück.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {SECONDARY_LOCALES.map((loc) => (
              <div key={loc}>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  {LOCALE_LABELS[loc]} ({loc.toUpperCase()})
                </label>
                <input
                  name={`label_${loc}`}
                  defaultValue={item.labels?.[loc] ?? ""}
                  placeholder={item.label ?? ""}
                  dir={LOCALE_DIR[loc]}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
                />
              </div>
            ))}
          </div>
        </details>

        <details className="rounded-md border border-accent/30 bg-accent/5 px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            🧭 Mega-Menü — Teaser &amp; Bild
          </summary>
          <p className="mt-1 text-xs text-muted-foreground">
            Bei Dropdown-Gruppen: Bild + kurzer Teaser-Text erscheinen als Kachel im
            aufklappenden Mega-Menü. Untereinträge: Teaser = Untertitel unter dem Label.
          </p>

          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Teaser (DE)</label>
              <input
                name="description"
                defaultValue={item.description ?? ""}
                placeholder="z. B. Kurzbeschreibung dieser Seite"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Bild</label>
              <div className="flex gap-2">
                <input
                  name="image_url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/frank/portrait.jpg oder https://…"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setImagePickerOpen(true)}
                  className="shrink-0 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-secondary"
                >
                  Auswählen
                </button>
                {imageUrl ? (
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="shrink-0 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-secondary"
                  >
                    ✕
                  </button>
                ) : null}
              </div>
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt="" className="mt-2 h-24 w-full rounded-md object-cover" />
              ) : null}
            </div>

            <details className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2">
              <summary className="cursor-pointer text-xs font-semibold text-primary">
                🌐 Teaser-Übersetzungen — pro Sprache
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {SECONDARY_LOCALES.map((loc) => (
                  <div key={loc}>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      {LOCALE_LABELS[loc]} ({loc.toUpperCase()})
                    </label>
                    <input
                      name={`description_${loc}`}
                      defaultValue={item.descriptions?.[loc] ?? ""}
                      placeholder={item.description ?? ""}
                      dir={LOCALE_DIR[loc]}
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
                    />
                  </div>
                ))}
              </div>
            </details>
          </div>
        </details>

        <MediaPickerDialog
          open={imagePickerOpen}
          onOpenChange={setImagePickerOpen}
          mode="image"
          onSelect={(publicUrl) => {
            setImageUrl(publicUrl);
            setImagePickerOpen(false);
          }}
        />

        <div>
          <label className="mb-1 block text-sm font-medium">Href</label>
          <HrefAutocomplete defaultValue={item.href ?? ""} suggestions={hrefSuggestions} />
          <p className="mt-1 text-xs text-muted-foreground">Leer lassen für reine Parent-Dropdown Einträge ohne Link.</p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Parent</label>
          <select
            name="parent_id"
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          >
            <option value="">— Top-Level —</option>
            {possibleParents.map((candidate) => {
              const depth = getDepth(candidate.id, allById);
              const prefix = depth > 0 ? `${"· ".repeat(Math.min(depth, 4))}` : "";
              return (
                <option key={candidate.id} value={candidate.id}>
                  {prefix}
                  {candidate.label} ({candidate.key})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Sort Order</label>
          <input
            name="sort_order"
            type="text"
            inputMode="decimal"
            defaultValue={item.sort_order ?? 0}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Ganze Zahl pro Ebene. Werte wie <code>2.1</code> oder <code>2,1</code> werden als <code>2</code> gespeichert.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Badge</label>
          <input
            name="badge"
            defaultValue={item.badge ?? ""}
            placeholder="Neu"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Icon-Name</label>
          <input
            name="icon_name"
            defaultValue={item.icon_name ?? ""}
            placeholder="home"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Menü-Positionen</p>
        <p className="mb-2 text-xs text-muted-foreground">
          Wo dieser Eintrag erscheint. Mehrfachauswahl möglich — derselbe Eintrag kann
          gleichzeitig in Navbar und Footer stehen.
        </p>
        <div className="flex flex-col gap-2">
          {SCOPES.map((scope) => (
            <label key={scope} className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedScopes.includes(scope)}
                onChange={(event) => {
                  setSelectedScopes((prev) => {
                    if (event.target.checked) {
                      if (prev.includes(scope)) return prev;
                      return [...prev, scope];
                    }
                    return prev.filter((entry) => entry !== scope);
                  });
                }}
                className="mt-0.5 h-4 w-4 rounded border-border"
              />
              <span>
                {SCOPE_LABELS[scope]}
                <span className="block text-xs text-muted-foreground">{SCOPE_HINTS[scope]}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="h-4 w-4 rounded border-border"
          />
          Aktiv
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={opensNewTab}
            onChange={(event) => setOpensNewTab(event.target.checked)}
            className="h-4 w-4 rounded border-border"
          />
          Öffnet in neuem Tab
        </label>
      </div>

      {error ? (
        <p className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {pending ? "Speichere..." : "Speichern"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
        >
          Abbrechen
        </button>
      </div>
    </form>
  );
}

export default function NavItemsClient({
  navItems,
  hrefSuggestions,
  saveNavItem,
  toggleNavItemActive,
  deleteNavItem,
  reorderNavItems,
}: NavItemsClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<DbNavItem[]>(navItems);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newItemSeed, setNewItemSeed] = useState<EditingItem | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [layoutDirty, setLayoutDirty] = useState(false);

  // Reset local working state when the server-provided navItems change.
  // Adjusting state during render (React's documented pattern) avoids a
  // cascading effect render. See https://react.dev/reference/react/useState#storing-information-from-previous-renders
  const [prevNavItems, setPrevNavItems] = useState(navItems);
  if (navItems !== prevNavItems) {
    setPrevNavItems(navItems);
    setItems(navItems);
    setDragState(null);
    setLayoutDirty(false);
  }

  // If the item currently being edited no longer exists, stop editing.
  if (editingId !== null && !items.some((item) => item.id === editingId)) {
    setEditingId(null);
  }

  const grouped = useMemo(() => {
    const groups: Record<ScopeKey, DbNavItem[]> = {
      landing: [],
      default: [],
      footer_main: [],
      footer: [],
      admin: [],
      other: [],
    };

    for (const item of items) {
      groups[getPrimaryScope(item)].push(item);
    }

    for (const scope of SCOPE_ORDER) {
      groups[scope].sort(sortByOrder);
    }

    return groups;
  }, [items]);

  const editingItem = useMemo<EditingItem | null>(() => {
    if (newItemSeed) return newItemSeed;
    if (editingId === null) return null;
    const found = items.find((item) => item.id === editingId);
    return found ? { ...found } : null;
  }, [newItemSeed, editingId, items]);

  const layoutUpdates = useMemo(() => collectLayoutUpdates(items, navItems), [items, navItems]);

  function closeEditor() {
    setEditingId(null);
    setNewItemSeed(null);
  }

  function openEditorFor(item: DbNavItem) {
    setNewItemSeed(null);
    setEditingId(item.id);
  }

  function openNewItem(scope?: ScopeKey) {
    setEditingId(null);
    setNewItemSeed({
      _new: true,
      key: "",
      label: "",
      href: null,
      parent_id: null,
      sort_order: 0,
      is_active: true,
      scopes: scope && scope !== "other" ? [scope] : [],
      opens_new_tab: false,
      badge: null,
      icon_name: null,
      description: null,
      descriptions: null,
      image_url: null,
    });
  }

  async function handleSave(formData: FormData): Promise<{ error: string | null }> {
    const result = await saveNavItem(formData);

    if (result.error) {
      setFeedback({ type: "error", message: result.error });
      return result;
    }

    const idRaw = formData.get("id");
    if (idRaw) {
      const id = Number(idRaw);
      setItems((prev) =>
        prev.map((entry) => {
          if (entry.id !== id) return entry;

          const scopesRaw = (formData.get("scopes") as string | null) ?? "";
          const scopes = scopesRaw
            .split(",")
            .map((scope) => scope.trim())
            .filter(Boolean);

          return {
            ...entry,
            key: ((formData.get("key") as string | null) ?? entry.key).trim(),
            label: ((formData.get("label") as string | null) ?? entry.label).trim(),
            href: (((formData.get("href") as string | null) ?? "").trim() || null) as string | null,
            parent_id:
              ((formData.get("parent_id") as string | null) ?? "").trim() === ""
                ? null
                : Number(formData.get("parent_id")),
            sort_order: parseSortOrderInput(formData.get("sort_order"), entry.sort_order),
            scopes,
            is_active: formData.get("is_active") !== "false",
            opens_new_tab: formData.get("opens_new_tab") === "true",
            badge: (((formData.get("badge") as string | null) ?? "").trim() || null) as string | null,
            icon_name:
              (((formData.get("icon_name") as string | null) ?? "").trim() || null) as string | null,
            description:
              (((formData.get("description") as string | null) ?? "").trim() || null) as string | null,
            image_url:
              (((formData.get("image_url") as string | null) ?? "").trim() || null) as string | null,
          };
        }),
      );
    }

    setFeedback({ type: "success", message: "Nav item gespeichert." });
    closeEditor();
    router.refresh();
    return result;
  }

  function handleToggle(item: DbNavItem) {
    startTransition(async () => {
      const result = await toggleNavItemActive(item.id, !item.is_active);
      if (result.error) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, is_active: !entry.is_active } : entry,
        ),
      );
      setFeedback({
        type: "success",
        message: `Item "${item.label}" ${item.is_active ? "deaktiviert" : "aktiviert"}.`,
      });
      router.refresh();
    });
  }

  function handleDelete(item: DbNavItem) {
    if (!confirm(`Nav item "${item.label}" (${item.key}) löschen?`)) return;

    startTransition(async () => {
      const result = await deleteNavItem(item.id);
      if (result.error) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      if (editingId === item.id) {
        setEditingId(null);
      }

      setFeedback({ type: "success", message: `Item "${item.label}" gelöscht.` });
      router.refresh();
    });
  }

  function persistLayout(
    nextItems: DbNavItem[],
    mode: "manual" | "auto",
  ) {
    if (pending) return;

    const updates = collectLayoutUpdates(nextItems, navItems);
    if (updates.length === 0) {
      setLayoutDirty(false);
      return;
    }

    startTransition(async () => {
      const result = await reorderNavItems(updates);
      if (result.error) {
        setLayoutDirty(true);
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setLayoutDirty(false);
      setFeedback({
        type: "success",
        message: mode === "auto" ? "Layout automatisch gespeichert." : "Navigation-Struktur gespeichert.",
      });
      router.refresh();
    });
  }

  function applyMove(targetParentId: number | null, targetIndex: number, scope: ScopeKey) {
    if (!dragState || dragState.scope !== scope) return;

    const movingId = dragState.dragId;
    const result = moveItemWithinScope({
      items,
      scope,
      movingId,
      targetParentId,
      targetIndex,
    });

    setDragState(null);

    if (result.error) {
      setFeedback({ type: "error", message: result.error });
      return;
    }

    setLayoutDirty(true);
    setItems(result.items);
    persistLayout(result.items, "auto");
  }

  function handleDropOnItem(targetItem: DbNavItem, scope: ScopeKey) {
    if (!dragState || dragState.scope !== scope || dragState.dragId === targetItem.id) {
      setDragState(null);
      return;
    }

    const position = dragState.overId === targetItem.id ? dragState.position : null;
    if (!position || position === "root-end") {
      setDragState(null);
      return;
    }

    const movingId = dragState.dragId;

    if (position === "inside") {
      const siblingIds = siblingIdsForParent(items, scope, targetItem.id).filter((id) => id !== movingId);
      applyMove(targetItem.id, siblingIds.length, scope);
      return;
    }

    const parentId = targetItem.parent_id ?? null;
    const siblingIds = siblingIdsForParent(items, scope, parentId).filter((id) => id !== movingId);
    const overIndex = siblingIds.indexOf(targetItem.id);

    if (overIndex === -1) {
      setDragState(null);
      return;
    }

    const nextIndex = position === "before" ? overIndex : overIndex + 1;
    applyMove(parentId, nextIndex, scope);
  }

  function handleDropToRootEnd(scope: ScopeKey) {
    if (!dragState || dragState.scope !== scope) {
      setDragState(null);
      return;
    }

    const movingId = dragState.dragId;
    const rootIds = siblingIdsForParent(items, scope, null).filter((id) => id !== movingId);
    applyMove(null, rootIds.length, scope);
  }

  function handleResetLayout() {
    setItems(navItems);
    setDragState(null);
    setLayoutDirty(false);
  }

  function handleSaveLayout() {
    if (!layoutDirty || pending) return;
    persistLayout(items, "manual");
  }

  return (
    <>
      {feedback ? (
        <div
          className={cn(
            "mt-4 rounded-md border px-3 py-2 text-sm",
            feedback.type === "success"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300",
          )}
        >
          {feedback.message}
        </div>
      ) : null}

      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Sortier-Editor</p>
            <p className="text-xs text-muted-foreground">
              Ziehe Einträge per Griff links. Drop oben/unten = Reihenfolge, Drop mittig = Child.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openNewItem()}
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
            >
              <Plus className="h-4 w-4" />
              Eintrag hinzufügen
            </button>

            <button
              type="button"
              onClick={handleResetLayout}
              disabled={!layoutDirty || pending}
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Entwurf verwerfen
            </button>

            <button
              type="button"
              onClick={handleSaveLayout}
              disabled={!layoutDirty || pending || layoutUpdates.length === 0}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {pending ? "Speichert …" : "Layout speichern"}
            </button>
          </div>
        </div>

        {layoutDirty ? (
          <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            Layout-Änderungen sind lokal und noch nicht gespeichert.
          </p>
        ) : null}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
        <div className="space-y-5">
          {SCOPE_ORDER.map((scope) => {
            const scopeItems = grouped[scope];
            if (scope === "other" && scopeItems.length === 0) return null;

            const tree = buildTree(scopeItems);

            return (
              <section key={scope} className="rounded-md border border-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">
                    {SCOPE_LABELS[scope]} <span className="text-muted-foreground">({scopeItems.length})</span>
                  </h2>

                  <button
                    type="button"
                    onClick={() => openNewItem(scope)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Hinzufügen
                  </button>
                </div>

                {tree.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">Keine Einträge in diesem Scope.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {tree.map((root, rootIndex) => {
                      const renderNode = (
                        node: NavTreeNode,
                        depth: number,
                        positionLabel: string,
                      ): React.ReactNode => {
                        const item = node.item;
                        const isSelected = editingId === item.id;
                        const isDragging = dragState?.dragId === item.id;
                        const isDropTarget = dragState?.scope === scope && dragState.overId === item.id;
                        const dropPosition = isDropTarget ? dragState?.position : null;

                        return (
                          <div key={item.id} className="space-y-1">
                            <div
                              draggable={!pending}
                              onDragStart={(event) => {
                                if (pending) {
                                  event.preventDefault();
                                  return;
                                }
                                event.dataTransfer.effectAllowed = "move";
                                event.dataTransfer.setData("text/plain", String(item.id));
                                setDragState({
                                  dragId: item.id,
                                  scope,
                                  overId: item.id,
                                  position: "inside",
                                });
                              }}
                              onDragEnd={() => setDragState(null)}
                              onDragOver={(event) => {
                                if (!dragState || dragState.scope !== scope || dragState.dragId === item.id) return;
                                event.preventDefault();

                                const rect = event.currentTarget.getBoundingClientRect();
                                const offset = event.clientY - rect.top;
                                const zoneTop = rect.height * 0.3;
                                const zoneBottom = rect.height * 0.7;

                                let nextPosition: DropPosition = "inside";
                                if (offset < zoneTop) nextPosition = "before";
                                else if (offset > zoneBottom) nextPosition = "after";

                                setDragState((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        overId: item.id,
                                        position: nextPosition,
                                      }
                                    : prev,
                                );
                              }}
                              onDrop={(event) => {
                                event.preventDefault();
                                handleDropOnItem(item, scope);
                              }}
                              className={cn(
                                "rounded-md border border-border/70 bg-background/40 transition",
                                isSelected ? "border-primary/60 bg-primary/5" : "",
                                isDragging ? "opacity-60" : "",
                                dropPosition === "inside" ? "ring-2 ring-primary/60" : "",
                                dropPosition === "before" ? "border-t-2 border-t-primary" : "",
                                dropPosition === "after" ? "border-b-2 border-b-primary" : "",
                              )}
                              style={{ paddingLeft: `${12 + Math.min(depth, 8) * 18}px` }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                      {positionLabel}
                                    </span>
                                    <p className="truncate text-sm font-medium">{item.label}</p>
                                    {item.parent_id ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                                        <CornerDownRight className="h-3 w-3" />
                                        Child
                                      </span>
                                    ) : null}
                                  </div>

                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                    <span className="font-mono">{item.key}</span>
                                    <span>•</span>
                                    <span className="font-mono">{item.href ?? "—"}</span>
                                    {(item.scopes ?? []).slice(0, 3).map((entry) => (
                                      <ScopeBadge key={`${item.id}-${entry}`} scope={entry} />
                                    ))}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() => handleToggle(item)}
                                    className={cn(
                                      "rounded-full px-2 py-0.5 text-xs font-medium transition",
                                      item.is_active
                                        ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                                    )}
                                  >
                                    {item.is_active ? "aktiv" : "inaktiv"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditorFor(item)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border hover:bg-accent"
                                    title="Bearbeiten"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>

                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() => handleDelete(item)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-500/40 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                                    title="Löschen"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>

                            {node.children.length > 0 ? (
                              <div className="ml-5 border-l border-border/60 pl-2">
                                {node.children.map((child, childIndex) =>
                                  renderNode(child, depth + 1, `${positionLabel}.${childIndex + 1}`),
                                )}
                              </div>
                            ) : null}
                          </div>
                        );
                      };

                      return renderNode(root, 0, `${rootIndex + 1}`);
                    })}
                  </div>
                )}

                <div
                  onDragOver={(event) => {
                    if (!dragState || dragState.scope !== scope) return;
                    event.preventDefault();
                    setDragState((prev) =>
                      prev
                        ? {
                            ...prev,
                            overId: null,
                            position: "root-end",
                          }
                        : prev,
                    );
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleDropToRootEnd(scope);
                  }}
                  className={cn(
                    "mt-3 rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground",
                    dragState?.scope === scope && dragState.position === "root-end"
                      ? "border-primary bg-primary/5 text-primary"
                      : "",
                  )}
                >
                  Hier droppen, um als letztes Top-Level Item einzusortieren.
                </div>
              </section>
            );
          })}
        </div>

        <aside className="self-start rounded-md border border-border bg-card p-5 xl:sticky xl:top-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Bearbeiten-Modus</h2>
            {editingItem ? (
              <button
                type="button"
                onClick={closeEditor}
                className="rounded-md border border-border px-2.5 py-1 text-xs hover:bg-accent"
              >
                Schließen
              </button>
            ) : null}
          </div>

          {editingItem ? (
            <div className="mt-4">
              <NavItemForm
                key={editingItem._new ? "new-nav-item" : `edit-${editingItem.id}`}
                item={editingItem}
                allItems={items}
                hrefSuggestions={hrefSuggestions}
                onSave={handleSave}
                onCancel={closeEditor}
              />
            </div>
          ) : (
            <div className="mt-4 rounded-md border border-border/70 bg-background/40 p-4 text-sm text-muted-foreground">
              Wähle links ein bestehendes Item über <span className="font-medium">Bearbeiten</span> oder erstelle ein neues
              Item über <span className="font-medium">Eintrag hinzufügen</span>.
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
