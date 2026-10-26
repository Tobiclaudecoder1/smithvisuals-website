"use client";

import { Button } from "@/components/ui/button";
import PropFields from "@/components/admin/props/prop-fields";
import type { BuilderPropsSchema } from "@/lib/page-builder/types";
import LandingWidgetOrderPanel, { type WidgetOrderRow } from "@/components/admin/pagebuilder/landing-widget-order-panel";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type EditorItem = {
  id: string | number;
  key: string;
  label: string;
  defaultProps: Record<string, unknown>;
  schema?: BuilderPropsSchema;
  updatedAt?: string | null;
  meta?: string;
  previewUrl?: string;
  groupPreviewUrls?: Record<string, string>;
  /** Sektions-Reihenfolge/Sichtbarkeit — zeigt das „Abschnitte"-Panel über dem Editor. */
  sections?: WidgetOrderRow[];
};

type SaveAction = (
  key: string,
  props: Record<string, unknown>,
) => Promise<{ error: string | null }>;

type PropsEditorPanelProps = {
  items: EditorItem[];
  emptyMessage?: string;
  saveAction: SaveAction;
  /** @deprecated use item.previewUrl instead */
  previewBaseUrl?: string;
  listLabel?: string;
  /** Hide the left item list — for single-item editors like /admin/seiten/[slug]. */
  hideList?: boolean;
  /** Save für das Abschnitte-Panel (item.sections): (itemKey, order, enabledMap). */
  sectionSaveAction?: (
    key: string,
    order: string[],
    enabledMap: Record<string, { enabled: boolean; enabledMobile: boolean; enabledDesktop: boolean }>,
  ) => Promise<{ error: string | null }>;
};

