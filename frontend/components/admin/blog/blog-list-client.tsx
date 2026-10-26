"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BLOG_STATUS_COLORS,
  BLOG_STATUS_LABELS,
  type BlogCategory,
  type BlogPost,
  type BlogPostStatus,
} from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Archive,
  ChevronDown,
  Eye,
  FileText,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

type BlogListClientProps = {
  posts: BlogPost[];
  categories: BlogCategory[];
  postCategoryMap: Record<number, number[]>;
  deletePost: (id: number) => Promise<{ error: string | null }>;
  updatePostStatus: (id: number, status: string) => Promise<{ error: string | null }>;
  createCategory: (name: string, slug: string) => Promise<{ error: string | null }>;
  deleteCategory: (id: number) => Promise<{ error: string | null }>;
};

const ALL_STATUSES: BlogPostStatus[] = ["draft", "published", "archived"];

export default function BlogListClient({
  posts,
  categories,
  postCategoryMap,
  deletePost,
  updatePostStatus,
  createCategory,
  deleteCategory,
}: BlogListClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BlogPostStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<number | "all">("all");
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [deleteCatConfirmId, setDeleteCatConfirmId] = useState<number | null>(null);

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (categoryFilter !== "all") {
        const ids = postCategoryMap[post.id] ?? [];
        if (!ids.includes(categoryFilter)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          post.title.toLowerCase().includes(q) ||
          post.excerpt?.toLowerCase().includes(q) ||
          post.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [posts, statusFilter, categoryFilter, searchQuery, postCategoryMap]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: posts.length };
    for (const s of ALL_STATUSES) counts[s] = 0;
    for (const p of posts) counts[p.status] = (counts[p.status] ?? 0) + 1;
    return counts;
  }, [posts]);

  function handleDelete(id: number) {
    setError(null);
    startTransition(async () => {
      const result = await deletePost(id);
      if (result.error) setError(result.error);
      else {
        setDeleteConfirmId(null);
        router.refresh();
      }
    });
  }

  function handleStatusChange(id: number, status: string) {
    setError(null);
    startTransition(async () => {
      const result = await updatePostStatus(id, status);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  function handleCreateCategory() {
    if (!newCatName.trim()) return;
    const slug = newCatName
      .trim()
      .toLowerCase()
      .replace(/[äÄ]/g, "ae")
      .replace(/[öÖ]/g, "oe")
      .replace(/[üÜ]/g, "ue")
      .replace(/[ß]/g, "ss")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    setError(null);
    startTransition(async () => {
      const result = await createCategory(newCatName.trim(), slug);
      if (result.error) setError(result.error);
      else {
        setNewCatName("");
        router.refresh();
      }
    });
  }

  function handleDeleteCategory(id: number) {
    setError(null);
    startTransition(async () => {
      const result = await deleteCategory(id);
      if (result.error) setError(result.error);
      else {
        setDeleteCatConfirmId(null);
        router.refresh();
      }
    });
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
            <h1 className="mt-1 text-2xl font-semibold">Blog</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Erstelle und verwalte Blog-Beiträge.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCategoryManager((v) => !v)}
            >
              <FolderPlus className="mr-2 h-4 w-4" />
              Kategorien
            </Button>
            <Link href="/admin/blog/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Neuer Beitrag
              </Button>
            </Link>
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
          { label: "Gesamt", count: statusCounts.all, color: "" },
          { label: "Veröffentlicht", count: statusCounts.published, color: "text-green-400" },
          { label: "Entwürfe", count: statusCounts.draft, color: "text-yellow-400" },
          { label: "Archiviert", count: statusCounts.archived, color: "text-muted-foreground" },
        ].map((stat) => (
          <article key={stat.label} className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {stat.label}
            </p>
            <p className={cn("mt-2 text-2xl font-semibold", stat.color)}>{stat.count}</p>
          </article>
        ))}
      </section>

      {/* Category Manager */}
      {showCategoryManager && (
        <section className="mt-6 rounded-md border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Kategorien</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-sm"
              >
                <span>{cat.name}</span>
                <span className="text-xs text-muted-foreground">({cat.slug})</span>
                {deleteCatConfirmId === cat.id ? (
                  <>
                    <button
                      className="text-red-400 text-xs"
                      onClick={() => handleDeleteCategory(cat.id)}
                    >
                      Ja
                    </button>
                    <button
                      className="text-xs text-muted-foreground"
                      onClick={() => setDeleteCatConfirmId(null)}
                    >
                      Nein
                    </button>
                  </>
                ) : (
                  <button
                    className="text-muted-foreground hover:text-red-400"
                    onClick={() => setDeleteCatConfirmId(cat.id)}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              placeholder="Neue Kategorie..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="max-w-xs"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateCategory();
              }}
            />
            <Button size="sm" onClick={handleCreateCategory} disabled={isPending || !newCatName.trim()}>
              Hinzufügen
            </Button>
          </div>
        </section>
      )}

      {/* Filters */}
      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Beiträge suchen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <SelectFilter
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as BlogPostStatus | "all")}
            options={[
              { value: "all", label: `Alle (${statusCounts.all})` },
              ...ALL_STATUSES.map((s) => ({
                value: s,
                label: `${BLOG_STATUS_LABELS[s]} (${statusCounts[s] ?? 0})`,
              })),
            ]}
          />

          <SelectFilter
            value={String(categoryFilter)}
            onChange={(v) => setCategoryFilter(v === "all" ? "all" : Number(v))}
            options={[
              { value: "all", label: "Alle Kategorien" },
              ...categories.map((c) => ({ value: String(c.id), label: c.name })),
            ]}
          />
        </div>
      </section>

      {/* Posts List */}
      <section className="mt-6 space-y-3">
        {filteredPosts.length === 0 && (
          <div className="rounded-md border border-border bg-card p-12 text-center text-sm text-muted-foreground">
            {posts.length === 0
              ? "Noch keine Beiträge. Erstelle deinen ersten Blog-Post."
              : "Keine Beiträge zu diesen Filtern gefunden."}
          </div>
        )}

        {filteredPosts.map((post) => {
          const catIds = postCategoryMap[post.id] ?? [];
          const postCategories = catIds
            .map((id) => categoryById.get(id))
            .filter(Boolean) as BlogCategory[];

          return (
            <div
              key={post.id}
              className="group rounded-md border border-border bg-card transition-colors hover:bg-accent/30"
            >
              <div className="flex items-start gap-4 p-4">
                {/* Cover thumbnail */}
                <div className="hidden sm:block h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                  {post.cover_image_url ? (
                    <Image
                      src={post.cover_image_url}
                      alt=""
                      width={128}
                      height={80}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FileText className="h-6 w-6 text-muted-foreground/40" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={cn("text-xs", BLOG_STATUS_COLORS[post.status])}>
                      {BLOG_STATUS_LABELS[post.status]}
                    </Badge>
                    {postCategories.map((cat) => (
                      <Badge
                        key={cat.id}
                        variant="outline"
                        className="text-xs"
                      >
                        {cat.name}
                      </Badge>
                    ))}
                  </div>
                  <h3 className="mt-1 font-medium truncate">{post.title}</h3>
                  {post.excerpt && (
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                      {post.excerpt}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>/{post.slug}</span>
                    {post.author_name && <span>von {post.author_name}</span>}
                    {post.reading_time_minutes > 0 && (
                      <span>{post.reading_time_minutes} min Lesezeit</span>
                    )}
                    <span>
                      {new Date(post.updated_at).toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1">
                  {post.status === "draft" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-green-400 hover:text-green-300"
                      title="Veröffentlichen"
                      onClick={() => handleStatusChange(post.id, "published")}
                      disabled={isPending}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  )}
                  {post.status === "published" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-yellow-400"
                      title="Archivieren"
                      onClick={() => handleStatusChange(post.id, "archived")}
                      disabled={isPending}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                  )}
                  {post.status === "published" && (
                    <Link href={`/blog/${post.slug}`} target="_blank">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        title="Ansehen"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                  <Link href={`/admin/blog/${post.id}`}>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0" title="Bearbeiten">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Link>
                  {deleteConfirmId === post.id ? (
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-7 text-xs"
                        onClick={() => handleDelete(post.id)}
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
                      onClick={() => setDeleteConfirmId(post.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}

// ---------------------------------------------------------------------------

function SelectFilter({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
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
