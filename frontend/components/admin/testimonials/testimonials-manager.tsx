"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { TestimonialRow, ReviewRow } from "@/lib/testimonials/types";
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users,
  X,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const EMPTY_TESTIMONIAL = {
  name: "",
  role: "",
  company: "",
  avatar_url: "",
  content: "",
  rating: "" as string,
  source: "",
  source_url: "",
  is_featured: false,
  is_active: true,
  sort_order: 0,
};

const TARGET_TYPE_LABELS: Record<ReviewRow["target_type"], string> = {
  general: "Allgemein",
  service: "Service",
  event: "Event",
  product: "Produkt",
  page: "Seite",
};

const STATUS_LABELS: Record<ReviewRow["status"], string> = {
  pending: "Ausstehend",
  approved: "Genehmigt",
  rejected: "Abgelehnt",
};

const STATUS_COLORS: Record<ReviewRow["status"], string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

/* ------------------------------------------------------------------ */
/*  Star Rating Component                                              */
/* ------------------------------------------------------------------ */

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i < rating
              ? "fill-yellow-400 text-yellow-400"
              : "fill-none text-gray-300"
          }`}
        />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function TestimonialsManager({
  defaultTab = "testimonials",
}: {
  defaultTab?: "testimonials" | "reviews";
}) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <h1 className="mb-6 text-2xl font-bold">Testimonials & Rezensionen</h1>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "testimonials" | "reviews")}
      >
        <TabsList>
          <TabsTrigger value="testimonials" className="gap-2">
            <Users className="h-4 w-4" />
            Testimonials
          </TabsTrigger>
          <TabsTrigger value="reviews" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            Rezensionen
          </TabsTrigger>
        </TabsList>

        <TabsContent value="testimonials" className="mt-6">
          <TestimonialsTab />
        </TabsContent>

        <TabsContent value="reviews" className="mt-6">
          <ReviewsTab />
        </TabsContent>
      </Tabs>
    </main>
  );
}

/* ================================================================== */
/*  TESTIMONIALS TAB                                                   */
/* ================================================================== */

function TestimonialsTab() {
  const [isPending, startTransition] = useTransition();
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_TESTIMONIAL);

  /* -- Fetch -------------------------------------------------------- */
  const fetchTestimonials = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/testimonials");
      if (!res.ok) throw new Error("Fehler beim Laden der Testimonials");
      const json = await res.json();
      setTestimonials(json.data ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/admin/testimonials");
        if (!res.ok) throw new Error("Fehler beim Laden der Testimonials");
        const json = await res.json();
        if (!cancelled) setTestimonials(json.data ?? []);
      } catch (e: unknown) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* -- Dialog helpers ----------------------------------------------- */
  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_TESTIMONIAL);
    setDialogOpen(true);
  }

  function openEdit(t: TestimonialRow) {
    setEditingId(t.id);
    setForm({
      name: t.name,
      role: t.role ?? "",
      company: t.company ?? "",
      avatar_url: t.avatar_url ?? "",
      content: t.content,
      rating: t.rating?.toString() ?? "",
      source: t.source ?? "",
      source_url: t.source_url ?? "",
      is_featured: t.is_featured,
      is_active: t.is_active,
      sort_order: t.sort_order,
    });
    setDialogOpen(true);
  }

  /* -- Save --------------------------------------------------------- */
  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        const payload = {
          name: form.name,
          role: form.role || null,
          company: form.company || null,
          avatar_url: form.avatar_url || null,
          content: form.content,
          rating: form.rating ? parseInt(form.rating) : null,
          source: form.source || null,
          source_url: form.source_url || null,
          is_featured: form.is_featured,
          is_active: form.is_active,
          sort_order: form.sort_order,
        };

        const url = editingId
          ? `/api/admin/testimonials/${editingId}`
          : "/api/admin/testimonials";
        const method = editingId ? "PATCH" : "POST";

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Fehler beim Speichern");
        }

        setDialogOpen(false);
        fetchTestimonials();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      }
    });
  }

  /* -- Delete ------------------------------------------------------- */
  function handleDelete(id: string) {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/testimonials/${id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Fehler beim Löschen");
        setDeleteConfirmId(null);
        fetchTestimonials();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      }
    });
  }

  /* -- Render ------------------------------------------------------- */
  if (loading) {
    return <p className="text-muted-foreground">Lade Testimonials...</p>;
  }

  return (
    <>
      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          {testimonials.length} Testimonial{testimonials.length !== 1 && "s"}
        </p>
        <Button onClick={openCreate} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Neues Testimonial
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Inhalt</TableHead>
              <TableHead>Bewertung</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {testimonials.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                  Noch keine Testimonials vorhanden.
                </TableCell>
              </TableRow>
            )}
            {testimonials.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-mono text-xs">
                  {t.sort_order}
                </TableCell>
                <TableCell>
                  <div className="font-medium">{t.name}</div>
                  {(t.role || t.company) && (
                    <div className="text-muted-foreground text-xs">
                      {[t.role, t.company].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </TableCell>
                <TableCell className="max-w-xs truncate text-sm">
                  {t.content.length > 80
                    ? t.content.slice(0, 80) + "..."
                    : t.content}
                </TableCell>
                <TableCell>
                  {t.rating ? <StarRating rating={t.rating} /> : "–"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {t.is_featured && (
                      <Badge variant="default" className="text-xs">
                        Featured
                      </Badge>
                    )}
                    <Badge
                      variant={t.is_active ? "outline" : "secondary"}
                      className="text-xs"
                    >
                      {t.is_active ? "Aktiv" : "Inaktiv"}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(t)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {deleteConfirmId === t.id ? (
                      <div className="flex gap-1">
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => handleDelete(t.id)}
                          disabled={isPending}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteConfirmId(null)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteConfirmId(t.id)}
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
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Testimonial bearbeiten" : "Neues Testimonial"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Name */}
            <div className="grid gap-2">
              <Label htmlFor="t-name">Name *</Label>
              <Input
                id="t-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Max Mustermann"
              />
            </div>

            {/* Role + Company */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="t-role">Rolle</Label>
                <Input
                  id="t-role"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="z.B. CEO"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="t-company">Unternehmen</Label>
                <Input
                  id="t-company"
                  value={form.company}
                  onChange={(e) =>
                    setForm({ ...form, company: e.target.value })
                  }
                  placeholder="Firma GmbH"
                />
              </div>
            </div>

            {/* Avatar URL */}
            <div className="grid gap-2">
              <Label htmlFor="t-avatar">Avatar URL</Label>
              <Input
                id="t-avatar"
                value={form.avatar_url}
                onChange={(e) =>
                  setForm({ ...form, avatar_url: e.target.value })
                }
                placeholder="https://..."
              />
            </div>

            {/* Content */}
            <div className="grid gap-2">
              <Label htmlFor="t-content">Inhalt *</Label>
              <Textarea
                id="t-content"
                value={form.content}
                onChange={(e) =>
                  setForm({ ...form, content: e.target.value })
                }
                rows={4}
                placeholder="Was sagt die Person..."
              />
            </div>

            {/* Rating + Sort Order */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Bewertung</Label>
                <Select
                  value={form.rating}
                  onValueChange={(v) => setForm({ ...form, rating: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Keine Bewertung" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Keine Bewertung</SelectItem>
                    <SelectItem value="1">1 Stern</SelectItem>
                    <SelectItem value="2">2 Sterne</SelectItem>
                    <SelectItem value="3">3 Sterne</SelectItem>
                    <SelectItem value="4">4 Sterne</SelectItem>
                    <SelectItem value="5">5 Sterne</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="t-sort">Sortierung</Label>
                <Input
                  id="t-sort"
                  type="number"
                  value={form.sort_order}
                  onChange={(e) =>
                    setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })
                  }
                />
              </div>
            </div>

            {/* Source + Source URL */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="t-source">Quelle</Label>
                <Input
                  id="t-source"
                  value={form.source}
                  onChange={(e) =>
                    setForm({ ...form, source: e.target.value })
                  }
                  placeholder="z.B. Google, Yelp"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="t-source-url">Quell-URL</Label>
                <Input
                  id="t-source-url"
                  value={form.source_url}
                  onChange={(e) =>
                    setForm({ ...form, source_url: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>
            </div>

            {/* Switches */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  id="t-featured"
                  checked={form.is_featured}
                  onCheckedChange={(v) =>
                    setForm({ ...form, is_featured: v })
                  }
                />
                <Label htmlFor="t-featured">Featured</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="t-active"
                  checked={form.is_active}
                  onCheckedChange={(v) =>
                    setForm({ ...form, is_active: v })
                  }
                />
                <Label htmlFor="t-active">Aktiv</Label>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleSave}
              disabled={isPending || !form.name || !form.content}
            >
              {isPending ? "Speichern..." : "Speichern"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ================================================================== */
/*  REVIEWS TAB                                                        */
/* ================================================================== */

function ReviewsTab() {
  const [isPending, startTransition] = useTransition();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("alle");
  const [typeFilter, setTypeFilter] = useState<string>("alle");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  /* -- Fetch -------------------------------------------------------- */
  const fetchReviews = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/reviews");
      if (!res.ok) throw new Error("Fehler beim Laden der Rezensionen");
      const json = await res.json();
      setReviews(json.data ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/admin/reviews");
        if (!res.ok) throw new Error("Fehler beim Laden der Rezensionen");
        const json = await res.json();
        if (!cancelled) setReviews(json.data ?? []);
      } catch (e: unknown) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* -- Stats -------------------------------------------------------- */
  const stats = useMemo(() => {
    const total = reviews.length;
    const pending = reviews.filter((r) => r.status === "pending").length;
    const approved = reviews.filter((r) => r.status === "approved").length;
    const rejected = reviews.filter((r) => r.status === "rejected").length;
    const avgRating =
      total > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / total
        : 0;
    return { total, pending, approved, rejected, avgRating };
  }, [reviews]);

  /* -- Filtered ----------------------------------------------------- */
  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (statusFilter !== "alle" && r.status !== statusFilter) return false;
      if (typeFilter !== "alle" && r.target_type !== typeFilter) return false;
      return true;
    });
  }, [reviews, statusFilter, typeFilter]);

  /* -- Actions ------------------------------------------------------ */
  function updateReview(
    id: string,
    updates: Partial<Pick<ReviewRow, "status" | "is_featured" | "admin_note">>,
  ) {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/reviews/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        if (!res.ok) throw new Error("Fehler beim Aktualisieren");
        fetchReviews();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/reviews/${id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Fehler beim Löschen");
        setDeleteConfirmId(null);
        fetchReviews();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      }
    });
  }

  function toggleExpand(review: ReviewRow) {
    if (expandedId === review.id) {
      setExpandedId(null);
    } else {
      setExpandedId(review.id);
      setAdminNotes((prev) => ({
        ...prev,
        [review.id]: review.admin_note ?? "",
      }));
    }
  }

  function saveAdminNote(id: string) {
    updateReview(id, { admin_note: adminNotes[id] || null });
  }

  /* -- Render ------------------------------------------------------- */
  if (loading) {
    return <p className="text-muted-foreground">Lade Rezensionen...</p>;
  }

  return (
    <>
      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Stats Bar */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card className="flex flex-col items-center p-4">
          <span className="text-muted-foreground text-xs font-medium uppercase">
            Gesamt
          </span>
          <span className="text-2xl font-bold">{stats.total}</span>
        </Card>
        <Card className="flex flex-col items-center p-4">
          <span className="text-xs font-medium uppercase text-yellow-600">
            Ausstehend
          </span>
          <span className="text-2xl font-bold">{stats.pending}</span>
        </Card>
        <Card className="flex flex-col items-center p-4">
          <span className="text-xs font-medium uppercase text-green-600">
            Genehmigt
          </span>
          <span className="text-2xl font-bold">{stats.approved}</span>
        </Card>
        <Card className="flex flex-col items-center p-4">
          <span className="text-xs font-medium uppercase text-red-600">
            Abgelehnt
          </span>
          <span className="text-2xl font-bold">{stats.rejected}</span>
        </Card>
        <Card className="flex flex-col items-center p-4">
          <span className="text-muted-foreground text-xs font-medium uppercase">
            Durchschnitt
          </span>
          <div className="flex items-center gap-1">
            <span className="text-2xl font-bold">
              {stats.avgRating.toFixed(1)}
            </span>
            <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Label className="text-sm">Status:</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="alle">Alle</SelectItem>
              <SelectItem value="pending">Ausstehend</SelectItem>
              <SelectItem value="approved">Genehmigt</SelectItem>
              <SelectItem value="rejected">Abgelehnt</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm">Typ:</Label>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="alle">Alle</SelectItem>
              <SelectItem value="general">Allgemein</SelectItem>
              <SelectItem value="service">Service</SelectItem>
              <SelectItem value="event">Event</SelectItem>
              <SelectItem value="product">Produkt</SelectItem>
              <SelectItem value="page">Seite</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <span className="text-muted-foreground ml-auto text-sm">
          {filteredReviews.length} Ergebnis
          {filteredReviews.length !== 1 && "se"}
        </span>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>Name</TableHead>
              <TableHead>Titel</TableHead>
              <TableHead>Bewertung</TableHead>
              <TableHead>Inhalt</TableHead>
              <TableHead>Ziel</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Datum</TableHead>
              <TableHead className="text-right">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredReviews.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="text-muted-foreground py-8 text-center"
                >
                  Keine Rezensionen gefunden.
                </TableCell>
              </TableRow>
            )}
            {filteredReviews.map((r) => (
              <>
                <TableRow
                  key={r.id}
                  className="cursor-pointer"
                  onClick={() => toggleExpand(r)}
                >
                  <TableCell>
                    {expandedId === r.id ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{r.name}</div>
                    {r.email && (
                      <div className="text-muted-foreground text-xs">
                        {r.email}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    {r.title ?? "–"}
                  </TableCell>
                  <TableCell>
                    <StarRating rating={r.rating} />
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">
                    {r.content.length > 60
                      ? r.content.slice(0, 60) + "..."
                      : r.content}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {TARGET_TYPE_LABELS[r.target_type]}
                    </div>
                    {r.target_label && (
                      <div className="text-muted-foreground text-xs">
                        {r.target_label}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`text-xs ${STATUS_COLORS[r.status]}`}
                      variant="secondary"
                    >
                      {STATUS_LABELS[r.status]}
                    </Badge>
                    {r.is_featured && (
                      <Badge variant="default" className="ml-1 text-xs">
                        Featured
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {new Date(r.created_at).toLocaleDateString("de-DE")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div
                      className="flex justify-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {r.status !== "approved" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Genehmigen"
                          onClick={() =>
                            updateReview(r.id, { status: "approved" })
                          }
                          disabled={isPending}
                        >
                          <ThumbsUp className="h-4 w-4 text-green-600" />
                        </Button>
                      )}
                      {r.status !== "rejected" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Ablehnen"
                          onClick={() =>
                            updateReview(r.id, { status: "rejected" })
                          }
                          disabled={isPending}
                        >
                          <ThumbsDown className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        title={
                          r.is_featured
                            ? "Featured entfernen"
                            : "Als Featured markieren"
                        }
                        onClick={() =>
                          updateReview(r.id, {
                            is_featured: !r.is_featured,
                          })
                        }
                        disabled={isPending}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            r.is_featured
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-400"
                          }`}
                        />
                      </Button>
                      {deleteConfirmId === r.id ? (
                        <div className="flex gap-1">
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => handleDelete(r.id)}
                            disabled={isPending}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteConfirmId(r.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>

                {/* Expanded Row */}
                {expandedId === r.id && (
                  <TableRow key={`${r.id}-expanded`}>
                    <TableCell colSpan={9} className="bg-muted/50 px-6 py-4">
                      <div className="grid gap-4">
                        <div>
                          <p className="mb-1 text-sm font-medium">
                            Vollständiger Inhalt:
                          </p>
                          <p className="text-sm whitespace-pre-wrap">
                            {r.content}
                          </p>
                        </div>
                        <div>
                          <Label
                            htmlFor={`admin-note-${r.id}`}
                            className="mb-1 text-sm font-medium"
                          >
                            Admin-Notiz:
                          </Label>
                          <div className="flex gap-2">
                            <Textarea
                              id={`admin-note-${r.id}`}
                              value={adminNotes[r.id] ?? ""}
                              onChange={(e) =>
                                setAdminNotes((prev) => ({
                                  ...prev,
                                  [r.id]: e.target.value,
                                }))
                              }
                              rows={2}
                              className="flex-1"
                              placeholder="Interne Notiz..."
                              onClick={(e) => e.stopPropagation()}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                saveAdminNote(r.id);
                              }}
                              disabled={isPending}
                            >
                              Speichern
                            </Button>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
