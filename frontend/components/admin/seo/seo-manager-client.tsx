"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MediaPickerDialog from "@/components/admin/media/media-picker-dialog";
import type { PageSeo } from "@/lib/seo/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import AiSuggestButton from "@/components/admin/ai/ai-suggest-button";
import { Switch } from "@/components/ui/switch";
import type { SitemapConfig } from "@/lib/seo/sitemap-config";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

type DetectedRoute = {
  route: string;
  label: string;
  source: "static" | "builder" | "service" | "blog";
};

const SOURCE_LABELS: Record<DetectedRoute["source"], string> = {
  static: "Seite",
  builder: "Builder",
  service: "Service",
  blog: "Blog",
};

const SOURCE_COLORS: Record<DetectedRoute["source"], string> = {
  static: "bg-blue-500/20 text-blue-400",
  builder: "bg-purple-500/20 text-purple-400",
  service: "bg-orange-500/20 text-orange-400",
  blog: "bg-green-500/20 text-green-400",
};

type SeoManagerClientProps = {
  entries: PageSeo[];
  detectedRoutes: DetectedRoute[];
  saveSeo: (
    entry: Omit<PageSeo, "id" | "updated_at"> & { id?: number },
  ) => Promise<{ error: string | null }>;
  deleteSeo: (id: number) => Promise<{ error: string | null }>;
  aiAvailable?: boolean;
  generateTitle?: (route: string, label: string) => Promise<{ text: string; error: string | null }>;
  generateDescription?: (route: string, label: string, title?: string) => Promise<{ text: string; error: string | null }>;
  sitemapConfig: SitemapConfig;
  saveSitemapConfig: (config: SitemapConfig) => Promise<{ error: string | null }>;
  revalidateSitemap: () => Promise<void>;
};

type EditEntry = {
  id?: number;
  route: string;
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
  canonical_url: string;
  no_index: boolean;
  focus_keyword: string;
  focus_keyword_synonyms: string;
  robots_meta: string;
  schema_type: string;
};

const SCHEMA_TYPES = [
  "Article",
  "WebPage",
  "Product",
  "FAQPage",
  "LocalBusiness",
  "Organization",
  "Person",
  "Service",
  "Event",
  "BlogPosting",
  "BreadcrumbList",
] as const;

function emptyEntry(): EditEntry {
  return {
    route: "/",
    meta_title: "",
    meta_description: "",
    og_title: "",
    og_description: "",
    og_image_url: "",
    canonical_url: "",
    no_index: false,
    focus_keyword: "",
    focus_keyword_synonyms: "",
    robots_meta: "",
    schema_type: "",
  };
}

function toEditEntry(e: PageSeo): EditEntry {
  return {
    id: e.id,
    route: e.route,
    meta_title: e.meta_title ?? "",
    meta_description: e.meta_description ?? "",
    og_title: e.og_title ?? "",
    og_description: e.og_description ?? "",
    og_image_url: e.og_image_url ?? "",
    canonical_url: e.canonical_url ?? "",
    no_index: e.no_index,
    focus_keyword: e.focus_keyword ?? "",
    focus_keyword_synonyms: e.focus_keyword_synonyms ?? "",
    robots_meta: e.robots_meta ?? "",
    schema_type: e.schema_type ?? "",
  };
}

