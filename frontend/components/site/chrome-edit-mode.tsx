"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  listChromeNav,
  saveChromeNav,
  type ChromeNavRow,
  type ChromeNavUpdate,
} from "@/lib/admin/chrome-nav-actions";
import {
  GripVertical, Eye, EyeOff, X, Loader2, CheckCircle2, ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// ---------------------------------------------------------------------------
// Navbar-/Footer-Live-Edit (Admin-Bar, ?editmode=nav|footer):
// Drawer rechts mit Drag&Drop-Reihenfolge, Label-/Link-Feldern und
// Sichtbarkeits-Schalter. Header/Footer der echten Seite bleiben sichtbar —
// nach dem Speichern aktualisiert router.refresh() sie live.
// ---------------------------------------------------------------------------

type Mode = "nav" | "footer";

type Lists = {
  navbar: ChromeNavRow[];
  footerMain: ChromeNavRow[];
  footerLegal: ChromeNavRow[];
};

/** Baum → flache Update-Liste; sort_order = Index innerhalb der Geschwister. */
function flatten(rows: ChromeNavRow[]): ChromeNavUpdate[] {
  const out: ChromeNavUpdate[] = [];
  rows.forEach((r, i) => {
    out.push({ id: r.id, label: r.label, href: r.href, is_active: r.is_active, sort_order: i });
    (r.children ?? []).forEach((c, j) => {
      out.push({ id: c.id, label: c.label, href: c.href, is_active: c.is_active, sort_order: j });
      // Nur 2 Ebenen — tiefere Verschachtelung hat die Nav nicht
    });
  });
  return out;
}

export default function ChromeEditMode({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const router = useRouter();
  const [lists, setLists] = useState<Lists | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listChromeNav().then((d) => {
      if (!alive) return;
      if (d) setLists(d);
      else setLoadError(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Passenden Seitenbereich ins Bild holen
  useEffect(() => {
    if (mode === "footer") {
      document.querySelector("footer")?.scrollIntoView({ behavior: "smooth", block: "end" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [mode]);

  function updateList(listKey: keyof Lists, next: ChromeNavRow[]) {
    setLists((prev) => (prev ? { ...prev, [listKey]: next } : prev));
    setSavedOk(false);
    setErrorMsg(null);
  }

  function handleSave() {
    if (!lists) return;
    setSaving(true);
    setErrorMsg(null);
    const updates =
      mode === "nav"
        ? flatten(lists.navbar)
        : [...flatten(lists.footerMain), ...flatten(lists.footerLegal)];
    void saveChromeNav(updates).then((r) => {
      setSaving(false);
      if (r.error) {
        setErrorMsg(r.error);
      } else {
        setSavedOk(true);
        router.refresh();
        setTimeout(() => setSavedOk(false), 3000);
      }
    });
  }

  return (
    <div className="fixed bottom-0 right-0 top-9 z-[210] flex w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Live bearbeiten
          </p>
          <p className="text-sm font-semibold">
            {mode === "nav" ? "Navigation (Header)" : "Footer"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedOk ? (
            <span className="flex items-center gap-1 text-xs text-green-500">
              <CheckCircle2 className="h-3.5 w-3.5" /> Gespeichert
            </span>
          ) : null}
          {errorMsg ? <span className="text-xs text-destructive">{errorMsg}</span> : null}
          <Button size="sm" onClick={handleSave} disabled={saving || !lists}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Speichern"}
          </Button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border p-1.5 hover:bg-accent"
            aria-label="Schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        {loadError ? (
          <p className="text-sm text-destructive">
            Daten konnten nicht geladen werden (Rechte?).
          </p>
        ) : !lists ? (
          <p className="text-sm text-muted-foreground">Lade Navigation…</p>
        ) : mode === "nav" ? (
          <NavList
            title="Menüpunkte"
            hint="Reihenfolge per Drag & Drop · Auge = ein-/ausblenden · Änderungen erscheinen nach dem Speichern sofort im Header."
            rows={lists.navbar}
            onChange={(next) => updateList("navbar", next)}
          />
        ) : (
          <>
            <NavList
              title="Footer-Menü (Spalten)"
              hint="Wird gezeigt, wenn der Footer sein eigenes Menü nutzt."
              rows={lists.footerMain}
              onChange={(next) => updateList("footerMain", next)}
            />
            <NavList
              title="Rechtliches / untere Linkzeile"
              rows={lists.footerLegal}
              onChange={(next) => updateList("footerLegal", next)}
            />
          </>
        )}

        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          Scopes, Mega-Menü-Inhalte und Übersetzungen:{" "}
          <Link href="/admin/navigation" className="underline underline-offset-4">
            Navigation-Verwaltung <ExternalLink className="inline h-3 w-3" />
          </Link>
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sortierbare Liste (2 Ebenen)
// ---------------------------------------------------------------------------

function NavList({
  title,
  hint,
  rows,
  onChange,
}: {
  title: string;
  hint?: string;
  rows: ChromeNavRow[];
  onChange: (rows: ChromeNavRow[]) => void;
}) {
  const dragIdx = useRef<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  function move(from: number, to: number) {
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }

  function patchRow(idx: number, patch: Partial<ChromeNavRow>) {
    onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function patchChild(idx: number, childIdx: number, patch: Partial<ChromeNavRow>) {
    onChange(
      rows.map((r, i) =>
        i === idx
          ? { ...r, children: (r.children ?? []).map((c, j) => (j === childIdx ? { ...c, ...patch } : c)) }
          : r,
      ),
    );
  }

  function moveChild(idx: number, from: number, to: number) {
    onChange(
      rows.map((r, i) => {
        if (i !== idx) return r;
        const kids = [...(r.children ?? [])];
        const [moved] = kids.splice(from, 1);
        kids.splice(to, 0, moved);
        return { ...r, children: kids };
      }),
    );
  }

  return (
    <div>
      <p className="text-sm font-semibold">{title}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
      <div className="mt-3 flex flex-col gap-1.5">
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">Keine Einträge.</p>
        ) : (
          rows.map((row, idx) => (
            <div key={row.id}>
              <div
                draggable
                onDragStart={() => {
                  dragIdx.current = idx;
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragIdx.current !== null && dragIdx.current !== idx) setOverIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx.current !== null && dragIdx.current !== idx) move(dragIdx.current, idx);
                  dragIdx.current = null;
                  setOverIdx(null);
                }}
                onDragEnd={() => {
                  dragIdx.current = null;
                  setOverIdx(null);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5",
                  overIdx === idx ? "border-primary/60 bg-primary/5" : "border-border/60",
                  !row.is_active && "opacity-50",
                )}
              >
                <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground/40" />
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => patchRow(idx, { label: e.target.value })}
                  className="h-7 w-0 flex-1 rounded border border-input bg-background px-2 text-xs outline-hidden focus:border-primary"
                  placeholder="Label"
                />
                <input
                  type="text"
                  value={row.href}
                  onChange={(e) => patchRow(idx, { href: e.target.value })}
                  className="h-7 w-28 rounded border border-input bg-background px-2 font-mono text-[11px] outline-hidden focus:border-primary"
                  placeholder="/link"
                />
                <button
                  type="button"
                  title={row.is_active ? "Ausblenden" : "Einblenden"}
                  onClick={() => patchRow(idx, { is_active: !row.is_active })}
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                    row.is_active
                      ? "bg-primary/10 text-primary hover:bg-primary/20"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  {row.is_active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              </div>

              {(row.children ?? []).length > 0 ? (
                <div className="ml-6 mt-1 flex flex-col gap-1">
                  {(row.children ?? []).map((child, cIdx) => (
                    <div
                      key={child.id}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border border-border/40 bg-card px-2 py-1",
                        !child.is_active && "opacity-50",
                      )}
                    >
                      <div className="flex shrink-0 flex-col">
                        <button
                          type="button"
                          disabled={cIdx === 0}
                          onClick={() => moveChild(idx, cIdx, cIdx - 1)}
                          className="text-[10px] leading-none text-muted-foreground disabled:opacity-30"
                          aria-label="Nach oben"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={cIdx === (row.children ?? []).length - 1}
                          onClick={() => moveChild(idx, cIdx, cIdx + 1)}
                          className="text-[10px] leading-none text-muted-foreground disabled:opacity-30"
                          aria-label="Nach unten"
                        >
                          ▼
                        </button>
                      </div>
                      <input
                        type="text"
                        value={child.label}
                        onChange={(e) => patchChild(idx, cIdx, { label: e.target.value })}
                        className="h-6 w-0 flex-1 rounded border border-input bg-background px-2 text-xs outline-hidden focus:border-primary"
                      />
                      <input
                        type="text"
                        value={child.href}
                        onChange={(e) => patchChild(idx, cIdx, { href: e.target.value })}
                        className="h-6 w-24 rounded border border-input bg-background px-2 font-mono text-[10px] outline-hidden focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => patchChild(idx, cIdx, { is_active: !child.is_active })}
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded",
                          child.is_active
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {child.is_active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
