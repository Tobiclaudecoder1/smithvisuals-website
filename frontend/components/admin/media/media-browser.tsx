/* eslint-disable @next/next/no-img-element */
"use client";

import { getPublicUrl, normalizeStoragePath } from "@/lib/storage/media";
import { cn } from "@/lib/utils";
import { captureVideoFrame, uploadThumbnail } from "@/components/admin/media/video-thumbnail";
import { useEffect, useMemo, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MediaEntry = {
  name: string;
  type: "folder" | "file";
  path: string;
  publicUrl: string | null;
  size: number | null;
  updatedAt: string | null;
};

type ApiMediaEntry = {
  name: string;
  type: "folder" | "file";
  path: string;
  size: number | null;
  updatedAt: string | null;
};

type MediaListResponse = {
  ok: true;
  bucket: string;
  path: string;
  parentPath: string;
  entries: ApiMediaEntry[];
  nextOffset?: number | null;
  total?: number;
};

type TreeFolderNode = {
  name: string;
  path: string;
};

type ViewMode = "grid" | "list";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resolveEntry(entry: ApiMediaEntry): MediaEntry {
  if (entry.type === "folder") return { ...entry, publicUrl: null };
  return { ...entry, publicUrl: getPublicUrl(entry.path) };
}

function buildBreadcrumbs(path: string) {
  const parts = path ? path.split("/").filter(Boolean) : [];
  return parts.map((part, index) => ({
    label: part,
    path: parts.slice(0, index + 1).join("/"),
  }));
}

function isImageFile(name: string) {
  return /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(name);
}

function isVideoFile(name: string) {
  return /\.(mp4|webm|ogg|mov|m4v|mkv|avi)$/i.test(name);
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string | null): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

const PAGE_LIMIT = 60;

/**
 * Resize an image file on the client to a maximum dimension.
 * Helps avoid JSON/payload errors when uploading very large images.
 */
async function resizeImageFile(file: File, maxDim: number): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim) {
        resolve(file);
        return;
      }
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(file); return; }
      ctx.drawImage(img, 0, 0, width, height);

      const mimeType = file.type === "image/png" ? "image/png" : "image/jpeg";
      const quality = mimeType === "image/jpeg" ? 0.88 : undefined;
      canvas.toBlob(
        (blob) => {
          if (!blob) { resolve(file); return; }
          resolve(new File([blob], file.name, { type: mimeType, lastModified: Date.now() }));
        },
        mimeType,
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image for resizing."));
    };
    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// MediaBrowser
// ---------------------------------------------------------------------------