export default function SeoManagerClient({
  entries,
  detectedRoutes,
  saveSeo,
  deleteSeo,
  aiAvailable,
  generateTitle,
  generateDescription,
  sitemapConfig: initialSitemapConfig,
  saveSitemapConfig,
  revalidateSitemap,
}: SeoManagerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | "new" | null>(null);
  const [editEntry, setEditEntry] = useState<EditEntry>(emptyEntry());
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  // Sitemap config state
  const [smConfig, setSmConfig] = useState<SitemapConfig>(initialSitemapConfig);
  const [smSaved, setSmSaved] = useState(false);
  const [smRevalidating, setSmRevalidating] = useState(false);
  const [smPending, startSmTransition] = useTransition();
  const [newExclude, setNewExclude] = useState("");
  const [newDisallow, setNewDisallow] = useState("");

  // Build merged route list: detected routes + existing SEO entries
  type MergedRoute = {
    route: string;
    label: string;
    source: DetectedRoute["source"] | "custom";
    seoEntry: PageSeo | null;
    hasSeo: boolean;
  };

  const mergedRoutes = useMemo(() => {
    const seoByRoute = new Map(entries.map((e) => [e.route, e]));
    const result: MergedRoute[] = [];
    const seenRoutes = new Set<string>();

    // Add all detected routes
    for (const dr of detectedRoutes) {
      seenRoutes.add(dr.route);
      result.push({
        route: dr.route,
        label: dr.label,
        source: dr.source,
        seoEntry: seoByRoute.get(dr.route) ?? null,
        hasSeo: seoByRoute.has(dr.route),
      });
    }

    // Add SEO entries that don't match any detected route (custom)
    for (const e of entries) {
      if (!seenRoutes.has(e.route)) {
        result.push({
          route: e.route,
          label: e.meta_title ?? e.route,
          source: "custom",
          seoEntry: e,
          hasSeo: true,
        });
      }
    }

    return result;
  }, [entries, detectedRoutes]);

  const filteredRoutes = useMemo(() => {
    if (!searchQuery.trim()) return mergedRoutes;
    const q = searchQuery.toLowerCase();
    return mergedRoutes.filter(
      (r) =>
        r.route.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.seoEntry?.meta_title?.toLowerCase().includes(q) ||
        r.seoEntry?.meta_description?.toLowerCase().includes(q),
    );
  }, [mergedRoutes, searchQuery]);

  function selectRoute(merged: MergedRoute) {
    if (merged.seoEntry) {
      setSelectedId(merged.seoEntry.id);
      setEditEntry(toEditEntry(merged.seoEntry));
    } else {
      // Create new SEO entry for this detected route
      setSelectedId("new");
      setEditEntry({ ...emptyEntry(), route: merged.route });
    }
    setError(null);
    setSaved(false);
  }

  function startNew() {
    setSelectedId("new");
    setEditEntry(emptyEntry());
    setError(null);
    setSaved(false);
  }

  function handleSave() {
    if (!editEntry.route.trim() || !editEntry.route.startsWith("/")) {
      setError("Route muss mit / beginnen");
      return;
    }
    setError(null);
    setSaved(false);

    startTransition(async () => {
      const result = await saveSeo({
        id: typeof selectedId === "number" ? selectedId : undefined,
        route: editEntry.route.trim(),
        meta_title: editEntry.meta_title || null,
        meta_description: editEntry.meta_description || null,
        og_title: editEntry.og_title || null,
        og_description: editEntry.og_description || null,
        og_image_url: editEntry.og_image_url || null,
        canonical_url: editEntry.canonical_url || null,
        no_index: editEntry.no_index,
        structured_data: null,
        focus_keyword: editEntry.focus_keyword || null,
        focus_keyword_synonyms: editEntry.focus_keyword_synonyms || null,
        robots_meta: editEntry.robots_meta || null,
        schema_type: editEntry.schema_type || null,
      });
      if (result.error) {
        setError(result.error);
      } else {
        setSaved(true);
        router.refresh();
        setTimeout(() => setSaved(false), 3000);
      }
    });
  }

  function handleDelete(id: number) {
    setError(null);
    startTransition(async () => {
      const result = await deleteSeo(id);
      if (result.error) {
        setError(result.error);
      } else {
        setDeleteConfirmId(null);
        setSelectedId(null);
        router.refresh();
      }
    });
  }

  function updateField<K extends keyof EditEntry>(key: K, value: EditEntry[K]) {
    setEditEntry((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
            <h1 className="mt-1 text-2xl font-semibold">SEO-Manager</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Meta-Daten pro Seite verwalten — Title, Description, Open Graph, Indexierung.
            </p>
          </div>
          <Button onClick={startNew}>
            <Plus className="mr-2 h-4 w-4" />
            Neue Seite
          </Button>
        </div>
      </section>

      {/* Sitemap & Robots Configuration */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Sitemap Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Sitemap</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open("/sitemap.xml", "_blank")}
                >
                  <ExternalLink className="mr-1 h-3 w-3" />
                  Anzeigen
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={smRevalidating}
                  onClick={async () => {
                    setSmRevalidating(true);
                    await revalidateSitemap();
                    router.refresh();
                    setSmRevalidating(false);
                  }}
                >
                  {smRevalidating ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-1 h-3 w-3" />
                  )}
                  Neu generieren
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Switch
                  checked={smConfig.includeBlog}
                  onCheckedChange={(v) => setSmConfig((c) => ({ ...c, includeBlog: v }))}
                />
                Blog-Beiträge einbeziehen
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Switch
                  checked={smConfig.includeServices}
                  onCheckedChange={(v) => setSmConfig((c) => ({ ...c, includeServices: v }))}
                />
                Service-Seiten einbeziehen
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Switch
                  checked={smConfig.includeBuilderPages}
                  onCheckedChange={(v) => setSmConfig((c) => ({ ...c, includeBuilderPages: v }))}
                />
                Builder-Seiten einbeziehen
              </label>
            </div>

            <div>
              <Label>Standard Update-Frequenz</Label>
              <Select
                value={smConfig.defaultChangeFreq}
                onValueChange={(v) =>
                  setSmConfig((c) => ({ ...c, defaultChangeFreq: v as SitemapConfig["defaultChangeFreq"] }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Täglich</SelectItem>
                  <SelectItem value="weekly">Wöchentlich</SelectItem>
                  <SelectItem value="monthly">Monatlich</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Ausgeschlossene Pfade</Label>
              <p className="text-xs text-muted-foreground mb-2">
                Zusätzlich zu noIndex-Seiten aus der Sitemap ausschließen
              </p>
              <div className="space-y-1">
                {smConfig.excludePaths.map((p) => (
                  <div key={p} className="flex items-center gap-2 text-sm">
                    <code className="flex-1 rounded bg-muted px-2 py-1 text-xs font-mono">{p}</code>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-red-400"
                      onClick={() =>
                        setSmConfig((c) => ({
                          ...c,
                          excludePaths: c.excludePaths.filter((x) => x !== p),
                        }))
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <Input
                  value={newExclude}
                  onChange={(e) => setNewExclude(e.target.value)}
                  placeholder="/pfad"
                  className="font-mono text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newExclude.trim().startsWith("/")) {
                      setSmConfig((c) => ({
                        ...c,
                        excludePaths: [...c.excludePaths, newExclude.trim()],
                      }));
                      setNewExclude("");
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!newExclude.trim().startsWith("/")}
                  onClick={() => {
                    if (newExclude.trim().startsWith("/")) {
                      setSmConfig((c) => ({
                        ...c,
                        excludePaths: [...c.excludePaths, newExclude.trim()],
                      }));
                      setNewExclude("");
                    }
                  }}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Robots.txt Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">robots.txt</CardTitle>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open("/robots.txt", "_blank")}
              >
                <ExternalLink className="mr-1 h-3 w-3" />
                Anzeigen
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Blockierte Pfade (Disallow)</Label>
              <p className="text-xs text-muted-foreground mb-2">
                Diese Pfade werden für Suchmaschinen-Crawler gesperrt
              </p>
              <div className="space-y-1">
                {smConfig.robotsDisallow.map((p) => (
                  <div key={p} className="flex items-center gap-2 text-sm">
                    <code className="flex-1 rounded bg-muted px-2 py-1 text-xs font-mono">{p}</code>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-red-400"
                      onClick={() =>
                        setSmConfig((c) => ({
                          ...c,
                          robotsDisallow: c.robotsDisallow.filter((x) => x !== p),
                        }))
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <Input
                  value={newDisallow}
                  onChange={(e) => setNewDisallow(e.target.value)}
                  placeholder="/pfad/"
                  className="font-mono text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newDisallow.trim().startsWith("/")) {
                      setSmConfig((c) => ({
                        ...c,
                        robotsDisallow: [...c.robotsDisallow, newDisallow.trim()],
                      }));
                      setNewDisallow("");
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!newDisallow.trim().startsWith("/")}
                  onClick={() => {
                    if (newDisallow.trim().startsWith("/")) {
                      setSmConfig((c) => ({
                        ...c,
                        robotsDisallow: [...c.robotsDisallow, newDisallow.trim()],
                      }));
                      setNewDisallow("");
                    }
                  }}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Robots Preview */}
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-xs text-muted-foreground mb-2">Vorschau</p>
              <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
{`User-agent: *
Allow: /
${smConfig.robotsDisallow.map((d) => `Disallow: ${d}`).join("\n")}

Sitemap: [site-url]/sitemap.xml`}
              </pre>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save Sitemap Config Button */}
      <div className="mt-4 flex items-center gap-3">
        <Button
          onClick={() => {
            startSmTransition(async () => {
              const result = await saveSitemapConfig(smConfig);
              if (result.error) {
                setError(result.error);
              } else {
                setSmSaved(true);
                // Also revalidate sitemap after config save
                await revalidateSitemap();
                router.refresh();
                setTimeout(() => setSmSaved(false), 3000);
              }
            });
          }}
          disabled={smPending}
        >
          <Save className="mr-2 h-4 w-4" />
          {smPending ? "Speichern..." : "Sitemap-Einstellungen speichern"}
        </Button>
        {smSaved && (
          <span className="flex items-center gap-1 text-xs text-green-400">
            <CheckCircle2 className="h-3 w-3" />
            Gespeichert & Sitemap neu generiert
          </span>
        )}
      </div>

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

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Route list */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Routen suchen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            {mergedRoutes.length} Routen erkannt · {entries.length} mit SEO
          </p>

          <div className="max-h-[calc(100vh-22rem)] space-y-1 overflow-y-auto">
            {filteredRoutes.map((merged) => {
              const isSelected =
                (merged.seoEntry && selectedId === merged.seoEntry.id) ||
                (selectedId === "new" && editEntry.route === merged.route);

              return (
                <button
                  key={merged.route}
                  type="button"
                  onClick={() => selectRoute(merged)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                    isSelected
                      ? "border-primary bg-primary/10"
                      : merged.hasSeo
                        ? "border-border hover:bg-accent/50"
                        : "border-dashed border-border/60 hover:bg-accent/30",
                  )}
                >
                  <Globe
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      merged.hasSeo ? "text-green-400" : "text-muted-foreground/40",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-mono text-xs">{merged.route}</p>
                      <Badge
                        className={cn(
                          "text-[9px] shrink-0 px-1 py-0",
                          merged.source === "custom"
                            ? "bg-muted text-muted-foreground"
                            : SOURCE_COLORS[merged.source],
                        )}
                      >
                        {merged.source === "custom" ? "Custom" : SOURCE_LABELS[merged.source]}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {merged.seoEntry?.meta_title ?? merged.label}
                    </p>
                  </div>
                  {!merged.hasSeo && (
                    <Badge variant="outline" className="text-[9px] shrink-0 border-dashed text-muted-foreground">
                      kein SEO
                    </Badge>
                  )}
                  {merged.seoEntry?.no_index && (
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      noindex
                    </Badge>
                  )}
                </button>
              );
            })}

            {filteredRoutes.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Keine Routen gefunden.
              </p>
            )}
          </div>
        </div>

        {/* Editor */}
        {selectedId !== null ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {selectedId === "new" ? "Neue Seite" : "SEO bearbeiten"}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {saved && (
                      <span className="flex items-center gap-1 text-xs text-green-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Gespeichert
                      </span>
                    )}
                    <Button size="sm" onClick={handleSave} disabled={isPending}>
                      <Save className="mr-1 h-4 w-4" />
                      {isPending ? "Speichern..." : "Speichern"}
                    </Button>
                    {typeof selectedId === "number" && (
                      deleteConfirmId === selectedId ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(selectedId)}
                            disabled={isPending}
                          >
                            Ja
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            Nein
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-400"
                          onClick={() => setDeleteConfirmId(selectedId)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Route */}
                <div>
                  <Label htmlFor="seo-route">Route *</Label>
                  <Input
                    id="seo-route"
                    value={editEntry.route}
                    onChange={(e) => updateField("route", e.target.value)}
                    placeholder="/prices"
                    className="mt-1 font-mono"
                    disabled={typeof selectedId === "number"}
                  />
                </div>

                {/* Meta Title */}
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="seo-title">Meta Title</Label>
                    {aiAvailable && generateTitle && (
                      <AiSuggestButton
                        generateAction={() =>
                          generateTitle(editEntry.route, editEntry.route)
                        }
                        onResult={(text) => updateField("meta_title", text)}
                      />
                    )}
                  </div>
                  <Input
                    id="seo-title"
                    value={editEntry.meta_title}
                    onChange={(e) => updateField("meta_title", e.target.value)}
                    placeholder="Seitentitel | Physiques Unlimited"
                    className="mt-1"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {editEntry.meta_title.length}/60 Zeichen
                  </p>
                </div>

                {/* Meta Description */}
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="seo-desc">Meta Description</Label>
                    {aiAvailable && generateDescription && (
                      <AiSuggestButton
                        generateAction={() =>
                          generateDescription(editEntry.route, editEntry.route, editEntry.meta_title || undefined)
                        }
                        onResult={(text) => updateField("meta_description", text)}
                      />
                    )}
                  </div>
                  <textarea
                    id="seo-desc"
                    value={editEntry.meta_description}
                    onChange={(e) => updateField("meta_description", e.target.value)}
                    placeholder="Kurze Beschreibung für Suchmaschinen..."
                    rows={3}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {editEntry.meta_description.length}/160 Zeichen
                  </p>
                </div>

                {/* Google Preview */}
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground mb-2">Google Vorschau</p>
                  <p className="text-blue-400 text-base truncate">
                    {editEntry.meta_title || "Seitentitel"}
                  </p>
                  <p className="text-xs text-green-400 truncate">
                    ihre-domain.de{editEntry.route}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {editEntry.meta_description || "Meta Description..."}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Focus Keyword & SEO Score */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Focus Keyword</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="seo-focus-keyword">Fokus-Keyword</Label>
                  <Input
                    id="seo-focus-keyword"
                    value={editEntry.focus_keyword}
                    onChange={(e) => updateField("focus_keyword", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="seo-synonyms">Synonyme (kommagetrennt)</Label>
                  <Input
                    id="seo-synonyms"
                    value={editEntry.focus_keyword_synonyms}
                    onChange={(e) => updateField("focus_keyword_synonyms", e.target.value)}
                    className="mt-1"
                  />
                </div>

                {editEntry.focus_keyword.trim() && (
                  <SeoScoreIndicator
                    title={editEntry.meta_title}
                    description={editEntry.meta_description}
                    keyword={editEntry.focus_keyword}
                  />
                )}
              </CardContent>
            </Card>

            {/* Open Graph */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Open Graph (Social Media)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>OG Title</Label>
                  <Input
                    value={editEntry.og_title}
                    onChange={(e) => updateField("og_title", e.target.value)}
                    placeholder="Gleich wie Meta Title"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>OG Description</Label>
                  <textarea
                    value={editEntry.og_description}
                    onChange={(e) => updateField("og_description", e.target.value)}
                    placeholder="Gleich wie Meta Description"
                    rows={2}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div>
                  <Label>OG Image</Label>
                  {editEntry.og_image_url ? (
                    <div className="mt-1 space-y-2">
                      <div className="relative aspect-1200/630 max-w-sm overflow-hidden rounded-lg border border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={editEntry.og_image_url}
                          alt="OG Preview"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white hover:bg-red-600"
                          onClick={() => updateField("og_image_url", "")}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      className="mt-1"
                      onClick={() => setMediaPickerOpen(true)}
                    >
                      <ImagePlus className="mr-2 h-4 w-4" />
                      Bild wählen
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Advanced */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Erweitert</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Canonical URL</Label>
                  <Input
                    value={editEntry.canonical_url}
                    onChange={(e) => updateField("canonical_url", e.target.value)}
                    placeholder="https://ihre-domain.de/..."
                    className="mt-1"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={editEntry.no_index}
                    onCheckedChange={(v) => updateField("no_index", !!v)}
                  />
                  <span>noindex — Seite nicht in Suchmaschinen indexieren</span>
                </label>
                <div>
                  <Label htmlFor="seo-robots-meta">Robots Meta</Label>
                  <Input
                    id="seo-robots-meta"
                    value={editEntry.robots_meta}
                    onChange={(e) => updateField("robots_meta", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Schema.org Typ</Label>
                  <Select
                    value={editEntry.schema_type}
                    onValueChange={(v) => updateField("schema_type", v === "_none" ? "" : v)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_none">Kein Schema</SelectItem>
                      {SCHEMA_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-md border border-border bg-card p-16 text-sm text-muted-foreground">
            Wähle eine Seite aus der Liste oder erstelle eine neue.
          </div>
        )}
      </div>

      <MediaPickerDialog
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        initialFolder="seo"
        mode="image"
        onSelect={(publicUrl) => {
          updateField("og_image_url", publicUrl);
          setMediaPickerOpen(false);
        }}
      />
    </main>
  );
}

function SeoScoreIndicator({
  title,
  description,
  keyword,
}: {
  title: string;
  description: string;
  keyword: string;
}) {
  const kw = keyword.trim().toLowerCase();

  const checks = useMemo(() => {
    const titleLower = title.toLowerCase();
    const descLower = description.toLowerCase();

    return [
      {
        label: "Title enthält Keyword",
        pass: kw ? titleLower.includes(kw) : false,
      },
      {
        label: "Description enthält Keyword",
        pass: kw ? descLower.includes(kw) : false,
      },
      {
        label: "Title-Länge OK (30–60 Zeichen)",
        pass: title.length >= 30 && title.length <= 60,
      },
      {
        label: "Description-Länge OK (120–160 Zeichen)",
        pass: description.length >= 120 && description.length <= 160,
      },
    ];
  }, [title, description, kw]);

  const passCount = checks.filter((c) => c.pass).length;

  const scoreLabel =
    passCount >= 3 ? "Gut" : passCount >= 2 ? "OK" : "Verbesserung nötig";
  const scoreColor =
    passCount >= 3
      ? "bg-green-500/20 text-green-400"
      : passCount >= 2
        ? "bg-yellow-500/20 text-yellow-400"
        : "bg-red-500/20 text-red-400";

  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground">SEO Score</p>
        <Badge className={cn("text-xs", scoreColor)}>{scoreLabel}</Badge>
      </div>
      <ul className="space-y-1">
        {checks.map((check) => (
          <li key={check.label} className="flex items-center gap-2 text-xs">
            <span
              className={cn(
                "inline-block h-2 w-2 shrink-0 rounded-full",
                check.pass ? "bg-green-500" : "bg-red-500",
              )}
            />
            {check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
