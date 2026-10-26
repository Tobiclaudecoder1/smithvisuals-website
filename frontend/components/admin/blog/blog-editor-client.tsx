"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MediaPickerDialog from "@/components/admin/media/media-picker-dialog";
import {
  BLOG_STATUS_COLORS,
  BLOG_STATUS_LABELS,
  type BlogCategory,
  type BlogPost,
  type BlogPostStatus,
} from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import { renderMarkdown } from "@/lib/blog/render-markdown";
import AiSuggestButton from "@/components/admin/ai/ai-suggest-button";
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  ImagePlus,
  Save,
  Send,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

type BlogEditorClientProps = {
  post: BlogPost | null;
  categories: BlogCategory[];
  postCategoryIds: number[];
  savePost: (data: {
    id?: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    cover_image_url: string | null;
    status: string;
    author_name: string | null;
    meta_title: string | null;
    meta_description: string | null;
    reading_time_minutes: number;
    category_ids: number[];
  }) => Promise<{ error: string | null; id?: number }>;
  aiAvailable?: boolean;
  generateExcerpt?: (title: string, content: string) => Promise<{ text: string; error: string | null }>;
  generateMetaTitle?: (title: string) => Promise<{ text: string; error: string | null }>;
  generateMetaDescription?: (title: string, content: string) => Promise<{ text: string; error: string | null }>;
  generateContent?: (title: string, content: string) => Promise<{ text: string; error: string | null }>;
};

const ALL_STATUSES: BlogPostStatus[] = ["draft", "published", "archived"];

function estimateReadingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[äÄ]/g, "ae")
    .replace(/[öÖ]/g, "oe")
    .replace(/[üÜ]/g, "ue")
    .replace(/[ß]/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function BlogEditorClient({
  post,
  categories,
  postCategoryIds,
  savePost,
  aiAvailable,
  generateExcerpt,
  generateMetaTitle,
  generateMetaDescription,
  generateContent,
}: BlogEditorClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isNew = !post;

  // Form state
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugManual, setSlugManual] = useState(!!post);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(post?.cover_image_url ?? "");
  const [status, setStatus] = useState<BlogPostStatus>(post?.status ?? "draft");
  const [authorName, setAuthorName] = useState(post?.author_name ?? "");
  const [metaTitle, setMetaTitle] = useState(post?.meta_title ?? "");
  const [metaDescription, setMetaDescription] = useState(post?.meta_description ?? "");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>(postCategoryIds);

  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"content" | "seo">("content");
  const [showPreview, setShowPreview] = useState(false);
  const previewHtml = useMemo(() => renderMarkdown(content), [content]);

  const handleTitleChange = useCallback(
    (nextTitle: string) => {
      setTitle(nextTitle);
      // Auto-slug from title unless the slug was manually edited
      if (!slugManual && nextTitle) {
        setSlug(slugify(nextTitle));
      }
    },
    [slugManual],
  );

  const readingTime = estimateReadingTime(content);

  const handleSave = useCallback(
    (overrideStatus?: BlogPostStatus) => {
      if (!title.trim()) {
        setError("Titel ist erforderlich");
        return;
      }
      if (!slug.trim()) {
        setError("Slug ist erforderlich");
        return;
      }

      setError(null);
      setSaved(false);

      const finalStatus = overrideStatus ?? status;

      startTransition(async () => {
        const result = await savePost({
          id: post?.id,
          title: title.trim(),
          slug: slug.trim(),
          excerpt: excerpt.trim() || null,
          content,
          cover_image_url: coverImageUrl || null,
          status: finalStatus,
          author_name: authorName.trim() || null,
          meta_title: metaTitle.trim() || null,
          meta_description: metaDescription.trim() || null,
          reading_time_minutes: readingTime,
          category_ids: selectedCategoryIds,
        });

        if (result.error) {
          setError(result.error);
        } else {
          setSaved(true);
          if (overrideStatus) setStatus(finalStatus);
          if (isNew && result.id) {
            router.replace(`/admin/blog/${result.id}`);
          }
          router.refresh();
          setTimeout(() => setSaved(false), 3000);
        }
      });
    },
    [
      title, slug, excerpt, content, coverImageUrl, status,
      authorName, metaTitle, metaDescription, readingTime,
      selectedCategoryIds, post, isNew, savePost, router,
    ],
  );

  // Keyboard shortcut: Ctrl/Cmd+S
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [handleSave]);

  function toggleCategory(id: number) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/admin/blog">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-1 h-4 w-4" />
                Blog
              </Button>
            </Link>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                {isNew ? "Neuer Beitrag" : "Beitrag bearbeiten"}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge className={cn("text-xs", BLOG_STATUS_COLORS[status])}>
                  {BLOG_STATUS_LABELS[status]}
                </Badge>
                {saved && (
                  <span className="text-xs text-green-400">Gespeichert</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {status !== "published" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSave()}
                disabled={isPending}
              >
                <Save className="mr-1 h-4 w-4" />
                {isPending ? "Speichern..." : "Entwurf speichern"}
              </Button>
            )}
            {status === "published" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSave()}
                disabled={isPending}
              >
                <Save className="mr-1 h-4 w-4" />
                {isPending ? "Speichern..." : "Speichern"}
              </Button>
            )}
            {status !== "published" && (
              <Button
                size="sm"
                onClick={() => handleSave("published")}
                disabled={isPending}
              >
                <Send className="mr-1 h-4 w-4" />
                Veröffentlichen
              </Button>
            )}
            {status === "published" && post && (
              <Link href={`/blog/${post.slug}`} target="_blank">
                <Button variant="outline" size="sm">
                  <Eye className="mr-1 h-4 w-4" />
                  Ansehen
                </Button>
              </Link>
            )}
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

      {/* Tabs */}
      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="flex gap-2">
          {(
            [
              { key: "content", label: "Inhalt" },
              { key: "seo", label: "SEO & Meta" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "rounded-md border px-3 py-2 text-sm transition-colors",
                activeTab === tab.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border hover:bg-accent",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main editor */}
        <div className="space-y-6">
          {activeTab === "content" && (
            <>
              {/* Title */}
              <Card>
                <CardContent className="pt-6">
                  <Input
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Beitragstitel..."
                    className="border-0 bg-transparent text-2xl font-semibold placeholder:text-muted-foreground/40 focus-visible:ring-0 px-0"
                  />
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>/blog/</span>
                    <Input
                      value={slug}
                      onChange={(e) => {
                        setSlugManual(true);
                        setSlug(e.target.value);
                      }}
                      className="h-6 border-0 bg-transparent p-0 text-xs focus-visible:ring-0"
                      placeholder="slug..."
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Excerpt */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">Teaser / Excerpt</CardTitle>
                    {aiAvailable && generateExcerpt && (
                      <AiSuggestButton
                        generateAction={() => generateExcerpt(title, content)}
                        onResult={(text) => setExcerpt(text)}
                        disabled={!title}
                      />
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <textarea
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    rows={3}
                    placeholder="Kurze Zusammenfassung für Vorschaukarten..."
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </CardContent>
              </Card>

              {/* Content */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">
                      {showPreview ? "Vorschau" : "Inhalt (Markdown)"}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="flex rounded-md border border-border p-0.5">
                        <button
                          type="button"
                          onClick={() => setShowPreview(false)}
                          className={cn(
                            "rounded px-2 py-1 text-xs font-medium transition-colors",
                            !showPreview
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          Bearbeiten
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPreview(true)}
                          className={cn(
                            "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors",
                            showPreview
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Vorschau
                        </button>
                      </div>
                      {aiAvailable && generateContent && (
                        <AiSuggestButton
                          generateAction={() => generateContent(title, content)}
                          onResult={(text) => setContent((prev) => prev ? prev + "\n\n" + text : text)}
                          label="KI fortsetzen"
                          disabled={!title}
                        />
                      )}
                      <span className="text-xs text-muted-foreground">
                        ~{readingTime} min Lesezeit
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {showPreview ? (
                    content.trim() ? (
                      <div
                        className="blog-content min-h-[24rem] rounded-md border border-border bg-background px-4 py-3"
                        dangerouslySetInnerHTML={{ __html: previewHtml }}
                      />
                    ) : (
                      <div className="flex min-h-[24rem] items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
                        Noch kein Inhalt – wechsle zu „Bearbeiten&quot; und schreibe los.
                      </div>
                    )
                  ) : (
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      rows={24}
                      placeholder="Schreibe deinen Beitrag in Markdown..."
                      className="w-full rounded-md border border-border bg-background px-4 py-3 font-mono text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === "seo" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">SEO & Meta</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="meta-title">Meta Title</Label>
                    {aiAvailable && generateMetaTitle && (
                      <AiSuggestButton
                        generateAction={() => generateMetaTitle(title)}
                        onResult={(text) => setMetaTitle(text)}
                        disabled={!title}
                      />
                    )}
                  </div>
                  <Input
                    id="meta-title"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder={title || "Meta-Titel..."}
                    className="mt-1"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {(metaTitle || title).length}/60 Zeichen
                  </p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="meta-desc">Meta Description</Label>
                    {aiAvailable && generateMetaDescription && (
                      <AiSuggestButton
                        generateAction={() => generateMetaDescription(title, content)}
                        onResult={(text) => setMetaDescription(text)}
                        disabled={!title}
                      />
                    )}
                  </div>
                  <textarea
                    id="meta-desc"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder={excerpt || "Meta-Beschreibung für Suchmaschinen..."}
                    rows={3}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {(metaDescription || excerpt).length}/160 Zeichen
                  </p>
                </div>

                {/* Google Preview */}
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground mb-2">Google Vorschau</p>
                  <p className="text-blue-400 text-base truncate">
                    {metaTitle || title || "Beitragstitel"}
                  </p>
                  <p className="text-xs text-green-400 truncate">
                    ihre-domain.de/blog/{slug || "slug"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {metaDescription || excerpt || "Beschreibung..."}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Cover Image */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Cover-Bild</CardTitle>
            </CardHeader>
            <CardContent>
              {coverImageUrl ? (
                <div className="space-y-2">
                  <div className="relative aspect-video overflow-hidden rounded-lg border border-border">
                    <Image
                      src={coverImageUrl}
                      alt="Cover"
                      fill
                      className="object-cover"
                      sizes="320px"
                    />
                    <button
                      type="button"
                      className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white hover:bg-red-600"
                      onClick={() => setCoverImageUrl("")}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => setMediaPickerOpen(true)}
                  >
                    <ImagePlus className="mr-1 h-3 w-3" />
                    Ersetzen
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setMediaPickerOpen(true)}
                >
                  <ImagePlus className="mr-2 h-4 w-4" />
                  Bild hochladen
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BlogPostStatus)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {BLOG_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              {post?.published_at && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Veröffentlicht am{" "}
                  {new Date(post.published_at).toLocaleDateString("de-DE", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Author */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Autor</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Autorname..."
              />
            </CardContent>
          </Card>

          {/* Categories */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Kategorien</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {categories.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedCategoryIds.includes(cat.id)}
                      onCheckedChange={() => toggleCategory(cat.id)}
                    />
                    {cat.name}
                  </label>
                ))}
                {categories.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Keine Kategorien vorhanden.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <MediaPickerDialog
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        initialFolder="blog"
        mode="image"
        onSelect={(publicUrl) => {
          setCoverImageUrl(publicUrl);
          setMediaPickerOpen(false);
        }}
      />
    </main>
  );
}
