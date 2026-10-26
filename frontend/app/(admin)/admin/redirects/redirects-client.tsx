"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { REDIRECT_STATUS_CODES } from "@/lib/redirects/status-codes";
import {
  deleteRedirectAction,
  saveRedirectAction,
  toggleRedirectAction,
} from "@/lib/redirects/actions";
import type { RedirectRow } from "@/lib/redirects/repository";
import { cn } from "@/lib/utils";
import { AlertTriangle, ArrowRight, Pencil, Power, Signpost, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const EMPTY = {
  source: "",
  destination: "",
  statusCode: 301,
  isActive: true,
  note: "",
};

const STATUS_LABELS: Record<number, string> = {
  301: "301 — dauerhaft",
  302: "302 — temporär",
  307: "307 — temporär (Methode bleibt)",
  308: "308 — dauerhaft (Methode bleibt)",
};

export default function RedirectsClient({ rows }: { rows: RedirectRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  function run(fn: () => Promise<{ error: string | null }>, onSuccess?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.error) {
        setError(res.error);
        return;
      }
      onSuccess?.();
      router.refresh();
    });
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    run(
      () => saveRedirectAction(editId, form),
      () => {
        setForm(EMPTY);
        setEditId(null);
      },
    );
  }

  function startEdit(row: RedirectRow) {
    setError(null);
    setEditId(row.id);
    setForm({
      source: row.source,
      destination: row.destination,
      statusCode: row.statusCode,
      isActive: row.isActive,
      note: row.note ?? "",
    });
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button className="ml-auto" onClick={() => setError(null)} aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={save}
        className="space-y-4 rounded-md border border-border bg-card p-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="source">Quelle (alter Pfad)</Label>
            <Input
              id="source"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              placeholder="/alte-seite"
              required
            />
            <p className="text-xs text-muted-foreground">
              Nur der Pfad, mit führendem /. Wird klein geschrieben und ohne
              abschließenden Slash gespeichert.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="destination">Ziel</Label>
            <Input
              id="destination"
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              placeholder="/neue-seite oder https://example.com/neu"
              required
            />
            <p className="text-xs text-muted-foreground">
              Pfad oder vollständige http(s)-URL. Query-Parameter des Aufrufs
              werden angehängt.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="statusCode">Statuscode</Label>
            <select
              id="statusCode"
              value={form.statusCode}
              onChange={(e) => setForm({ ...form, statusCode: Number(e.target.value) })}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
            >
              {REDIRECT_STATUS_CODES.map((code) => (
                <option key={code} value={code}>
                  {STATUS_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note">Notiz (optional)</Label>
            <Input
              id="note"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="z. B. Slug-Umbenennung 07/2026"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch
              id="isActive"
              checked={form.isActive}
              onCheckedChange={(v) => setForm({ ...form, isActive: v })}
            />
            <Label htmlFor="isActive">Aktiv</Label>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {editId !== null && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditId(null);
                  setForm(EMPTY);
                }}
              >
                Abbrechen
              </Button>
            )}
            <Button type="submit" disabled={isPending}>
              {editId === null ? "Weiterleitung anlegen" : "Änderungen speichern"}
            </Button>
          </div>
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card/50 p-12 text-center">
          <Signpost className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            Noch keine Weiterleitungen. Lege eine an, bevor du einen Slug änderst.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-border bg-card p-4"
            >
              <div className="min-w-[220px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-foreground">
                    {row.source}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-mono text-sm text-muted-foreground">
                    {row.destination}
                  </span>
                  <Badge variant="outline" className="font-normal">
                    {row.statusCode}
                  </Badge>
                  {!row.isActive && <Badge variant="secondary">Inaktiv</Badge>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span>{row.hitCount} Aufrufe</span>
                  {row.lastHitAt && (
                    <span>
                      · zuletzt {new Date(row.lastHitAt).toLocaleString("de-DE")}
                    </span>
                  )}
                  {row.note && <span>· {row.note}</span>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => run(() => toggleRedirectAction(row.id, !row.isActive))}
                  disabled={isPending}
                  title={row.isActive ? "Deaktivieren" : "Aktivieren"}
                >
                  <Power className={cn("h-3.5 w-3.5", row.isActive && "text-green-500")} />
                </Button>
                <Button variant="outline" size="sm" onClick={() => startEdit(row)}>
                  <Pencil className="mr-1 h-3.5 w-3.5" /> Bearbeiten
                </Button>
                {deleteId === row.id ? (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        run(
                          () => deleteRedirectAction(row.id),
                          () => setDeleteId(null),
                        )
                      }
                    >
                      Löschen
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteId(null)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(row.id)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