export default function MediaBrowser() {
  const [currentPath, setCurrentPath] = useState("");
  const [parentPath, setParentPath] = useState("");
  const [entries, setEntries] = useState<MediaEntry[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [previewEntry, setPreviewEntry] = useState<MediaEntry | null>(null);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [confirmDeletePaths, setConfirmDeletePaths] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [fileTypeFilter, setFileTypeFilter] = useState<"all" | "images" | "videos">("all");

  // Folder tree
  const [treeChildren, setTreeChildren] = useState<Record<string, TreeFolderNode[]>>({});
  const [treeLoaded, setTreeLoaded] = useState<Record<string, boolean>>({});
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [treeLoadingPaths, setTreeLoadingPaths] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const breadcrumbs = useMemo(() => buildBreadcrumbs(currentPath), [currentPath]);

  // ---------------------------------------------------------------------------
  // Fetch helpers
  // ---------------------------------------------------------------------------

  const fetchEntries = async (path: string, offset = 0): Promise<MediaListResponse> => {
    const normalizedPath = normalizeStoragePath(path);
    const response = await fetch(
      `/api/admin/media/list?path=${encodeURIComponent(normalizedPath)}&offset=${offset}&limit=${PAGE_LIMIT}`,
      { cache: "no-store" },
    );
    const body = (await response.json()) as MediaListResponse | { error?: string };
    if (!response.ok || !("ok" in body)) {
      throw new Error(
        "error" in body && typeof body.error === "string" ? body.error : "Failed to load media.",
      );
    }
    return body as MediaListResponse;
  };

  const loadPath = async (path: string) => {
    setLoading(true);
    setError(null);
    setSearch("");
    setSelectedPaths(new Set());
    try {
      const body = await fetchEntries(path);
      setCurrentPath(body.path);
      setParentPath(body.parentPath);
      setEntries(body.entries.map(resolveEntry));
      setNextOffset(body.nextOffset ?? null);

      const folderNodes = body.entries
        .filter((e) => e.type === "folder")
        .map((e) => ({ name: e.name, path: e.path }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setTreeChildren((prev) => ({ ...prev, [body.path]: folderNodes }));
      setTreeLoaded((prev) => ({ ...prev, [body.path]: true }));

      // Auto-expand
      const parts = body.path.split("/").filter(Boolean);
      setExpandedFolders((prev) => {
        const next = { ...prev };
        for (let i = 0; i < parts.length; i++) {
          next[parts.slice(0, i + 1).join("/")] = true;
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load media.");
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (nextOffset === null || loadingMore) return;
    setLoadingMore(true);
    try {
      const body = await fetchEntries(currentPath, nextOffset);
      setEntries((prev) => [...prev, ...body.entries.map(resolveEntry)]);
      setNextOffset(body.nextOffset ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more.");
    } finally {
      setLoadingMore(false);
    }
  };

  const ensureTreePath = async (path: string) => {
    const normalizedPath = normalizeStoragePath(path);
    if (!normalizedPath || treeLoaded[normalizedPath]) return;
    setTreeLoadingPaths((prev) => ({ ...prev, [normalizedPath]: true }));
    try {
      const body = await fetchEntries(normalizedPath);
      const nodes = body.entries
        .filter((e) => e.type === "folder")
        .map((e) => ({ name: e.name, path: e.path }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setTreeChildren((prev) => ({ ...prev, [normalizedPath]: nodes }));
      setTreeLoaded((prev) => ({ ...prev, [normalizedPath]: true }));
    } catch (error) {
      console.error("[media] loading folder tree failed", error);
    } finally {
      setTreeLoadingPaths((prev) => {
        const next = { ...prev };
        delete next[normalizedPath];
        return next;
      });
    }
  };

  const toggleTreeFolder = (path: string) => {
    const np = normalizeStoragePath(path);
    const willExpand = !expandedFolders[np];
    setExpandedFolders((prev) => ({ ...prev, [np]: willExpand }));
    if (willExpand) void ensureTreePath(np);
  };

  // ---------------------------------------------------------------------------
  // Upload
  // ---------------------------------------------------------------------------

  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("directory", currentPath);
    const response = await fetch("/api/admin/media/upload", { method: "POST", body: formData });
    let body: { error?: string; publicUrl?: string };
    try {
      body = (await response.json()) as { error?: string; publicUrl?: string };
    } catch {
      throw new Error(`Upload von "${file.name}" fehlgeschlagen (Server-Antwort ungültig).`);
    }
    if (!response.ok) throw new Error(body.error ?? `Upload von "${file.name}" fehlgeschlagen.`);

    // Auto-generate thumbnail for video uploads
    if (/^video\//i.test(file.type) && body.publicUrl) {
      try {
        const blob = await captureVideoFrame(body.publicUrl);
        if (blob) {
          await uploadThumbnail(blob, file.name);
        }
      } catch (error) {
        console.error("[media] video thumbnail generation failed", error);
        // Thumbnail generation is optional — don't fail the upload
      }
    }

    return body.publicUrl ?? null;
  };

  const uploadFiles = async (files: File[]) => {
    if (files.length === 0) return;

    // Validate sizes first (50 MB limit matching bucket + API config)
    const maxSize = 50 * 1024 * 1024;
    const oversized = files.filter((f) => f.size > maxSize);
    if (oversized.length > 0) {
      setError(
        `${oversized.length} Datei(en) überschreiten die maximale Größe von 50 MB: ${oversized.map((f) => f.name).join(", ")}`,
      );
      return;
    }

    // Resize large images client-side before uploading (>10MB images get resized to max 4000px)
    const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
    const processedFiles: File[] = [];
    for (const file of files) {
      if (/^image\/(png|jpe?g|webp)$/i.test(file.type) && file.size > MAX_IMAGE_SIZE) {
        try {
          const resized = await resizeImageFile(file, 4000);
          processedFiles.push(resized);
        } catch (error) {
          console.error("[media] image resize failed, uploading original", error);
          processedFiles.push(file); // fallback to original
        }
      } else {
        processedFiles.push(file);
      }
    }

    setUploading(true);
    setError(null);
    setUploadProgress({ done: 0, total: processedFiles.length });

    const errors: string[] = [];

    // Upload sequentially to prevent server overload
    for (let i = 0; i < processedFiles.length; i++) {
      try {
        await uploadSingleFile(processedFiles[i]!);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Upload ${i + 1} fehlgeschlagen.`);
      }
      setUploadProgress({ done: i + 1, total: processedFiles.length });
    }

    setUploading(false);
    setUploadProgress(null);

    if (errors.length > 0) {
      setError(errors.join(" | "));
    }

    await loadPath(currentPath);
  };


  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const fileList = e.dataTransfer.files;
    if (fileList && fileList.length > 0) {
      void uploadFiles(Array.from(fileList));
    }
  };

  // ---------------------------------------------------------------------------
  // Create folder
  // ---------------------------------------------------------------------------

  const createFolder = async () => {
    const name = newFolderName.trim();
    if (!name) return;
    setCreatingFolder(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/media/folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: currentPath, name }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Folder creation failed.");
      setNewFolderName("");
      await loadPath(currentPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Folder creation failed.");
    } finally {
      setCreatingFolder(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Delete
  // ---------------------------------------------------------------------------

  const deleteFiles = async (paths: string[]) => {
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/media/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Delete failed.");
      setConfirmDeletePaths(null);
      setSelectedPaths((prev) => {
        const next = new Set(prev);
        paths.forEach((p) => next.delete(p));
        return next;
      });
      if (previewEntry && paths.includes(previewEntry.path)) setPreviewEntry(null);
      await loadPath(currentPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
      setConfirmDeletePaths(null);
    } finally {
      setDeleting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Copy URL
  // ---------------------------------------------------------------------------

  const copyUrl = async (url: string, path: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 1600);
    } catch {
      setError("Clipboard access failed.");
    }
  };

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------

  useEffect(() => {
    // Run the initial load inside an async IIFE so its setState calls execute as
    // part of loadPath's own async flow rather than as direct effect-body statements.
    void (async () => {
      await loadPath("");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------
  // Derived
  // ---------------------------------------------------------------------------

  const normalizedSearch = search.trim().toLowerCase();
  const filteredEntries = useMemo(() => {
    let result = entries;
    if (normalizedSearch) {
      result = result.filter((e) => e.name.toLowerCase().includes(normalizedSearch));
    }
    if (fileTypeFilter !== "all") {
      result = result.filter((e) => {
        if (e.type === "folder") return true;
        if (fileTypeFilter === "images") return isImageFile(e.name);
        if (fileTypeFilter === "videos") return isVideoFile(e.name);
        return true;
      });
    }
    return result;
  }, [entries, normalizedSearch, fileTypeFilter]);

  const folders = useMemo(() => filteredEntries.filter((e) => e.type === "folder"), [filteredEntries]);
  const files = useMemo(() => filteredEntries.filter((e) => e.type === "file"), [filteredEntries]);

  // ---------------------------------------------------------------------------
  // Tree renderer
  // ---------------------------------------------------------------------------

  const renderTree = (parentPath: string, depth = 0): React.ReactNode => {
    const nodes = treeChildren[parentPath] ?? [];
    if (nodes.length === 0) return null;

    return (
      <ul className="space-y-0.5">
        {nodes.map((node) => {
          const isActive = node.path === currentPath;
          const isExpanded = expandedFolders[node.path] === true;
          const isLoadingNode = treeLoadingPaths[node.path] === true;

          return (
            <li key={node.path}>
              <div
                className="flex items-center gap-1"
                style={{ paddingLeft: `${depth * 10}px` }}
              >
                <button
                  type="button"
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] hover:bg-accent"
                  onClick={() => toggleTreeFolder(node.path)}
                >
                  {isExpanded ? "−" : "+"}
                </button>
                <button
                  type="button"
                  className={cn(
                    "min-w-0 flex-1 truncate rounded px-1.5 py-0.5 text-left text-xs",
                    isActive ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                  )}
                  onClick={() => void loadPath(node.path)}
                >
                  {node.name}
                </button>
              </div>
              {isExpanded ? (
                <div className="mt-0.5">
                  {isLoadingNode ? (
                    <p className="pl-8 text-[11px] text-muted-foreground">Lädt …</p>
                  ) : (
                    renderTree(node.path, depth + 1)
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    );
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="flex h-[calc(100vh-12rem)] min-h-[500px] overflow-hidden rounded-md border border-border bg-card">
      {/* ------------------------------------------------------------------ */}
      {/* Sidebar — folder tree                                               */}
      {/* ------------------------------------------------------------------ */}
      <aside className="flex w-52 shrink-0 flex-col border-r border-border">
        <div className="border-b border-border px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Ordner
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-2 scrollbar-thin">
          <button
            type="button"
            className={cn(
              "mb-1 w-full rounded px-1.5 py-1 text-left text-xs",
              currentPath === "" ? "bg-primary text-primary-foreground" : "hover:bg-accent",
            )}
            onClick={() => void loadPath("")}
          >
            / root
          </button>
          {treeChildren[""]?.length ? (
            renderTree("", 0)
          ) : loading ? (
            <p className="text-[11px] text-muted-foreground">Lädt …</p>
          ) : (
            <p className="text-[11px] text-muted-foreground">Keine Ordner.</p>
          )}
        </nav>

        {/* Create folder */}
        <div className="border-t border-border p-2">
          <div className="flex gap-1">
            <input
              className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 text-xs outline-hidden focus:border-primary"
              placeholder="new-folder"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); void createFolder(); }
              }}
            />
            <button
              type="button"
              className="rounded border border-border px-2 text-xs hover:bg-accent disabled:opacity-50"
              onClick={() => void createFolder()}
              disabled={creatingFolder || !newFolderName.trim()}
            >
              {creatingFolder ? "..." : "+"}
            </button>
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------------------------ */}
      {/* Main content                                                        */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-card px-4 py-2.5">
          {/* Breadcrumb */}
          <div className="flex flex-1 flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <button
              type="button"
              className="rounded px-1.5 py-0.5 hover:bg-accent hover:text-foreground"
              onClick={() => void loadPath("")}
            >
              /
            </button>
            {breadcrumbs.map((crumb) => (
              <span key={crumb.path} className="flex items-center gap-1">
                <span className="opacity-40">/</span>
                <button
                  type="button"
                  className="rounded px-1.5 py-0.5 hover:bg-accent hover:text-foreground"
                  onClick={() => void loadPath(crumb.path)}
                >
                  {crumb.label}
                </button>
              </span>
            ))}
          </div>

          {/* Search */}
          <input
            className="h-7 w-44 rounded border border-input bg-background px-2 text-xs outline-hidden focus:border-primary"
            placeholder="Dateien durchsuchen …"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {/* View toggle */}
          <div className="flex rounded border border-border">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "px-2 py-1 text-xs rounded-l",
                viewMode === "grid" ? "bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              Raster
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "border-l border-border px-2 py-1 text-xs rounded-r",
                viewMode === "list" ? "bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              Liste
            </button>
          </div>

          {/* File type filter */}
          <div className="flex rounded border border-border">
            {(["all", "images", "videos"] as const).map((f, i) => (
              <button
                key={f}
                type="button"
                onClick={() => setFileTypeFilter(f)}
                className={cn(
                  "px-2 py-1 text-xs",
                  i === 0 && "rounded-l",
                  i === 2 && "rounded-r",
                  i > 0 && "border-l border-border",
                  fileTypeFilter === f ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                {f === "all" ? "Alle" : f === "images" ? "Bilder" : "Videos"}
              </button>
            ))}
          </div>

          {/* Up button */}
          {currentPath ? (
            <button
              type="button"
              className="rounded border border-border px-2.5 py-1 text-xs hover:bg-accent disabled:opacity-50"
              onClick={() => void loadPath(parentPath)}
              disabled={loading}
            >
              ↑ Up
            </button>
          ) : null}

          {/* Upload */}
          <button
            type="button"
            className="rounded border border-border bg-primary px-3 py-1 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading && uploadProgress
              ? `Uploading ${uploadProgress.done}/${uploadProgress.total}...`
              : uploading
                ? "Uploading..."
                : "Upload"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="*/*"
            multiple
            onChange={(e) => {
              const fileList = e.target.files;
              if (fileList && fileList.length > 0) {
                void uploadFiles(Array.from(fileList));
              }
              e.currentTarget.value = "";
            }}
          />
        </div>

        {/* Error banner */}
        {error ? (
          <div className="shrink-0 border-b border-red-400/30 bg-red-50/20 px-4 py-2 text-xs text-red-700 dark:bg-red-900/10 dark:text-red-400">
            {error}
          </div>
        ) : null}

        {/* Content area */}
        <div
          className={cn(
            "flex-1 overflow-y-auto p-4 scrollbar-thin",
            isDragging && "ring-2 ring-primary ring-inset bg-primary/5",
          )}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Lädt …
            </div>
          ) : (
            <>
              {/* Folders row */}
              {folders.length > 0 ? (
                <div className="mb-4">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Folders ({folders.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {folders.map((entry) => (
                      <button
                        key={entry.path}
                        type="button"
                        className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs hover:border-primary hover:bg-accent"
                        onDoubleClick={() => void loadPath(entry.path)}
                        onClick={() => void loadPath(entry.path)}
                      >
                        <span>📁</span>
                        <span className="max-w-[120px] truncate">{entry.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Files */}
              {files.length > 0 ? (
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Files ({files.length})
                  </p>

                  {viewMode === "grid" ? (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3">
                      {files.map((entry) => {
                        const isImg = isImageFile(entry.name);
                        const isVid = isVideoFile(entry.name);
                        const isSelected = selectedPaths.has(entry.path);

                        return (
                          <button
                            key={entry.path}
                            type="button"
                            className={cn(
                              "group flex flex-col rounded-md border bg-background p-1.5 text-left transition-all hover:border-primary hover:shadow-sm",
                              isSelected ? "border-primary bg-primary/5" : "border-border",
                            )}
                            onClick={() => {
                              setSelectedPaths((prev) => {
                                const next = new Set(prev);
                                if (next.has(entry.path)) next.delete(entry.path);
                                else next.add(entry.path);
                                return next;
                              });
                            }}
                            onDoubleClick={() => setPreviewEntry(entry)}
                          >
                            <div className="relative mb-1.5 h-20 w-full overflow-hidden rounded-lg border border-border bg-muted">
                              {isImg && entry.publicUrl ? (
                                <img
                                  src={entry.publicUrl}
                                  alt={entry.name}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              ) : isVid && entry.publicUrl ? (
                                <video
                                  src={entry.publicUrl}
                                  className="h-full w-full object-cover"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-[10px] uppercase text-muted-foreground">
                                  {entry.name.split(".").pop() ?? "file"}
                                </div>
                              )}
                              {/* Delete overlay */}
                              <div
                                role="button"
                                tabIndex={0}
                                className="absolute right-1 top-1 hidden cursor-pointer rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-white hover:bg-red-600 group-hover:flex"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeletePaths([entry.path]);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.stopPropagation();
                                    setConfirmDeletePaths([entry.path]);
                                  }
                                }}
                              >
                                ✕
                              </div>
                            </div>
                            <p className="w-full truncate text-center text-[10px] leading-tight text-muted-foreground group-hover:text-foreground">
                              {entry.name}
                            </p>
                            {entry.size ? (
                              <p className="w-full text-center text-[9px] text-muted-foreground/60">
                                {formatBytes(entry.size)}
                              </p>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    /* List view */
                    <div className="rounded-md border border-border overflow-hidden">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/40">
                            <th className="px-3 py-2 text-left font-medium text-muted-foreground">Name</th>
                            <th className="px-3 py-2 text-left font-medium text-muted-foreground">Size</th>
                            <th className="px-3 py-2 text-left font-medium text-muted-foreground">Modified</th>
                            <th className="px-3 py-2 text-right font-medium text-muted-foreground">Aktionen</th>
                          </tr>
                        </thead>
                        <tbody>
                          {files.map((entry) => {
                            const isImg = isImageFile(entry.name);
                            const isVid = isVideoFile(entry.name);

                            return (
                              <tr
                                key={entry.path}
                                className="border-b border-border last:border-0 hover:bg-accent/40"
                              >
                                <td className="px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    {(isImg || isVid) && entry.publicUrl ? (
                                      <button
                                        type="button"
                                        className="h-8 w-8 shrink-0 overflow-hidden rounded border border-border"
                                        onClick={() => setPreviewEntry(entry)}
                                      >
                                        {isImg ? (
                                          <img
                                            src={entry.publicUrl!}
                                            alt=""
                                            className="h-full w-full object-cover"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <video
                                            src={entry.publicUrl!}
                                            className="h-full w-full object-cover"
                                            muted
                                            playsInline
                                            preload="metadata"
                                          />
                                        )}
                                      </button>
                                    ) : (
                                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border bg-muted text-[10px] uppercase text-muted-foreground">
                                        {entry.name.split(".").pop() ?? "?"}
                                      </div>
                                    )}
                                    <span className="max-w-[200px] truncate font-medium">{entry.name}</span>
                                  </div>
                                </td>
                                <td className="px-3 py-2 text-muted-foreground">
                                  {formatBytes(entry.size)}
                                </td>
                                <td className="px-3 py-2 text-muted-foreground">
                                  {formatDate(entry.updatedAt)}
                                </td>
                                <td className="px-3 py-2">
                                  <div className="flex items-center justify-end gap-1">
                                    {(isImg || isVid) && entry.publicUrl ? (
                                      <button
                                        type="button"
                                        className="rounded border border-border px-2 py-0.5 text-[10px] hover:bg-accent"
                                        onClick={() => setPreviewEntry(entry)}
                                      >
                                        Vorschau
                                      </button>
                                    ) : null}
                                    {entry.publicUrl ? (
                                      <button
                                        type="button"
                                        className="rounded border border-border px-2 py-0.5 text-[10px] hover:bg-accent"
                                        onClick={() => void copyUrl(entry.publicUrl!, entry.path)}
                                      >
                                        {copiedPath === entry.path ? "✓ Copied" : "Copy URL"}
                                      </button>
                                    ) : null}
                                    <button
                                      type="button"
                                      className="rounded border border-red-400/60 px-2 py-0.5 text-[10px] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                                      onClick={() => setConfirmDeletePaths([entry.path])}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : !loading && entries.filter((e) => e.type === "file").length === 0 ? (
                <div
                  className={cn(
                    "flex h-48 flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-border text-sm text-muted-foreground",
                    isDragging && "border-primary text-primary",
                  )}
                >
                  <span className="text-3xl">📂</span>
                  <p>Dateien hierher ziehen oder auf Hochladen klicken</p>
                </div>
              ) : null}

              {/* Load more */}
              {nextOffset !== null && !normalizedSearch ? (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    className="rounded-lg border border-border px-5 py-2 text-xs hover:bg-accent disabled:opacity-60"
                    onClick={() => void loadMore()}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Lädt …" : "Load more"}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Status bar */}
        {selectedPaths.size > 0 || entries.length > 0 ? (
          <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-1.5 text-[11px] text-muted-foreground">
            <span>
              {files.length} file{files.length !== 1 ? "s" : ""}, {folders.length} folder
              {folders.length !== 1 ? "s" : ""}
              {normalizedSearch ? " (filtered)" : ""}
            </span>
            {selectedPaths.size > 0 ? (
              <span className="flex items-center gap-2">
                <span>{selectedPaths.size} selected</span>
                {(() => {
                  const sel = files.find((f) => selectedPaths.has(f.path));
                  return sel?.publicUrl ? (
                    <button
                      type="button"
                      className="rounded border border-border px-1.5 py-0.5 hover:bg-accent"
                      onClick={() => {
                        const sel2 = files.find((f) => selectedPaths.has(f.path));
                        if (sel2?.publicUrl) void copyUrl(sel2.publicUrl, sel2.path);
                      }}
                    >
                      Copy URL
                    </button>
                  ) : null;
                })()}
                <button
                  type="button"
                  className="rounded border border-red-400/60 px-1.5 py-0.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  onClick={() => setConfirmDeletePaths(Array.from(selectedPaths))}
                >
                  Delete {selectedPaths.size > 1 ? `(${selectedPaths.size})` : ""}
                </button>
                <button
                  type="button"
                  className="rounded border border-border px-1.5 py-0.5 hover:bg-accent"
                  onClick={() => setSelectedPaths(new Set())}
                >
                  Deselect
                </button>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Preview lightbox                                                    */}
      {/* ------------------------------------------------------------------ */}
      {/* ------------------------------------------------------------------ */}
      {/* Confirm delete dialog                                              */}
      {/* ------------------------------------------------------------------ */}
      {confirmDeletePaths ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => !deleting && setConfirmDeletePaths(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-md border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-border px-5 py-4">
              <p className="text-sm font-semibold">Delete {confirmDeletePaths.length > 1 ? `${confirmDeletePaths.length} files` : "file"}?</p>
              <p className="mt-1 text-xs text-muted-foreground">Das lässt sich nicht rückgängig machen.</p>
            </div>
            <div className="max-h-40 overflow-y-auto px-5 py-3 scrollbar-thin">
              {confirmDeletePaths.map((p) => (
                <p key={p} className="truncate text-[11px] text-muted-foreground">{p}</p>
              ))}
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button
                type="button"
                className="rounded border border-border px-3 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                onClick={() => setConfirmDeletePaths(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded bg-red-600 px-3 py-1.5 text-xs text-white hover:bg-red-700 disabled:opacity-50"
                onClick={() => void deleteFiles(confirmDeletePaths)}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : `Delete ${confirmDeletePaths.length > 1 ? `${confirmDeletePaths.length} files` : "file"}`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {previewEntry ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewEntry(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-md border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{previewEntry.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{previewEntry.path}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {previewEntry.publicUrl ? (
                  <button
                    type="button"
                    className="rounded border border-border px-2.5 py-1.5 text-xs hover:bg-accent"
                    onClick={() => void copyUrl(previewEntry.publicUrl!, previewEntry.path)}
                  >
                    {copiedPath === previewEntry.path ? "✓ Copied" : "Copy URL"}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="rounded border border-red-400/60 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  onClick={() => setConfirmDeletePaths([previewEntry.path])}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="rounded border border-border px-2.5 py-1.5 text-xs hover:bg-accent"
                  onClick={() => setPreviewEntry(null)}
                >
                  Close
                </button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-checkered p-4">
              {previewEntry.publicUrl && isVideoFile(previewEntry.name) ? (
                <video
                  src={previewEntry.publicUrl}
                  className="max-h-[70vh] w-auto max-w-full rounded-lg"
                  controls
                  autoPlay
                  playsInline
                />
              ) : previewEntry.publicUrl ? (
                <img
                  src={previewEntry.publicUrl}
                  alt={previewEntry.name}
                  className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain"
                />
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
              <span>{formatBytes(previewEntry.size)}</span>
              <span>{formatDate(previewEntry.updatedAt)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
