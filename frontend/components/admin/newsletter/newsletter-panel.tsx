"use client";

import { useCallback, useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

// ─── Types ────────────────────────────────────────────────────────────────────

type Subscriber = {
  id: number;
  email: string;
  name: string | null;
  categories: string[];
  status: "active" | "unsubscribed" | "bounced";
  source: string | null;
  subscribed_at: string;
  created_at: string;
};

type Category = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
};

type Campaign = {
  id: number;
  title: string;
  subject: string;
  preview_text: string | null;
  body_html: string;
  body_text: string | null;
  categories: string[];
  status: "draft" | "scheduled" | "sending" | "sent" | "cancelled";
  sent_at: string | null;
  sent_count: number;
  created_at: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusBadge(status: Subscriber["status"]) {
  const map: Record<Subscriber["status"], string> = {
    active: "bg-green-100 text-green-800",
    unsubscribed: "bg-gray-100 text-gray-600",
    bounced: "bg-red-100 text-red-800",
  };
  const labels: Record<Subscriber["status"], string> = {
    active: "Aktiv",
    unsubscribed: "Abgemeldet",
    bounced: "Bounced",
  };
  return <Badge className={map[status]}>{labels[status]}</Badge>;
}

function campaignStatusBadge(status: Campaign["status"]) {
  const map: Record<Campaign["status"], string> = {
    draft: "bg-gray-100 text-gray-600",
    scheduled: "bg-blue-100 text-blue-800",
    sending: "bg-yellow-100 text-yellow-800",
    sent: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };
  const labels: Record<Campaign["status"], string> = {
    draft: "Entwurf",
    scheduled: "Geplant",
    sending: "Wird gesendet",
    sent: "Gesendet",
    cancelled: "Abgebrochen",
  };
  return <Badge className={map[status]}>{labels[status]}</Badge>;
}

function formatDate(dt: string | null) {
  if (!dt) return "—";
  return new Date(dt).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Subscribers Tab ─────────────────────────────────────────────────────────

function SubscribersTab() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [counts, setCounts] = useState({ total: 0, active: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/admin/newsletter/subscribers?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Fehler");
      setSubscribers(data.subscribers ?? []);
      setCounts(data.counts ?? { total: 0, active: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (statusFilter) params.set("status", statusFilter);
        const res = await fetch(`/api/admin/newsletter/subscribers?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Fehler");
        if (!cancelled) {
          setSubscribers(data.subscribers ?? []);
          setCounts(data.counts ?? { total: 0, active: 0 });
        }
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Fehler beim Laden");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [search, statusFilter]);

  async function handleUnsubscribe(id: number) {
    await fetch(`/api/admin/newsletter/subscribers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "unsubscribed" }),
    });
    load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Abonnent wirklich löschen?")) return;
    await fetch(`/api/admin/newsletter/subscribers/${id}`, { method: "DELETE" });
    load();
  }

  function exportCsv() {
    const headers = ["ID", "E-Mail", "Name", "Status", "Kategorien", "Quelle", "Angemeldet am"];
    const rows = subscribers.map((s) => [
      s.id,
      s.email,
      s.name ?? "",
      s.status,
      s.categories.join(";"),
      s.source ?? "",
      s.subscribed_at,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "newsletter-abonnenten.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          <Badge variant="outline">Gesamt: {counts.total}</Badge>
          <Badge variant="outline" className="border-green-300 text-green-700">
            Aktiv: {counts.active}
          </Badge>
        </div>
        <div className="flex flex-1 gap-2">
          <Input
            placeholder="Suche nach E-Mail oder Name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Alle Status</option>
            <option value="active">Aktiv</option>
            <option value="unsubscribed">Abgemeldet</option>
            <option value="bounced">Bounced</option>
          </select>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv}>
          CSV Export
        </Button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Lade Abonnenten...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>E-Mail</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Kategorien</TableHead>
                <TableHead>Quelle</TableHead>
                <TableHead>Angemeldet</TableHead>
                <TableHead>Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscribers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Keine Abonnenten gefunden.
                  </TableCell>
                </TableRow>
              )}
              {subscribers.map((sub) => (
                <TableRow key={sub.id}>
                  <TableCell className="font-mono text-sm">{sub.email}</TableCell>
                  <TableCell>{sub.name ?? "—"}</TableCell>
                  <TableCell>{statusBadge(sub.status)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {sub.categories.length === 0
                        ? <span className="text-xs text-muted-foreground">Alle</span>
                        : sub.categories.map((cat) => (
                            <Badge key={cat} variant="secondary" className="text-xs">
                              {cat}
                            </Badge>
                          ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{sub.source ?? "—"}</TableCell>
                  <TableCell className="text-sm">{formatDate(sub.subscribed_at)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {sub.status === "active" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUnsubscribe(sub.id)}
                        >
                          Abmelden
                        </Button>
                      )}
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(sub.id)}
                      >
                        Löschen
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

// ─── Categories Tab ───────────────────────────────────────────────────────────

type EditingCategory = Partial<Category> & { _isNew?: boolean };

function CategoriesTab() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditingCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/newsletter/categories");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Fehler");
      setCategories(data.categories ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/admin/newsletter/categories");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Fehler");
        if (!cancelled) setCategories(data.categories ?? []);
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Fehler beim Laden");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing._isNew) {
        await fetch("/api/admin/newsletter/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editing),
        });
      } else {
        await fetch(`/api/admin/newsletter/categories/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editing.name,
            description: editing.description,
            is_active: editing.is_active,
            sort_order: editing.sort_order,
          }),
        });
      }
      setEditing(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Kategorie wirklich löschen?")) return;
    await fetch(`/api/admin/newsletter/categories/${id}`, { method: "DELETE" });
    load();
  }

  async function handleToggleActive(cat: Category) {
    await fetch(`/api/admin/newsletter/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !cat.is_active }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => setEditing({ _isNew: true, is_active: true, sort_order: 0 })}
        >
          Neue Kategorie
        </Button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Lade Kategorien...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Beschreibung</TableHead>
                <TableHead>Reihenfolge</TableHead>
                <TableHead>Aktiv</TableHead>
                <TableHead>Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Keine Kategorien.
                  </TableCell>
                </TableRow>
              )}
              {categories.map((cat) => (
                <TableRow key={cat.id}>
                  <TableCell className="font-mono text-sm">{cat.key}</TableCell>
                  <TableCell>{cat.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {cat.description ?? "—"}
                  </TableCell>
                  <TableCell>{cat.sort_order}</TableCell>
                  <TableCell>
                    <Switch
                      checked={cat.is_active}
                      onCheckedChange={() => handleToggleActive(cat)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditing({ ...cat })}
                      >
                        Bearbeiten
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(cat.id)}
                      >
                        Löschen
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing?._isNew ? "Neue Kategorie" : "Kategorie bearbeiten"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              {editing._isNew && (
                <div className="space-y-1">
                  <Label>Key (eindeutig, keine Leerzeichen)</Label>
                  <Input
                    value={editing.key ?? ""}
                    onChange={(e) => setEditing({ ...editing, key: e.target.value })}
                    placeholder="z.B. events"
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label>Name</Label>
                <Input
                  value={editing.name ?? ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Beschreibung</Label>
                <Input
                  value={editing.description ?? ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Reihenfolge</Label>
                <Input
                  type="number"
                  value={editing.sort_order ?? 0}
                  onChange={(e) =>
                    setEditing({ ...editing, sort_order: Number(e.target.value) })
                  }
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editing.is_active ?? true}
                  onCheckedChange={(v) => setEditing({ ...editing, is_active: v })}
                />
                <Label>Aktiv</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Abbrechen
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Speichere..." : "Speichern"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Campaigns Tab ────────────────────────────────────────────────────────────

type CampaignFormData = {
  title: string;
  subject: string;
  preview_text: string;
  body_html: string;
  body_text: string;
  categories: string[];
};

const emptyCampaignForm: CampaignFormData = {
  title: "",
  subject: "",
  preview_text: "",
  body_html: "",
  body_text: "",
  categories: [],
};

function CampaignsTab() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CampaignFormData>(emptyCampaignForm);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState<number | null>(null);
  const [sendResult, setSendResult] = useState<{ id: number; sentCount: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [camRes, catRes] = await Promise.all([
        fetch("/api/admin/newsletter/campaigns"),
        fetch("/api/admin/newsletter/categories"),
      ]);
      const [camData, catData] = await Promise.all([camRes.json(), catRes.json()]);
      if (!camRes.ok) throw new Error(camData.error ?? "Fehler beim Laden der Kampagnen");
      setCampaigns(camData.campaigns ?? []);
      setCategories(catData.categories ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const [camRes, catRes] = await Promise.all([
          fetch("/api/admin/newsletter/campaigns"),
          fetch("/api/admin/newsletter/categories"),
        ]);
        const [camData, catData] = await Promise.all([
          camRes.json(),
          catRes.json(),
        ]);
        if (!camRes.ok)
          throw new Error(camData.error ?? "Fehler beim Laden der Kampagnen");
        if (!cancelled) {
          setCampaigns(camData.campaigns ?? []);
          setCategories(catData.categories ?? []);
        }
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Fehler beim Laden");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function openNewDialog() {
    setEditingId(null);
    setForm(emptyCampaignForm);
    setDialogOpen(true);
  }

  function openEditDialog(campaign: Campaign) {
    setEditingId(campaign.id);
    setForm({
      title: campaign.title,
      subject: campaign.subject,
      preview_text: campaign.preview_text ?? "",
      body_html: campaign.body_html,
      body_text: campaign.body_text ?? "",
      categories: campaign.categories,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        ...form,
        preview_text: form.preview_text || null,
        body_text: form.body_text || null,
      };
      if (editingId) {
        await fetch(`/api/admin/newsletter/campaigns/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/admin/newsletter/campaigns", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setDialogOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Kampagne wirklich löschen?")) return;
    await fetch(`/api/admin/newsletter/campaigns/${id}`, { method: "DELETE" });
    load();
  }

  async function handleSend(campaign: Campaign) {
    if (!confirm(`Kampagne "${campaign.title}" jetzt an alle Abonnenten senden?`)) return;
    setSending(campaign.id);
    setSendResult(null);
    try {
      const res = await fetch(`/api/admin/newsletter/campaigns/${campaign.id}/send`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSendResult({ id: campaign.id, sentCount: data.sentCount });
      } else {
        alert(`Fehler: ${data.error ?? "Unbekannter Fehler"}`);
      }
      load();
    } finally {
      setSending(null);
    }
  }

  function toggleCategory(key: string) {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(key)
        ? prev.categories.filter((c) => c !== key)
        : [...prev.categories, key],
    }));
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNewDialog}>Neue Kampagne</Button>
      </div>

      {sendResult && (
        <div className="rounded-md border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-800">
          Kampagne erfolgreich gesendet — {sendResult.sentCount} E-Mails verschickt.
        </div>
      )}

      {loading && <p className="text-sm text-muted-foreground">Lade Kampagnen...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Betreff</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Gesendet</TableHead>
                <TableHead>Erstellt</TableHead>
                <TableHead>Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Keine Kampagnen vorhanden.
                  </TableCell>
                </TableRow>
              )}
              {campaigns.map((cam) => (
                <TableRow key={cam.id}>
                  <TableCell className="font-medium">{cam.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{cam.subject}</TableCell>
                  <TableCell>{campaignStatusBadge(cam.status)}</TableCell>
                  <TableCell className="text-sm">
                    {cam.status === "sent"
                      ? `${cam.sent_count} (${formatDate(cam.sent_at)})`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-sm">{formatDate(cam.created_at)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {cam.status === "draft" && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(cam)}
                          >
                            Bearbeiten
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleSend(cam)}
                            disabled={sending === cam.id}
                          >
                            {sending === cam.id ? "Sende..." : "Senden"}
                          </Button>
                        </>
                      )}
                      {cam.status !== "draft" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(cam)}
                        >
                          Anzeigen
                        </Button>
                      )}
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(cam.id)}
                      >
                        Löschen
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) setDialogOpen(false); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Kampagne bearbeiten" : "Neue Kampagne"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="space-y-1">
              <Label>Titel (intern)</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="z.B. Juni-Newsletter 2026"
              />
            </div>
            <div className="space-y-1">
              <Label>Betreff</Label>
              <Input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="E-Mail-Betreff"
              />
            </div>
            <div className="space-y-1">
              <Label>Vorschautext (optional)</Label>
              <Input
                value={form.preview_text}
                onChange={(e) => setForm({ ...form, preview_text: e.target.value })}
                placeholder="Kurze Vorschau in E-Mail-Clients"
              />
            </div>
            <div className="space-y-1">
              <Label>HTML-Inhalt</Label>
              <Textarea
                value={form.body_html}
                onChange={(e) => setForm({ ...form, body_html: e.target.value })}
                placeholder="<h1>Hallo!</h1><p>Dein Newsletter-Inhalt...</p>"
                className="min-h-[300px] font-mono text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label>Plaintext-Inhalt (optional)</Label>
              <Textarea
                value={form.body_text}
                onChange={(e) => setForm({ ...form, body_text: e.target.value })}
                placeholder="Textversion ohne HTML"
                className="min-h-[100px]"
              />
            </div>
            {categories.length > 0 && (
              <div className="space-y-2">
                <Label>Kategorien (leer = alle Abonnenten)</Label>
                <div className="flex flex-wrap gap-3">
                  {categories.map((cat) => (
                    <div key={cat.key} className="flex items-center gap-2">
                      <Checkbox
                        id={`cat-${cat.key}`}
                        checked={form.categories.includes(cat.key)}
                        onCheckedChange={() => toggleCategory(cat.key)}
                      />
                      <label htmlFor={`cat-${cat.key}`} className="text-sm cursor-pointer">
                        {cat.name}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Speichere..." : "Speichern"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Newsletter Panel ─────────────────────────────────────────────────────────

export default function NewsletterPanel() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Newsletter</h1>
        <p className="text-sm text-muted-foreground">
          Abonnenten verwalten, Kategorien konfigurieren, Kampagnen erstellen und versenden.
        </p>
      </div>

      <Tabs defaultValue="subscribers">
        <TabsList>
          <TabsTrigger value="subscribers">Abonnenten</TabsTrigger>
          <TabsTrigger value="categories">Kategorien</TabsTrigger>
          <TabsTrigger value="campaigns">Kampagnen</TabsTrigger>
        </TabsList>

        <TabsContent value="subscribers" className="mt-4">
          <SubscribersTab />
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <CategoriesTab />
        </TabsContent>

        <TabsContent value="campaigns" className="mt-4">
          <CampaignsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
