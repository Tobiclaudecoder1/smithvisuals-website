"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BUG_PRIORITY_COLORS,
  BUG_PRIORITY_LABELS,
  BUG_STATUS_COLORS,
  BUG_STATUS_LABELS,
  type BugCommentRow,
  type BugPriority,
  type BugRow,
  type BugStatus,
} from "@/lib/bugs/types";
import MediaPickerDialog from "@/components/admin/media/media-picker-dialog";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  ImagePlus,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type BugTrackerClientProps = {
  initialBugs: BugRow[];
  createBug: (formData: FormData) => Promise<{ error: string | null; id?: number }>;
  updateBug: (
    id: number,
    updates: Partial<
      Pick<
        BugRow,
        | "title"
        | "description"
        | "screenshot_url"
        | "goal"
        | "priority"
        | "status"
        | "page_url"
        | "browser"
        | "assigned_to"
      >
    >,
  ) => Promise<{ error: string | null }>;
  deleteBug: (id: number) => Promise<{ error: string | null }>;
  addComment: (bugId: number, content: string) => Promise<{ error: string | null }>;
  getComments: (bugId: number) => Promise<{ data: BugCommentRow[]; error: string | null }>;
};

type View = "list" | "create" | "detail";

const ALL_STATUSES: BugStatus[] = ["open", "in_progress", "resolved", "closed", "wont_fix"];
const ALL_PRIORITIES: BugPriority[] = ["critical", "high", "medium", "low"];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function BugTrackerClient({
  initialBugs,
  createBug,
  updateBug,
  deleteBug,
  addComment,
  getComments,
}: BugTrackerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // View state
  const [view, setView] = useState<View>("list");
  const [selectedBugId, setSelectedBugId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BugStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<BugPriority | "all">("all");

  // Comments
  const [comments, setComments] = useState<BugCommentRow[]>([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);

  // Delete confirmation
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // Inline editing
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Media picker
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<"create" | "detail">("create");
  const [createScreenshotUrl, setCreateScreenshotUrl] = useState("");

  const selectedBug = useMemo(
    () => initialBugs.find((b) => b.id === selectedBugId) ?? null,
    [initialBugs, selectedBugId],
  );

  const filteredBugs = useMemo(() => {
    return initialBugs.filter((bug) => {
      if (statusFilter !== "all" && bug.status !== statusFilter) return false;
      if (priorityFilter !== "all" && bug.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          bug.title.toLowerCase().includes(q) ||
          bug.description?.toLowerCase().includes(q) ||
          bug.page_url?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialBugs, statusFilter, priorityFilter, searchQuery]);

  const openBugDetail = useCallback(
    async (bugId: number) => {
      setSelectedBugId(bugId);
      setView("detail");
      setError(null);
      setLoadingComments(true);
      const result = await getComments(bugId);
      setComments(result.data);
      setLoadingComments(false);
    },
    [getComments],
  );

  const handleCreate = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      const form = e.currentTarget;
      const formData = new FormData(form);

      startTransition(async () => {
        const result = await createBug(formData);
        if (result.error) {
          setError(result.error);
        } else {
          form.reset();
          setCreateScreenshotUrl("");
          setView("list");
          router.refresh();
        }
      });
    },
    [createBug, router],
  );

  const handleStatusChange = useCallback(
    async (bugId: number, status: BugStatus) => {
      setError(null);
      startTransition(async () => {
        const result = await updateBug(bugId, { status });
        if (result.error) setError(result.error);
        else router.refresh();
      });
    },
    [updateBug, router],
  );

  const handlePriorityChange = useCallback(
    async (bugId: number, priority: BugPriority) => {
      setError(null);
      startTransition(async () => {
        const result = await updateBug(bugId, { priority });
        if (result.error) setError(result.error);
        else router.refresh();
      });
    },
    [updateBug, router],
  );

  const handleFieldSave = useCallback(
    async (bugId: number, field: string, value: string) => {
      setError(null);
      startTransition(async () => {
        const result = await updateBug(bugId, { [field]: value || null });
        if (result.error) setError(result.error);
        else {
          setEditingField(null);
          router.refresh();
        }
      });
    },
    [updateBug, router],
  );

  const handleDelete = useCallback(
    async (bugId: number) => {
      setError(null);
      startTransition(async () => {
        const result = await deleteBug(bugId);
        if (result.error) setError(result.error);
        else {
          setDeleteConfirmId(null);
          setView("list");
          setSelectedBugId(null);
          router.refresh();
        }
      });
    },
    [deleteBug, router],
  );

  const handleAddComment = useCallback(
    async (bugId: number) => {
      if (!commentText.trim()) return;
      setError(null);
      startTransition(async () => {
        const result = await addComment(bugId, commentText);
        if (result.error) {
          setError(result.error);
        } else {
          setCommentText("");
          const fresh = await getComments(bugId);
          setComments(fresh.data);
          router.refresh();
        }
      });
    },
    [addComment, getComments, commentText, router],
  );

  // Counts for status badges
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: initialBugs.length };
    for (const s of ALL_STATUSES) counts[s] = 0;
    for (const b of initialBugs) counts[b.status] = (counts[b.status] ?? 0) + 1;
    return counts;
  }, [initialBugs]);

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
            <h1 className="mt-1 text-2xl font-semibold">Bug Tracker</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Fehler erfassen, aktualisieren und kommentieren.
            </p>
          </div>
          {view === "list" && (
            <Button onClick={() => { setView("create"); setError(null); }}>
              <Plus className="mr-2 h-4 w-4" />
              Neuer Bug
            </Button>
          )}
          {view !== "list" && (
            <Button
              variant="outline"
              onClick={() => {
                setView("list");
                setSelectedBugId(null);
                setError(null);
              }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to List
            </Button>
          )}
        </div>
      </section>

      {/* Error banner */}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
          <button className="ml-auto" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* List View */}
      {view === "list" && (
        <>
          {/* Filters */}
          <section className="mt-6 rounded-md border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Bugs durchsuchen …"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <SelectFilter
                label="Status"
                value={statusFilter}
                onChange={(v) => setStatusFilter(v as BugStatus | "all")}
                options={[
                  { value: "all", label: `Alle (${statusCounts.all})` },
                  ...ALL_STATUSES.map((s) => ({
                    value: s,
                    label: `${BUG_STATUS_LABELS[s]} (${statusCounts[s] ?? 0})`,
                  })),
                ]}
              />

              <SelectFilter
                label="Priorität"
                value={priorityFilter}
                onChange={(v) => setPriorityFilter(v as BugPriority | "all")}
                options={[
                  { value: "all", label: "Alle" },
                  ...ALL_PRIORITIES.map((p) => ({
                    value: p,
                    label: BUG_PRIORITY_LABELS[p],
                  })),
                ]}
              />
            </div>
          </section>

          {/* Bug List */}
          <section className="mt-6 space-y-3">
            {filteredBugs.length === 0 && (
              <div className="rounded-md border border-border bg-card p-12 text-center text-sm text-muted-foreground">
                {initialBugs.length === 0
                  ? "Noch keine Bugs erfasst. Oben einen anlegen."
                  : "Keine Bugs passen zu den Filtern."}
              </div>
            )}
            {filteredBugs.map((bug) => (
              <button
                key={bug.id}
                type="button"
                onClick={() => openBugDetail(bug.id)}
                className="w-full rounded-md border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">#{bug.id}</span>
                      <Badge className={cn("text-xs", BUG_PRIORITY_COLORS[bug.priority])}>
                        {BUG_PRIORITY_LABELS[bug.priority]}
                      </Badge>
                      <Badge className={cn("text-xs", BUG_STATUS_COLORS[bug.status])}>
                        {BUG_STATUS_LABELS[bug.status]}
                      </Badge>
                    </div>
                    <h3 className="mt-1 font-medium truncate">{bug.title}</h3>
                    {bug.description && (
                      <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                        {bug.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {bug.page_url && (
                        <span className="flex items-center gap-1">
                          <ExternalLink className="h-3 w-3" />
                          {bug.page_url}
                        </span>
                      )}
                      <span>
                        {new Date(bug.created_at).toLocaleDateString("de-DE", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </section>
        </>
      )}

      {/* Create View */}
      {view === "create" && (
        <section className="mt-6 rounded-md border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Neuer Bug</h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="title">Titel *</Label>
              <Input id="title" name="title" required className="mt-1" placeholder="Titel des Bugs …" />
            </div>

            <div>
              <Label htmlFor="description">Beschreibung</Label>
              <textarea
                id="description"
                name="description"
                rows={4}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Bug beschreiben …"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="goal">Ziel / Erwartetes Verhalten</Label>
                <textarea
                  id="goal"
                  name="goal"
                  rows={2}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="What should happen instead?"
                />
              </div>

              <div>
                <Label>Screenshot</Label>
                <input type="hidden" name="screenshot_url" value={createScreenshotUrl} />
                {createScreenshotUrl ? (
                  <div className="mt-1 space-y-2">
                    <div className="relative overflow-hidden rounded-lg border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={createScreenshotUrl}
                        alt="Screenshot"
                        className="max-h-40 w-full object-contain"
                      />
                      <button
                        type="button"
                        className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white hover:bg-red-600"
                        onClick={() => setCreateScreenshotUrl("")}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-1 w-full"
                    onClick={() => {
                      setMediaPickerTarget("create");
                      setMediaPickerOpen(true);
                    }}
                  >
                    <ImagePlus className="mr-2 h-4 w-4" />
                    Screenshot hochladen
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="priority">Priorität</Label>
                <select
                  id="priority"
                  name="priority"
                  defaultValue="medium"
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {ALL_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {BUG_PRIORITY_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="page_url">Seiten-URL</Label>
                <Input
                  id="page_url"
                  name="page_url"
                  className="mt-1"
                  placeholder="/admin/bugs"
                />
              </div>

              <div>
                <Label htmlFor="browser">Browser</Label>
                <Input
                  id="browser"
                  name="browser"
                  className="mt-1"
                  placeholder="Chrome 120, Safari 17..."
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? "Erstellen..." : "Bug erstellen"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setView("list")}>
                Abbrechen
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Detail View */}
      {view === "detail" && selectedBug && (
        <div className="mt-6 space-y-6">
          {/* Bug Header */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">#{selectedBug.id}</span>
                    <span className="text-muted-foreground">
                      Erstellt:{" "}
                      {new Date(selectedBug.created_at).toLocaleString("de-DE")}
                    </span>
                  </div>
                  {editingField === "title" ? (
                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="text-xl font-semibold"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleFieldSave(selectedBug.id, "title", editValue);
                          if (e.key === "Escape") setEditingField(null);
                        }}
                      />
                      <Button
                        size="sm"
                        onClick={() => handleFieldSave(selectedBug.id, "title", editValue)}
                        disabled={isPending}
                      >
                        Speichern
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingField(null)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <CardTitle
                      className="mt-2 cursor-pointer hover:text-primary transition-colors"
                      onClick={() => {
                        setEditingField("title");
                        setEditValue(selectedBug.title);
                      }}
                    >
                      {selectedBug.title}
                    </CardTitle>
                  )}
                </div>

                {/* Delete button */}
                {deleteConfirmId === selectedBug.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-red-400">Wirklich löschen?</span>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(selectedBug.id)}
                      disabled={isPending}
                    >
                      Ja, löschen
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setDeleteConfirmId(null)}>
                      Nein
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-400 hover:text-red-300 hover:border-red-400/50"
                    onClick={() => setDeleteConfirmId(selectedBug.id)}
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Löschen
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Status & Priority selectors */}
              <div className="flex flex-wrap gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {ALL_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleStatusChange(selectedBug.id, s)}
                        disabled={isPending}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                          selectedBug.status === s
                            ? BUG_STATUS_COLORS[s]
                            : "bg-muted/50 text-muted-foreground hover:bg-muted",
                        )}
                      >
                        {BUG_STATUS_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground">Priorität</Label>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {ALL_PRIORITIES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePriorityChange(selectedBug.id, p)}
                        disabled={isPending}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                          selectedBug.priority === p
                            ? BUG_PRIORITY_COLORS[p]
                            : "bg-muted/50 text-muted-foreground hover:bg-muted",
                        )}
                      >
                        {BUG_PRIORITY_LABELS[p]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Description */}
              <EditableField
                label="Beschreibung"
                value={selectedBug.description}
                field="description"
                bugId={selectedBug.id}
                editingField={editingField}
                editValue={editValue}
                setEditingField={setEditingField}
                setEditValue={setEditValue}
                onSave={handleFieldSave}
                isPending={isPending}
                multiline
              />

              {/* Goal */}
              <EditableField
                label="Ziel / Erwartetes Verhalten"
                value={selectedBug.goal}
                field="goal"
                bugId={selectedBug.id}
                editingField={editingField}
                editValue={editValue}
                setEditingField={setEditingField}
                setEditValue={setEditValue}
                onSave={handleFieldSave}
                isPending={isPending}
                multiline
              />

              {/* Meta fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <EditableField
                  label="Seiten-URL"
                  value={selectedBug.page_url}
                  field="page_url"
                  bugId={selectedBug.id}
                  editingField={editingField}
                  editValue={editValue}
                  setEditingField={setEditingField}
                  setEditValue={setEditValue}
                  onSave={handleFieldSave}
                  isPending={isPending}
                />
                <EditableField
                  label="Browser"
                  value={selectedBug.browser}
                  field="browser"
                  bugId={selectedBug.id}
                  editingField={editingField}
                  editValue={editValue}
                  setEditingField={setEditingField}
                  setEditValue={setEditValue}
                  onSave={handleFieldSave}
                  isPending={isPending}
                />
              </div>

              {/* Screenshot */}
              <div>
                <Label className="text-xs text-muted-foreground">Screenshot</Label>
                {selectedBug.screenshot_url ? (
                  <div className="mt-1 space-y-2">
                    <div className="relative overflow-hidden rounded-lg border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedBug.screenshot_url}
                        alt="Bug screenshot"
                        className="max-h-96 w-full object-contain"
                      />
                      <button
                        type="button"
                        className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white hover:bg-red-600"
                        onClick={() => handleFieldSave(selectedBug.id, "screenshot_url", "")}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setMediaPickerTarget("detail");
                        setMediaPickerOpen(true);
                      }}
                    >
                      <ImagePlus className="mr-1 h-3 w-3" />
                      Ersetzen
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="mt-1"
                    onClick={() => {
                      setMediaPickerTarget("detail");
                      setMediaPickerOpen(true);
                    }}
                  >
                    <ImagePlus className="mr-2 h-4 w-4" />
                    Screenshot hochladen
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4" />
                Kommentare ({comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingComments && (
                <p className="text-sm text-muted-foreground">Lade Kommentare...</p>
              )}

              {!loadingComments && comments.length === 0 && (
                <p className="text-sm text-muted-foreground">Noch keine Kommentare.</p>
              )}

              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-lg border border-border bg-muted/30 p-3"
                >
                  <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleString("de-DE")}
                  </p>
                </div>
              ))}

              {/* Add comment */}
              <div className="flex gap-2">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Kommentar schreiben..."
                  rows={2}
                  className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      handleAddComment(selectedBug.id);
                    }
                  }}
                />
                <Button
                  size="sm"
                  className="self-end"
                  onClick={() => handleAddComment(selectedBug.id)}
                  disabled={isPending || !commentText.trim()}
                >
                  Senden
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Media Picker Dialog */}
      <MediaPickerDialog
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        initialFolder="bugs"
        mode="image"
        onSelect={(publicUrl) => {
          if (mediaPickerTarget === "create") {
            setCreateScreenshotUrl(publicUrl);
          } else if (selectedBug) {
            handleFieldSave(selectedBug.id, "screenshot_url", publicUrl);
          }
          setMediaPickerOpen(false);
        }}
      />
    </main>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SelectFilter({
  label: _label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-md border border-border bg-background py-2 pl-3 pr-8 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

function EditableField({
  label,
  value,
  field,
  bugId,
  editingField,
  editValue,
  setEditingField,
  setEditValue,
  onSave,
  isPending,
  multiline = false,
}: {
  label: string;
  value: string | null;
  field: string;
  bugId: number;
  editingField: string | null;
  editValue: string;
  setEditingField: (f: string | null) => void;
  setEditValue: (v: string) => void;
  onSave: (bugId: number, field: string, value: string) => void;
  isPending: boolean;
  multiline?: boolean;
}) {
  const isEditing = editingField === field;

  if (isEditing) {
    return (
      <div>
        <Label className="text-xs text-muted-foreground">{label}</Label>
        {multiline ? (
          <textarea
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditingField(null);
            }}
          />
        ) : (
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="mt-1"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") onSave(bugId, field, editValue);
              if (e.key === "Escape") setEditingField(null);
            }}
          />
        )}
        <div className="mt-1 flex gap-2">
          <Button
            size="sm"
            onClick={() => onSave(bugId, field, editValue)}
            disabled={isPending}
          >
            Speichern
          </Button>
          <Button size="sm" variant="outline" onClick={() => setEditingField(null)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <p
        className={cn(
          "mt-1 cursor-pointer rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted",
          value ? "" : "text-muted-foreground italic",
        )}
        onClick={() => {
          setEditingField(field);
          setEditValue(value ?? "");
        }}
      >
        {value || "Click to add..."}
      </p>
    </div>
  );
}