type EditorMode = "visual" | "json";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatUpdatedAt(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return date.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---------------------------------------------------------------------------
// PropsEditorPanel
// ---------------------------------------------------------------------------

export default function PropsEditorPanel({
  items,
  emptyMessage = "No items found.",
  saveAction,
  previewBaseUrl,
  listLabel = "Items",
  hideList = false,
  sectionSaveAction,
}: PropsEditorPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(
    items.length > 0 ? items[0].key : null,
  );

  // Working copy of the props (driven by visual editor or raw JSON)
  const [workingProps, setWorkingProps] = useState<Record<string, unknown>>(() => {
    const first = items[0];
    return first ? { ...first.defaultProps } : {};
  });

  // Raw JSON mirror — kept in sync with workingProps on mode switch
  const [jsonValue, setJsonValue] = useState<string>(() => {
    const first = items[0];
    if (!first) return "{}";
    return JSON.stringify(first.defaultProps, null, 2);
  });

  const [jsonError, setJsonError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");
  const [editorMode, setEditorMode] = useState<EditorMode>("visual");
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0); // increment to reload iframe
  const [openGroupKey, setOpenGroupKey] = useState<string | null>(null);

  const selectedItem = items.find((item) => item.key === selectedKey) ?? null;

  // Props to send to preview: if a group (component slot) is open, send just that slot's props.
  // Memoized so it stays referentially stable across renders → safe as an effect dep.
  const previewProps: Record<string, unknown> = useMemo(
    () =>
      openGroupKey && selectedItem?.groupPreviewUrls?.[openGroupKey]
        ? ((workingProps[openGroupKey] as Record<string, unknown>) ?? {})
        : workingProps,
    [openGroupKey, selectedItem, workingProps],
  );

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewReadyRef = useRef(false);
  const workingPropsRef = useRef(workingProps);
  const openGroupKeyRef = useRef(openGroupKey);
  const selectedItemRef = useRef(selectedItem);

  // Keep "latest value" refs in sync so the message handler (registered once)
  // can always read current values. Written in an effect rather than during
  // render so refs are not mutated mid-render.
  useEffect(() => {
    workingPropsRef.current = workingProps;
    openGroupKeyRef.current = openGroupKey;
    selectedItemRef.current = selectedItem;
  });

  // Listen for PREVIEW_READY from iframe, then send current props
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === "PREVIEW_READY") {
        previewReadyRef.current = true;
        const gk = openGroupKeyRef.current;
        const item = selectedItemRef.current;
        const propsToSend = gk && item?.groupPreviewUrls?.[gk]
          ? (workingPropsRef.current[gk] as Record<string, unknown> ?? {})
          : workingPropsRef.current;
        iframeRef.current?.contentWindow?.postMessage(
          { type: "PREVIEW_PROPS_UPDATE", props: propsToSend },
          "*",
        );
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  // Send updated props to preview iframe whenever workingProps changes
  useEffect(() => {
    if (!showPreview || !previewReadyRef.current) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: "PREVIEW_PROPS_UPDATE", props: previewProps },
      "*",
    );
  }, [showPreview, previewProps]);

  // Seiten-Preview zum passenden Abschnitt scrollen: OrderedSections rendert
  // Anker `#sec-<propKey>`; beim Aufklappen einer Gruppe dorthin springen.
  // Same-origin iframe → direkter DOM-Zugriff, try/catch für alle anderen Fälle.
  const scrollPreviewToGroup = useCallback((groupKey: string | null, smooth = true) => {
    if (!groupKey) return;
    try {
      const doc = iframeRef.current?.contentWindow?.document;
      doc
        ?.getElementById(`sec-${groupKey}`)
        ?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    } catch {
      // cross-origin o. Ä. — dann eben kein Auto-Scroll
    }
  }, []);

  useEffect(() => {
    if (!showPreview || !openGroupKey) return;
    // kleiner Delay: Gruppe klappt gerade auf / iframe rendert noch
    const t = setTimeout(() => scrollPreviewToGroup(openGroupKey), 250);
    return () => clearTimeout(t);
  }, [showPreview, openGroupKey, scrollPreviewToGroup]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = normalizedQuery
    ? items.filter((item) => {
        const haystack = `${item.key} ${item.label} ${item.meta ?? ""}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : items;

  const handleSelectItem = useCallback((item: EditorItem) => {
    setSelectedKey(item.key);
    const props = { ...item.defaultProps };
    setWorkingProps(props);
    setJsonValue(JSON.stringify(props, null, 2));
    setJsonError(null);
    setSaveStatus("idle");
    setSaveMessage(null);
    setOpenGroupKey(null);
    setPreviewKey((k) => k + 1);
  }, []);

  // Visual editor onChange — update workingProps and keep JSON in sync
  const handleVisualChange = useCallback((key: string, value: unknown) => {
    setWorkingProps((prev) => {
      const next = { ...prev, [key]: value };
      setJsonValue(JSON.stringify(next, null, 2));
      return next;
    });
    setJsonError(null);
    setSaveStatus("idle");
    setSaveMessage(null);
  }, []);

  // Visual editor onReset — reset field to the original saved value
  const handleVisualReset = useCallback(
    (key: string) => {
      if (!selectedItem) return;
      const originalValue = selectedItem.defaultProps[key];
      setWorkingProps((prev) => {
        const next = { ...prev, [key]: originalValue };
        setJsonValue(JSON.stringify(next, null, 2));
        return next;
      });
      setSaveStatus("idle");
      setSaveMessage(null);
    },
    [selectedItem],
  );

  // Raw JSON onChange
  const handleJsonChange = useCallback((value: string) => {
    setJsonValue(value);
    setJsonError(null);
    setSaveStatus("idle");
    setSaveMessage(null);
  }, []);

  // Switch from JSON back to visual — parse JSON first
  const handleSwitchToVisual = useCallback(() => {
    try {
      const parsed = JSON.parse(jsonValue) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setJsonError("Props must be a JSON object ({...}).");
        return;
      }
      setWorkingProps(parsed as Record<string, unknown>);
      setJsonError(null);
      setEditorMode("visual");
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Invalid JSON.");
    }
  }, [jsonValue]);

  // Switch from visual to JSON — stringify workingProps
  const handleSwitchToJson = useCallback(() => {
    setJsonValue(JSON.stringify(workingProps, null, 2));
    setJsonError(null);
    setEditorMode("json");
  }, [workingProps]);

  const handleFormat = useCallback(() => {
    try {
      const parsed = JSON.parse(jsonValue) as unknown;
      setJsonValue(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch {
      setJsonError("Invalid JSON — cannot format.");
    }
  }, [jsonValue]);

  const handleSave = useCallback(() => {
    if (!selectedKey) return;

    let parsed: Record<string, unknown>;

    if (editorMode === "json") {
      try {
        const raw = JSON.parse(jsonValue) as unknown;
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
          setJsonError("Props must be a JSON object ({...}).");
          return;
        }
        parsed = raw as Record<string, unknown>;
        setWorkingProps(parsed);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Invalid JSON.";
        setJsonError(message);
        return;
      }
    } else {
      parsed = workingProps;
    }

    setJsonError(null);

    startTransition(async () => {
      const result = await saveAction(selectedKey, parsed);
      if (result.error) {
        setSaveStatus("error");
        setSaveMessage(result.error);
      } else {
        setSaveStatus("success");
        setSaveMessage("Saved successfully.");
        // Optimistic update: set the item's defaultProps so Reset works correctly
        const item = items.find((i) => i.key === selectedKey);
        if (item) {
          item.defaultProps = parsed;
        }
        setPreviewKey((k) => k + 1);
      }
    });
  }, [selectedKey, jsonValue, workingProps, editorMode, saveAction, items]);

  const effectivePreviewUrl = (() => {
    if (!selectedItem) return null;
    if (openGroupKey && selectedItem.groupPreviewUrls?.[openGroupKey]) {
      return selectedItem.groupPreviewUrls[openGroupKey];
    }
    return selectedItem.previewUrl ?? previewBaseUrl ?? null;
  })();

  // Reset preview-ready whenever effective URL changes (group open/close switches component ↔ page).
  // The previewReadyRef reset is done in an effect so refs are not mutated during render.
  // Declared before any early return to satisfy rules-of-hooks.
  useEffect(() => {
    previewReadyRef.current = false;
  }, [effectivePreviewUrl]);

  if (items.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">{emptyMessage}</p>
    );
  }

  return (
    <div className="mt-4 flex min-h-[420px] max-h-[80vh] gap-0 overflow-hidden rounded-md border border-border bg-card">
      {/* ------------------------------------------------------------------ */}
      {/* Left: list                                                          */}
      {/* ------------------------------------------------------------------ */}
      {hideList ? null : (
      <div className="flex w-60 shrink-0 flex-col border-r border-border">
        <div className="border-b border-border p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {listLabel}
          </p>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Suchen …"
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs outline-hidden focus:border-primary"
          />
          {normalizedQuery ? (
            <p className="mt-1 text-[11px] text-muted-foreground">
              {filteredItems.length} / {items.length}
            </p>
          ) : null}
        </div>
        <nav className="flex-1 overflow-y-auto">
          {filteredItems.length === 0 ? (
            <p className="px-3 py-4 text-xs text-muted-foreground">No matches.</p>
          ) : (
            filteredItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectItem(item)}
                className={
                  item.key === selectedKey
                    ? "w-full border-b border-border bg-primary px-3 py-2.5 text-left text-primary-foreground"
                    : "w-full border-b border-border px-3 py-2.5 text-left hover:bg-accent"
                }
              >
                <p className="truncate text-sm font-medium">{item.label}</p>
                <p className="truncate text-[11px] opacity-70">
                  <code>{item.key}</code>
                </p>
                {item.meta ? (
                  <p className="truncate text-[11px] opacity-60">{item.meta}</p>
                ) : null}
                {item.updatedAt ? (
                  <p className="truncate text-[11px] opacity-50">
                    {formatUpdatedAt(item.updatedAt)}
                  </p>
                ) : null}
              </button>
            ))
          )}
        </nav>
      </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Center: editor                                                      */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {selectedItem ? (
          <>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <p className="text-sm font-semibold">{selectedItem.label}</p>
                <p className="text-xs text-muted-foreground">
                  key: <code className="text-xs">{selectedItem.key}</code>
                  {selectedItem.updatedAt ? (
                    <> &middot; updated: {formatUpdatedAt(selectedItem.updatedAt)}</>
                  ) : null}
                  {selectedItem.meta ? (
                    <> &middot; {selectedItem.meta}</>
                  ) : null}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* Mode toggle */}
                <div className="flex rounded-md border border-border">
                  <button
                    type="button"
                    onClick={editorMode === "json" ? handleSwitchToVisual : undefined}
                    disabled={editorMode === "visual"}
                    className={`h-7 rounded-l-md px-2.5 text-xs transition-colors ${
                      editorMode === "visual"
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-accent"
                    }`}
                  >
                    Formular
                  </button>
                  <button
                    type="button"
                    onClick={editorMode === "visual" ? handleSwitchToJson : undefined}
                    disabled={editorMode === "json"}
                    className={`h-7 rounded-r-md border-l border-border px-2.5 text-xs transition-colors ${
                      editorMode === "json"
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-accent"
                    }`}
                  >
                    Rohes JSON
                  </button>
                </div>

                {/* Preview toggle */}
                {effectivePreviewUrl ? (
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className={`h-7 rounded-md border px-2.5 text-xs transition-colors ${
                      showPreview
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    {showPreview ? "Vorschau ausblenden" : "Vorschau anzeigen"}
                  </button>
                ) : null}

                {effectivePreviewUrl ? (
                  <a
                    href={effectivePreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center justify-center rounded-md border border-border px-2.5 text-xs hover:bg-accent"
                  >
                    Seite öffnen
                  </a>
                ) : null}

                {editorMode === "json" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFormat}
                    disabled={isPending}
                    className="h-7 text-xs"
                  >
                    Formatieren
                  </Button>
                ) : null}

                <Button
                  type="button"
                  size="sm"
                  onClick={handleSave}
                  disabled={isPending || !selectedKey}
                  className="h-7 text-xs"
                >
                  {isPending ? "Speichert …" : "Speichern"}
                </Button>
              </div>
            </div>

            {/* Status banner */}
            {saveStatus === "success" ? (
              <div className="border-b border-emerald-400/40 bg-emerald-50/20 px-4 py-2 text-xs text-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-400">
                {saveMessage}
              </div>
            ) : saveStatus === "error" ? (
              <div className="border-b border-red-400/40 bg-red-50/20 px-4 py-2 text-xs text-red-700 dark:bg-red-900/10 dark:text-red-400">
                Error: {saveMessage}
              </div>
            ) : null}

            {/* JSON error */}
            {jsonError ? (
              <div className="border-b border-amber-400/40 bg-amber-50/20 px-4 py-2 text-xs text-amber-700 dark:bg-amber-900/10 dark:text-amber-400">
                {jsonError}
              </div>
            ) : null}

            {/* Editor body + optional preview pane */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
              {/* Editor pane */}
              <div
                className={`flex flex-col overflow-y-auto p-4 ${
                  showPreview && effectivePreviewUrl
                    ? "w-1/2 border-r border-border"
                    : "w-full"
                }`}
              >
                {/* Abschnitte & Reihenfolge — nur wenn die Seite Sektions-Defs hat */}
                {editorMode === "visual" && sectionSaveAction && selectedItem.sections?.length ? (
                  <details className="mb-4 rounded-md border border-primary/30 bg-card open:pb-4" open>
                    <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">
                      Abschnitte &amp; Reihenfolge
                    </summary>
                    <div className="px-4">
                      <LandingWidgetOrderPanel
                        key={selectedItem.key}
                        widgets={selectedItem.sections}
                        saveAction={async (order, enabledMap) =>
                          sectionSaveAction(selectedItem.key, order, enabledMap)
                        }
                      />
                    </div>
                  </details>
                ) : null}

                {editorMode === "visual" ? (
                  <PropFields
                    key={selectedItem.key}
                    schema={selectedItem.schema ?? {}}
                    values={workingProps}
                    inheritedValues={selectedItem.defaultProps}
                    onChange={handleVisualChange}
                    onReset={handleVisualReset}
                    collapsible
                    includeValueKeys
                    onOpenKeyChange={(key) => {
                      setOpenGroupKey(key);
                    }}
                  />
                ) : (
                  <>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      default_props (JSON)
                    </p>
                    <textarea
                      value={jsonValue}
                      onChange={(e) => handleJsonChange(e.target.value)}
                      spellCheck={false}
                      className="min-h-[200px] flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 font-mono text-xs leading-relaxed outline-hidden focus:border-primary"
                      placeholder="{}"
                    />
                  </>
                )}
              </div>

              {/* Preview pane */}
              {showPreview && effectivePreviewUrl ? (
                <div className="flex w-1/2 flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <span className="text-xs text-muted-foreground">
                      Preview: <code className="text-[11px]">{effectivePreviewUrl}</code>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewKey((k) => k + 1)}
                      className="rounded border border-border px-2 py-0.5 text-[11px] hover:bg-accent"
                    >
                      Reload
                    </button>
                  </div>
                  <iframe
                    ref={iframeRef}
                    key={`${effectivePreviewUrl}__${previewKey}`}
                    src={effectivePreviewUrl}
                    onLoad={() => scrollPreviewToGroup(openGroupKeyRef.current, false)}
                    className="flex-1 border-0"
                    title={`Preview: ${selectedItem.label}`}
                    sandbox="allow-scripts allow-same-origin allow-forms"
                  />
                </div>
              ) : null}
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Select an item from the list to edit its props.
          </div>
        )}
      </div>
    </div>
  );
}
