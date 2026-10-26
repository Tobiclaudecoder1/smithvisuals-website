/* eslint-disable @next/next/no-img-element */
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getPublicUrl, normalizeStoragePath } from "@/lib/storage/media";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type MediaPickerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (publicUrl: string, path: string) => void;
  initialFolder?: string;
  mode?: "image" | "any";
};

type MediaListEntry = {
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
  entries: MediaListEntry[];
  nextOffset: number | null;
  total: number;
};

type TreeFolderNode = {
  name: string;
  path: string;
};

function isImageFile(name: string) {
  return /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(name);
}

function isVideoFile(name: string) {
  return /\.(mp4|webm|ogg|mov|m4v)$/i.test(name);
}

function buildBreadcrumbs(path: string) {
  const parts = path ? path.split("/").filter(Boolean) : [];
  return parts.map((part, index) => ({
    label: part,
    path: parts.slice(0, index + 1).join("/"),
  }));
}

const PAGE_LIMIT = 48;

export default function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  initialFolder,
  mode = "image",
}: MediaPickerDialogProps): React.ReactElement {
  const [currentPath, setCurrentPath] = useState(
    normalizeStoragePath(initialFolder ?? ""),
  );
  const [parentPath, setParentPath] = useState("");
  const [entries, setEntries] = useState<MediaListEntry[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sidebar tree state
  const [treeChildren, setTreeChildren] = useState<Record<string, TreeFolderNode[]>>({});
  const [treeLoaded, setTreeLoaded] = useState<Record<string, boolean>>({});
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [treeLoadingPaths, setTreeLoadingPaths] = useState<Record<string, boolean>>({});

  const hasInitializedRef = useRef(false);

  const fetchEntries = useCallback(
    async (path: string, offset: number): Promise<MediaListResponse | null> => {
      const normalizedPath = normalizeStoragePath(path);
      const response = await fetch(
        `/api/admin/media/list?path=${encodeURIComponent(normalizedPath)}&offset=${offset}&limit=${PAGE_LIMIT}`,
        { cache: "no-store" },
      );
      const body = (await response.json()) as MediaListResponse | { error?: string };

      if (!response.ok || !("ok" in body)) {
        const msg =
          "error" in body && typeof body.error === "string"
            ? body.error
            : "Mediathek konnte nicht geladen werden.";
        throw new Error(msg);
      }

      return body as MediaListResponse;
    },
    [],
  );

  const loadPath = useCallback(
    async (path: string) => {
      setLoading(true);
      setError(null);
      setSearch("");
      try {
        const body = await fetchEntries(path, 0);
        if (!body) return;

        setCurrentPath(body.path);
        setParentPath(body.parentPath);
        setEntries(body.entries);
        setNextOffset(body.nextOffset);

        // Update tree
        const folderNodes = body.entries
          .filter((e) => e.type === "folder")
          .map((e) => ({ name: e.name, path: e.path }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setTreeChildren((prev) => ({ ...prev, [body.path]: folderNodes }));
        setTreeLoaded((prev) => ({ ...prev, [body.path]: true }));

        // Auto-expand current path
        const parts = body.path.split("/").filter(Boolean);
        setExpandedFolders((prev) => {
          const next = { ...prev };
          for (let i = 0; i < parts.length; i++) {
            next[parts.slice(0, i + 1).join("/")] = true;
          }
          return next;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Mediathek konnte nicht geladen werden.");
      } finally {
        setLoading(false);
      }
    },
    [fetchEntries],
  );

  const loadMore = async () => {
    if (nextOffset === null || loadingMore) return;
    setLoadingMore(true);
    try {
      const body = await fetchEntries(currentPath, nextOffset);
      if (!body) return;
      setEntries((prev) => [...prev, ...body.entries]);
      setNextOffset(body.nextOffset);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Weitere Dateien konnten nicht geladen werden.");
    } finally {
      setLoadingMore(false);
    }
  };

  const ensureTreePathLoaded = useCallback(
    async (path: string) => {
      const normalizedPath = normalizeStoragePath(path);
      if (!normalizedPath || treeLoaded[normalizedPath]) return;

      setTreeLoadingPaths((prev) => ({ ...prev, [normalizedPath]: true }));
      try {
        const body = await fetchEntries(normalizedPath, 0);
        if (!body) return;
        const folderNodes = body.entries
          .filter((e) => e.type === "folder")
          .map((e) => ({ name: e.name, path: e.path }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setTreeChildren((prev) => ({ ...prev, [normalizedPath]: folderNodes }));
        setTreeLoaded((prev) => ({ ...prev, [normalizedPath]: true }));
      } catch (error) {
        console.error("[media-picker] loading folder tree failed", error);
      } finally {
        setTreeLoadingPaths((prev) => {
          const next = { ...prev };
          delete next[normalizedPath];
          return next;
        });
      }
    },
    [fetchEntries, treeLoaded],
  );

  const toggleTreeFolder = (path: string) => {
    const normalizedPath = normalizeStoragePath(path);
    const willExpand = !expandedFolders[normalizedPath];
    setExpandedFolders((prev) => ({ ...prev, [normalizedPath]: willExpand }));
    if (willExpand) {
      void ensureTreePathLoaded(normalizedPath);
    }
  };

  // Initialize when dialog opens
  useEffect(() => {
    if (!open) return;
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    void loadPath(normalizeStoragePath(initialFolder ?? ""));
  }, [open, initialFolder, loadPath]);

  // Reset when dialog closes
  useEffect(() => {
    if (!open) {
      hasInitializedRef.current = false;
    }
  }, [open]);

  const uploadFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      setError("Datei ist größer als 10 MB.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("directory", currentPath);

      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: formData,
      });
      const body = (await response.json()) as { error?: string; publicUrl?: string; path?: string };

      if (!response.ok) {
        throw new Error(body.error ?? "Upload fehlgeschlagen.");
      }

      // Reload current folder
      await loadPath(currentPath);

      // Auto-select on upload
      if (body.publicUrl && body.path) {
        onSelect(body.publicUrl, body.path);
        onOpenChange(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload fehlgeschlagen.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void uploadFile(file);
    }
    event.currentTarget.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleSelectEntry = (entry: MediaListEntry) => {
    const publicUrl = getPublicUrl(entry.path);
    onSelect(publicUrl, entry.path);
    onOpenChange(false);
  };

  const breadcrumbs = useMemo(() => buildBreadcrumbs(currentPath), [currentPath]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return entries;
    return entries.filter((e) => e.name.toLowerCase().includes(query));
  }, [entries, search]);

  const fileEntries = useMemo(
    () =>
      filteredEntries.filter((e) => {
        if (e.type !== "file") return false;
        if (mode === "image") return isImageFile(e.name);
        return true;
      }),
    [filteredEntries, mode],
  );

  const folderEntries = useMemo(
    () => filteredEntries.filter((e) => e.type === "folder"),
    [filteredEntries],
  );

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
                  aria-label={`Toggle folder ${node.name}`}
                >
                  {isExpanded ? "−" : "+"}
                </button>
                <button
                  type="button"
                  className={`min-w-0 flex-1 truncate rounded px-1.5 py-0.5 text-left text-xs ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent"
                  }`}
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85vh] max-h-[85vh] w-full max-w-5xl flex-col gap-0 p-0">
        <DialogHeader className="shrink-0 border-b border-border px-4 py-3">
          <DialogTitle className="text-base">
            Medium wählen
          </DialogTitle>

          {/* Breadcrumb */}
          <div className="flex flex-wrap items-center gap-1 pt-1 text-xs text-muted-foreground">
            <button
              type="button"
              className="rounded px-1.5 py-0.5 hover:bg-accent"
              onClick={() => void loadPath("")}
            >
              /
            </button>
            {breadcrumbs.map((crumb) => (
              <span key={crumb.path} className="flex items-center gap-1">
                <span>/</span>
                <button
                  type="button"
                  className="rounded px-1.5 py-0.5 hover:bg-accent"
                  onClick={() => void loadPath(crumb.path)}
                >
                  {crumb.label}
                </button>
              </span>
            ))}
          </div>
        </DialogHeader>

        <div className="flex min-h-0 flex-1">
          {/* Sidebar */}
          <div className="w-44 shrink-0 overflow-y-auto border-r border-border p-2 scrollbar-thin">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Ordner
            </p>
            <button
              type="button"
              className={`mb-1 w-full truncate rounded px-1.5 py-0.5 text-left text-xs ${
                currentPath === "" ? "bg-primary text-primary-foreground" : "hover:bg-accent"
              }`}
              onClick={() => void loadPath("")}
            >
              / Start
            </button>
            {treeChildren[""]?.length ? (
              renderTree("", 0)
            ) : loading ? (
              <p className="text-[11px] text-muted-foreground">Lädt …</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">Keine Ordner.</p>
            )}
          </div>

          {/* Main content */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Toolbar */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
              {currentPath ? (
                <button
                  type="button"
                  className="rounded border border-border px-2 py-1 text-xs hover:bg-accent"
                  onClick={() => void loadPath(parentPath)}
                  disabled={loading}
                >
                  ↑ Eine Ebene hoch
                </button>
              ) : null}
              <input
                className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 text-xs"
                placeholder="Im aktuellen Ordner suchen …"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                type="button"
                className="rounded border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-60"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Lädt hoch …" : "Hochladen"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={mode === "image" ? "image/*" : undefined}
                onChange={handleFileInput}
              />
            </div>

            {error ? (
              <div className="mx-3 mt-2 shrink-0 rounded border border-red-400/40 bg-red-100/20 px-3 py-1.5 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            {/* Grid */}
            <div
              className={`min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin ${
                isDragging ? "bg-accent/30 ring-2 ring-primary ring-inset" : ""
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              {loading ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Lädt …
                </div>
              ) : (
                <>
                  {/* Folders row */}
                  {folderEntries.length > 0 ? (
                    <div className="mb-3">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Ordner
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {folderEntries.map((entry) => (
                          <button
                            key={entry.path}
                            type="button"
                            className="flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs hover:bg-accent"
                            onClick={() => void loadPath(entry.path)}
                          >
                            <span className="text-sm">📁</span>
                            <span className="truncate max-w-[100px]">{entry.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Files grid */}
                  {fileEntries.length > 0 ? (
                    <>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Files
                      </p>
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] gap-2">
                        {fileEntries.map((entry) => {
                          const publicUrl = getPublicUrl(entry.path);
                          const isImg = isImageFile(entry.name);
                          const isVid = isVideoFile(entry.name);

                          return (
                            <button
                              key={entry.path}
                              type="button"
                              className="group flex flex-col items-center gap-1 rounded-lg border border-border bg-background p-1.5 text-left hover:border-primary hover:bg-accent/40 focus:outline-hidden focus:ring-2 focus:ring-primary"
                              onClick={() => handleSelectEntry(entry)}
                              title={entry.name}
                            >
                              <div className="flex h-16 w-full items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
                                {isImg ? (
                                  <img
                                    src={publicUrl}
                                    alt={entry.name}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                  />
                                ) : isVid ? (
                                  <video
                                    src={publicUrl}
                                    className="h-full w-full object-cover"
                                    muted
                                    playsInline
                                    preload="metadata"
                                  />
                                ) : (
                                  <span className="text-[10px] uppercase text-muted-foreground">
                                    {entry.name.split(".").pop() ?? "file"}
                                  </span>
                                )}
                              </div>
                              <p className="w-full truncate text-center text-[10px] text-muted-foreground group-hover:text-foreground">
                                {entry.name}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : !loading && entries.filter((e) => e.type === "file").length === 0 ? (
                    <div
                      className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border text-sm text-muted-foreground"
                    >
                      <p>Dateien hierher ziehen oder auf Hochladen klicken</p>
                    </div>
                  ) : null}

                  {/* Load more */}
                  {nextOffset !== null && !search ? (
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        className="rounded-md border border-border px-4 py-2 text-xs hover:bg-accent disabled:opacity-60"
                        onClick={() => void loadMore()}
                        disabled={loadingMore}
                      >
                        {loadingMore ? "Lädt …" : "Mehr laden"}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
