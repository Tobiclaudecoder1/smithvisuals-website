"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  EventWithDetails,
  EventInfoFieldRow,
} from "@/lib/events/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Eye,
  GripVertical,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import ImageUploadField from "@/components/admin/shared/image-upload-field";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

type InfoFieldDraft = { label: string; value: string };

type RegFormFieldDraft = {
  label: string;
  field_type: string;
  options: string;
  option_capacities: Record<string, string>; // string values for inputs, converted to numbers on save
  required: boolean;
  placeholder: string;
};

const EMPTY_EVENT = {
  name: "",
  slug: "",
  description: "",
  image_url: "",
  event_date: "",
  event_time: "",
  event_end_date: "",
  event_end_time: "",
  location: "",
  registration_type: "both" as "participant" | "spectator" | "both",
  max_participants: "",
  max_spectators: "",
  registration_open: true,
  registration_deadline: "",
  requires_payment: false,
  price_euros: "",
  price_label: "",
  currency: "EUR",
  sort_order: "",
  is_active: true,
  is_featured: false,
};

export default function EventsManager() {
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [events, setEvents] = useState<EventWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'featured' | 'open'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form state
  const [form, setForm] = useState(EMPTY_EVENT);
  const [infoFields, setInfoFields] = useState<InfoFieldDraft[]>([]);
  const [regFormFields, setRegFormFields] = useState<RegFormFieldDraft[]>([]);

  // ---- Data fetching ----
  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/events");
      if (!res.ok) throw new Error("Fehler beim Laden der Events");
      const data = await res.json();
      setEvents(Array.isArray(data) ? data : (data.events ?? []));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Run the fetch inside an async IIFE so its setState calls only execute in
    // the awaited continuation, never synchronously in the effect body.
    void (async () => {
      await fetchEvents();
    })();
  }, [fetchEvents]);

  // ---- Auto-open edit dialog from ?edit={id} URL param ----
  useEffect(() => {
    const editId = searchParams.get("edit");
    if (editId && events.length > 0 && !dialogOpen) {
      const event = events.find((e) => e.id === editId);
      if (event) openEdit(event);
    }
  // openEdit is defined below but stable — intentionally omit to avoid loop
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, events]);

  // ---- Slug generator ----
  function toSlug(str: string) {
    return str
      .toLowerCase()
      .replace(/[äÄ]/g, "ae")
      .replace(/[öÖ]/g, "oe")
      .replace(/[üÜ]/g, "ue")
      .replace(/[ß]/g, "ss")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  // ---- Filtering ----
  const filteredEvents = useMemo(() => {
    let result = events;
    if (statusFilter === 'active') result = result.filter(e => e.is_active);
    if (statusFilter === 'featured') result = result.filter(e => e.is_featured);
    if (statusFilter === 'open') result = result.filter(e => e.registration_open);
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.slug.toLowerCase().includes(q) ||
      e.location?.toLowerCase().includes(q)
    );
  }, [events, searchQuery, statusFilter]);

  // ---- Dialog open helpers ----
  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setInfoFields([]);
    setRegFormFields([]);
    setDialogOpen(true);
  }

  async function openEdit(event: EventWithDetails) {
    setEditingId(event.id);
    setForm({
      name: event.name,
      slug: event.slug,
      description: event.description ?? "",
      image_url: event.image_url ?? "",
      event_date: event.event_date,
      event_time: event.event_time ?? "",
      event_end_date: event.event_end_date ?? "",
      event_end_time: event.event_end_time ?? "",
      location: event.location ?? "",
      registration_type: event.registration_type,
      max_participants: event.max_participants?.toString() ?? "",
      max_spectators: event.max_spectators?.toString() ?? "",
      registration_open: event.registration_open,
      registration_deadline: event.registration_deadline ?? "",
      requires_payment: event.requires_payment,
      price_euros: event.price_cents ? (event.price_cents / 100).toFixed(2) : "",
      price_label: event.price_label ?? "",
      currency: "EUR",
      sort_order: event.sort_order?.toString() ?? "",
      is_active: event.is_active,
      is_featured: event.is_featured,
    });

    // Load info fields
    try {
      const res = await fetch(`/api/admin/events/${event.id}/info-fields`);
      if (res.ok) {
        const fields: EventInfoFieldRow[] = await res.json();
        setInfoFields(fields.map((f) => ({ label: f.label, value: f.value })));
      } else {
        setInfoFields([]);
      }
    } catch (error) {
      console.error("[admin/events] loading info fields failed", error);
      setInfoFields([]);
    }

    // Load registration form fields
    try {
      const res = await fetch(`/api/admin/events/${event.id}/form-fields`);
      if (res.ok) {
        const data = await res.json();
        const fields = data.fields ?? [];
        setRegFormFields(
          fields.map((f: { label: string; field_type: string; options: string[] | null; option_capacities?: Record<string, number> | null; required: boolean; placeholder: string | null }) => ({
            label: f.label,
            field_type: f.field_type,
            options: f.options ? f.options.join("\n") : "",
            option_capacities: f.option_capacities
              ? Object.fromEntries(
                  Object.entries(f.option_capacities).map(([k, v]) => [k, String(v)])
                )
              : {},
            required: f.required,
            placeholder: f.placeholder ?? "",
          })),
        );
      } else {
        setRegFormFields([]);
      }
    } catch (error) {
      console.error("[admin/events] loading registration form fields failed", error);
      setRegFormFields([]);
    }

    setDialogOpen(true);
  }

  // ---- Save ----
  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        const payload = {
          name: form.name,
          slug: form.slug || toSlug(form.name),
          description: form.description || null,
          image_url: form.image_url || null,
          event_date: form.event_date,
          event_time: form.event_time || null,
          event_end_date: form.event_end_date || null,
          event_end_time: form.event_end_time || null,
          location: form.location || null,
          registration_type: form.registration_type,
          max_participants: form.max_participants ? parseInt(form.max_participants) : null,
          max_spectators: form.max_spectators ? parseInt(form.max_spectators) : null,
          registration_open: form.registration_open,
          registration_deadline: form.registration_deadline || null,
          requires_payment: form.requires_payment,
          price_cents: form.price_euros ? Math.round(parseFloat(form.price_euros) * 100) : null,
          price_label: form.price_label || null,
          currency: form.currency || "EUR",
          sort_order: form.sort_order ? parseInt(form.sort_order) : null,
          is_active: form.is_active,
          is_featured: form.is_featured,
          info_fields: infoFields.filter((f) => f.label.trim() && f.value.trim()),
        };

        const url = editingId
          ? `/api/admin/events/${editingId}`
          : "/api/admin/events";
        const method = editingId ? "PUT" : "POST";

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Fehler beim Speichern");
        }

        const savedEvent = await res.json().catch(() => ({}));
        const eventId = savedEvent?.event?.id ?? editingId;

        // Save registration form fields if we have an event ID
        if (eventId) {
          const formFieldsPayload = regFormFields
            .filter((f) => f.label.trim())
            .map((f, i) => {
              // Convert string capacity values to numbers, drop empty ones
              const parsedCapacities: Record<string, number> = {};
              for (const [opt, val] of Object.entries(f.option_capacities ?? {})) {
                const num = parseInt(val, 10);
                if (!isNaN(num) && num > 0) parsedCapacities[opt] = num;
              }
              return {
                label: f.label.trim(),
                field_type: f.field_type,
                options:
                  f.field_type === "select" && f.options.trim()
                    ? f.options.split("\n").map((o) => o.trim()).filter(Boolean)
                    : null,
                option_capacities:
                  f.field_type === "select" && Object.keys(parsedCapacities).length > 0
                    ? parsedCapacities
                    : null,
                required: f.required,
                sort_order: i,
                placeholder: f.placeholder.trim() || null,
              };
            });
          await fetch(`/api/admin/events/${eventId}/form-fields`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fields: formFieldsPayload }),
          });
        }

        setDialogOpen(false);
        await fetchEvents();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      }
    });
  }

  // ---- Delete ----
  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Fehler beim Löschen");
        }
        setDeleteConfirmId(null);
        await fetchEvents();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      }
    });
  }

  // ---- Info field helpers ----
  function addInfoField() {
    setInfoFields((prev) => [...prev, { label: "", value: "" }]);
  }

  function updateInfoField(index: number, key: "label" | "value", val: string) {
    setInfoFields((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [key]: val };
      return copy;
    });
  }

  function removeInfoField(index: number) {
    setInfoFields((prev) => prev.filter((_, i) => i !== index));
  }

  // ---- Reg form field helpers ----
  function addRegFormField() {
    setRegFormFields((prev) => [
      ...prev,
      { label: "", field_type: "text", options: "", option_capacities: {}, required: false, placeholder: "" },
    ]);
  }

  function updateRegFormField(
    index: number,
    key: keyof RegFormFieldDraft,
    val: string | boolean | Record<string, string>,
  ) {
    setRegFormFields((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [key]: val };
      return copy;
    });
  }

  function removeRegFormField(index: number) {
    setRegFormFields((prev) => prev.filter((_, i) => i !== index));
  }

  // ---- Stats ----
  const stats = useMemo(() => {
    const total = events.length;
    const active = events.filter((e) => e.is_active).length;
    const featured = events.filter((e) => e.is_featured).length;
    const openReg = events.filter((e) => e.registration_open).length;
    return { total, active, featured, openReg };
  }, [events]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        <div className="flex min-h-[30vh] items-center justify-center text-muted-foreground">
          Lade Events...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Events</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Erstelle und verwalte Events und Veranstaltungen.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/events/payments">
              <Button variant="outline" size="sm">
                Zahlungen
              </Button>
            </Link>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Neues Event
            </Button>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
          <button className="ml-auto" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Stats */}
      <section className="mt-6 grid gap-4 md:grid-cols-4">
        {[
          { label: "Gesamt", count: stats.total, color: "" },
          { label: "Aktiv", count: stats.active, color: "text-green-400" },
          { label: "Hervorgehoben", count: stats.featured, color: "text-yellow-400" },
          { label: "Anmeldung offen", count: stats.openReg, color: "text-blue-400" },
        ].map((stat) => (
          <article key={stat.label} className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {stat.label}
            </p>
            <p className={cn("mt-2 text-2xl font-semibold", stat.color)}>
              {stat.count}
            </p>
          </article>
        ))}
      </section>

      {/* Status filter tabs */}
      <section className="mt-6 flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'Alle', count: events.length },
          { key: 'active', label: 'Aktiv', count: events.filter(e => e.is_active).length },
          { key: 'featured', label: 'Hervorgehoben', count: events.filter(e => e.is_featured).length },
          { key: 'open', label: 'Anmeldung offen', count: events.filter(e => e.registration_open).length },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setStatusFilter(f.key as typeof statusFilter)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              statusFilter === f.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
            )}
          >
            {f.label}
            <span className={cn("rounded-full px-1.5 py-0.5 text-xs", statusFilter === f.key ? "bg-white/20" : "bg-muted")}>
              {f.count}
            </span>
          </button>
        ))}
      </section>

      {/* Search */}
      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Events suchen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </section>

      {/* Events Table */}
      <section className="mt-6 rounded-md border border-border bg-card">
        {filteredEvents.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="mx-auto mb-4 h-10 w-10 text-muted-foreground/40" />
            {events.length === 0 ? (
              <>
                <p className="text-sm font-medium text-muted-foreground">Noch keine Events vorhanden</p>
                <p className="mt-1 text-xs text-muted-foreground/70">Erstelle dein erstes Event, um loszulegen.</p>
                <Button className="mt-4" size="sm" onClick={openCreate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Erstes Event erstellen
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Keine Events zu diesen Filtern gefunden.</p>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Datum</TableHead>
                <TableHead>Ort</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Anmeldungen</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {event.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={event.image_url} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-muted shrink-0 flex items-center justify-center">
                          <Calendar className="h-4 w-4 text-muted-foreground/50" />
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{event.name}</span>
                        <span className="text-xs text-muted-foreground">
                          /{event.slug}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      {new Date(event.event_date).toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                      {event.event_time && (
                        <span className="text-muted-foreground">
                          {event.event_time.slice(0, 5)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {event.location && (
                      <div className="flex items-center gap-1.5 text-sm">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        {event.location}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {event.is_active ? (
                        <Badge className="bg-green-500/10 text-green-400 border-green-500/30">
                          Aktiv
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          Inaktiv
                        </Badge>
                      )}
                      {event.is_featured && (
                        <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/30">
                          <Star className="mr-1 h-3 w-3" />
                          Featured
                        </Badge>
                      )}
                      {event.registration_open && (
                        <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                          Offen
                        </Badge>
                      )}
                      {event.requires_payment && (
                        <Badge className="bg-purple-500/10 text-purple-400 border-purple-500/30">
                          Bezahlt
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 min-w-[100px]">
                      {(event.registration_type === 'participant' || event.registration_type === 'both') && (
                        <div>
                          <div className="flex justify-between text-xs text-muted-foreground mb-0.5">
                            <span>TN</span>
                            <span>{event.participants_count ?? 0}{event.max_participants ? `/${event.max_participants}` : ''}</span>
                          </div>
                          {event.max_participants ? (
                            <div className="h-1 rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full bg-primary transition-all" style={{width: `${Math.min(100, ((event.participants_count ?? 0) / event.max_participants) * 100)}%`}} />
                            </div>
                          ) : null}
                        </div>
                      )}
                      {(event.registration_type === 'spectator' || event.registration_type === 'both') && (
                        <div>
                          <div className="flex justify-between text-xs text-muted-foreground mb-0.5">
                            <span>ZS</span>
                            <span>{event.spectators_count ?? 0}{event.max_spectators ? `/${event.max_spectators}` : ''}</span>
                          </div>
                          {event.max_spectators ? (
                            <div className="h-1 rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full bg-sky-500 transition-all" style={{width: `${Math.min(100, ((event.spectators_count ?? 0) / event.max_spectators) * 100)}%`}} />
                            </div>
                          ) : null}
                        </div>
                      )}
                      {!event.max_participants && !event.max_spectators && (
                        <Link href={`/admin/events/${event.id}/registrations`} className="flex items-center gap-1.5 text-sm hover:underline">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          {(event.participants_count ?? 0) + (event.spectators_count ?? 0)}
                        </Link>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/admin/events/${event.id}`}>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          title="Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={`/events/${event.slug}`} target="_blank">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          title="Ansehen (Public)"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        title="Bearbeiten"
                        onClick={() => openEdit(event)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {deleteConfirmId === event.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 text-xs"
                            onClick={() => handleDelete(event.id)}
                            disabled={isPending}
                          >
                            Ja
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            Nein
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-red-400"
                          title="Löschen"
                          onClick={() => setDeleteConfirmId(event.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Event bearbeiten" : "Neues Event erstellen"}
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4 space-y-6">
            {/* Two-column grid for top sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left column: Grunddaten */}
              <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                  Grunddaten
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="ev-name">Name</Label>
                  <Input
                    id="ev-name"
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((f) => ({
                        ...f,
                        name,
                        slug: editingId ? f.slug : toSlug(name),
                      }));
                    }}
                    placeholder="z.B. Sommerfest 2026"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ev-slug">Slug</Label>
                  <div className="flex gap-2">
                    <Input
                      id="ev-slug"
                      value={form.slug}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, slug: e.target.value }))
                      }
                      placeholder="sommerfest-2026"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() =>
                        setForm((f) => ({ ...f, slug: toSlug(f.name) }))
                      }
                      title="Slug aus Name generieren"
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                      Generieren
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ev-desc">Beschreibung</Label>
                  <Textarea
                    id="ev-desc"
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    rows={4}
                    placeholder="Beschreibung des Events..."
                  />
                </div>

                <div>
                  <ImageUploadField
                    value={form.image_url ?? ""}
                    onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
                    label="Event-Bild"
                  />
                </div>
              </div>

              {/* Right column: Datum & Ort + Sichtbarkeit */}
              <div className="space-y-4">
                {/* Datum & Ort */}
                <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
                  <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                    Datum &amp; Ort
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="ev-date">Startdatum</Label>
                      <Input
                        id="ev-date"
                        type="date"
                        value={form.event_date}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, event_date: e.target.value }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="ev-time">Startzeit</Label>
                      <Input
                        id="ev-time"
                        type="time"
                        value={form.event_time}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, event_time: e.target.value }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="ev-end-date">
                        Enddatum{" "}
                        <span className="font-normal text-muted-foreground">(optional)</span>
                      </Label>
                      <Input
                        id="ev-end-date"
                        type="date"
                        value={form.event_end_date}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, event_end_date: e.target.value }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="ev-end-time">
                        Endzeit{" "}
                        <span className="font-normal text-muted-foreground">(optional)</span>
                      </Label>
                      <Input
                        id="ev-end-time"
                        type="time"
                        value={form.event_end_time}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, event_end_time: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ev-location">Ort</Label>
                    <Input
                      id="ev-location"
                      value={form.location}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, location: e.target.value }))
                      }
                      placeholder="z.B. Musterhalle, Musterstadt"
                    />
                  </div>
                </div>

                {/* Sichtbarkeit */}
                <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
                  <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                    Sichtbarkeit
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="ev-active"
                        checked={form.is_active}
                        onCheckedChange={(v) =>
                          setForm((f) => ({ ...f, is_active: v }))
                        }
                      />
                      <Label htmlFor="ev-active">Aktiv</Label>
                    </div>

                    <div className="flex items-center gap-3">
                      <Switch
                        id="ev-featured"
                        checked={form.is_featured}
                        onCheckedChange={(v) =>
                          setForm((f) => ({ ...f, is_featured: v }))
                        }
                      />
                      <Label htmlFor="ev-featured">Hervorgehoben</Label>
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="ev-sort-order">Reihenfolge</Label>
                      <Input
                        id="ev-sort-order"
                        type="number"
                        value={form.sort_order}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, sort_order: e.target.value }))
                        }
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Full width: Anmeldung */}
            <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                Anmeldung
              </h3>

              <div className="space-y-2">
                <Label>Anmeldungstyp</Label>
                <Select
                  value={form.registration_type}
                  onValueChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      registration_type: v as "participant" | "spectator" | "both",
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="participant">Nur Teilnehmer</SelectItem>
                    <SelectItem value="spectator">Nur Zuschauer</SelectItem>
                    <SelectItem value="both">Teilnehmer &amp; Zuschauer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {form.registration_type !== "spectator" && (
                  <div className="space-y-2">
                    <Label htmlFor="ev-max-part">Max. Teilnehmer</Label>
                    <Input
                      id="ev-max-part"
                      type="number"
                      value={form.max_participants}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, max_participants: e.target.value }))
                      }
                      placeholder="Unbegrenzt"
                    />
                  </div>
                )}

                {form.registration_type !== "participant" && (
                  <div className="space-y-2">
                    <Label htmlFor="ev-max-spec">Max. Zuschauer</Label>
                    <Input
                      id="ev-max-spec"
                      type="number"
                      value={form.max_spectators}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, max_spectators: e.target.value }))
                      }
                      placeholder="Unbegrenzt"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  id="ev-reg-open"
                  checked={form.registration_open}
                  onCheckedChange={(v) =>
                    setForm((f) => ({ ...f, registration_open: v }))
                  }
                />
                <Label htmlFor="ev-reg-open">Anmeldung offen</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ev-deadline">
                  Anmeldeschluss{" "}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="ev-deadline"
                  type="date"
                  value={form.registration_deadline}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      registration_deadline: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            {/* Full width: Zahlung */}
            <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                Zahlung
              </h3>

              <div className="flex items-center gap-3">
                <Switch
                  id="ev-payment"
                  checked={form.requires_payment}
                  onCheckedChange={(v) =>
                    setForm((f) => ({ ...f, requires_payment: v }))
                  }
                  disabled
                />
                <div>
                  <Label htmlFor="ev-payment">Bezahlung erforderlich</Label>
                  <p className="text-xs text-muted-foreground">
                    Stripe nicht konfiguriert — Bezahlung wird vorbereitet
                  </p>
                </div>
              </div>

              {form.requires_payment && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="ev-price">Preis (€)</Label>
                    <Input
                      id="ev-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price_euros}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, price_euros: e.target.value }))
                      }
                      placeholder="z.B. 15.00"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ev-currency">Währung</Label>
                    <Input
                      id="ev-currency"
                      value={form.currency}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, currency: e.target.value }))
                      }
                      placeholder="EUR"
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="ev-price-label">Preis-Label</Label>
                    <Input
                      id="ev-price-label"
                      value={form.price_label}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, price_label: e.target.value }))
                      }
                      placeholder="z.B. 15,00 EUR"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Full width: Info-Felder */}
            <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                  Info-Felder
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addInfoField}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Feld hinzufügen
                </Button>
              </div>

              {infoFields.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Keine Info-Felder. Klicke auf &quot;Feld hinzufügen&quot; um
                  zusätzliche Informationen anzuzeigen.
                </p>
              ) : (
                <div className="space-y-2">
                  {infoFields.map((field, idx) => (
                    <Card key={idx} className="border-border/60">
                      <CardContent className="flex items-center gap-2 p-3">
                        <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                        <Input
                          value={field.label}
                          onChange={(e) => updateInfoField(idx, "label", e.target.value)}
                          placeholder="Label (z.B. Gewichtsklasse)"
                          className="flex-1"
                        />
                        <Input
                          value={field.value}
                          onChange={(e) => updateInfoField(idx, "value", e.target.value)}
                          placeholder="Wert (z.B. Alle Klassen)"
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-9 w-9 shrink-0 p-0 text-muted-foreground hover:text-red-400"
                          onClick={() => removeInfoField(idx)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Full width: Anmeldefelder */}
            <div className="rounded-md border border-border/50 bg-muted/20 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground before:block before:h-3 before:w-0.5 before:rounded-full before:bg-primary">
                  Anmeldefelder
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addRegFormField}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Feld hinzufügen
                </Button>
              </div>

              {regFormFields.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Keine Anmeldefelder. Klicke auf &quot;Feld hinzufügen&quot; um
                  individuelle Felder für das Anmeldeformular hinzuzufügen.
                </p>
              ) : (
                <div className="space-y-3">
                  {regFormFields.map((field, idx) => (
                    <Card key={idx} className="border-border/60">
                      <CardContent className="space-y-3 p-4">
                        <div className="flex items-center gap-2">
                          <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                          <Input
                            value={field.label}
                            onChange={(e) => updateRegFormField(idx, "label", e.target.value)}
                            placeholder="Feldbezeichnung (z.B. Firma)"
                            className="flex-1"
                          />
                          <Select
                            value={field.field_type}
                            onValueChange={(v) => updateRegFormField(idx, "field_type", v)}
                          >
                            <SelectTrigger className="w-36 shrink-0">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="text">Text</SelectItem>
                              <SelectItem value="textarea">Textarea</SelectItem>
                              <SelectItem value="select">Auswahl</SelectItem>
                              <SelectItem value="checkbox">Checkbox</SelectItem>
                              <SelectItem value="number">Zahl</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 w-9 shrink-0 p-0 text-muted-foreground hover:text-red-400"
                            onClick={() => removeRegFormField(idx)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="flex items-center gap-4 pl-6">
                          <Input
                            value={field.placeholder}
                            onChange={(e) => updateRegFormField(idx, "placeholder", e.target.value)}
                            placeholder="Platzhalter (optional)"
                            className="flex-1"
                          />
                          <label className="flex cursor-pointer select-none items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => updateRegFormField(idx, "required", e.target.checked)}
                              className="rounded"
                            />
                            Pflichtfeld
                          </label>
                        </div>

                        {field.field_type === "select" && (
                          <div className="pl-6 space-y-3">
                            <div>
                              <Textarea
                                value={field.options}
                                onChange={(e) => updateRegFormField(idx, "options", e.target.value)}
                                placeholder={"Optionen (eine pro Zeile):\nKlasse A\nKlasse B\nKlasse C"}
                                rows={3}
                              />
                              <p className="mt-1 text-xs text-muted-foreground">
                                Eine Option pro Zeile
                              </p>
                            </div>

                            {/* Per-option capacity inputs */}
                            {field.options.trim() && (
                              <div className="space-y-2">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                  Kapazitat pro Option (leer = unbegrenzt)
                                </p>
                                {field.options
                                  .split("\n")
                                  .map((o) => o.trim())
                                  .filter(Boolean)
                                  .map((opt) => (
                                    <div key={opt} className="flex items-center gap-2">
                                      <span className="flex-1 truncate text-sm">{opt}</span>
                                      <Input
                                        type="number"
                                        min={1}
                                        className="w-24 shrink-0"
                                        placeholder="∞"
                                        value={field.option_capacities[opt] ?? ""}
                                        onChange={(e) => {
                                          const updated: Record<string, string> = {
                                            ...field.option_capacities,
                                            [opt]: e.target.value,
                                          };
                                          // Remove key if cleared
                                          if (!e.target.value) delete updated[opt];
                                          updateRegFormField(idx, "option_capacities", updated);
                                        }}
                                      />
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="border-t border-border pt-4">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isPending}
            >
              Abbrechen
            </Button>
            <Button onClick={handleSave} disabled={isPending || !form.name.trim() || !form.event_date} className="min-w-[120px]">
              {isPending ? (
                <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Speichern...</>
              ) : (
                <>{editingId ? 'Änderungen speichern' : 'Event erstellen'}</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
