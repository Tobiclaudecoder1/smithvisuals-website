/* eslint-disable @next/next/no-img-element */
"use client";

import { BUILDER_PROP_TYPES, type BuilderPropType } from "@/lib/page-builder/types";
import { getDefaultPropsForBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import JsonObjectBuilder from "@/components/admin/props/json-object-builder";
import {
  inferPropsSchemaFromProps,
  normalizePropsSchema,
} from "@/lib/page-builder/props-schema";
import { renderBuilderRuntimeHtml } from "@/lib/page-builder/runtime-html";
import { normalizeStoragePath } from "@/lib/storage/media";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type ComponentEditorProps = {
  initialKey: string;
  initialName: string;
  initialHtml: string;
  initialSourceCode?: string;
  initialDefaultProps?: Record<string, unknown>;
  initialPropsSchema?: Record<string, unknown>;
  readOnly?: boolean;
  propsOnly?: boolean;
  lockReason?: string;
  isCreate?: boolean;
};


type SaveComponentResponse = {
  ok: true;
  key: string;
  path: string | null;
  sourceCode: string;
  defaultProps: Record<string, unknown>;
  propsSchema: Record<string, unknown>;
  fileWritten: boolean;
  warnings?: string[];
};

type LoadComponentResponse = {
  ok: true;
  component: {
    key: string;
    name: string | null;
    template_html: string | null;
    source_code: string | null;
    default_props: Record<string, unknown> | null;
    props_schema: Record<string, unknown> | null;
  };
};

type MediaEntry = {
  name: string;
  type: "folder" | "file";
  path: string;
  publicUrl: string | null;
  size: number | null;
  updatedAt: string | null;
};

type PropRow = {
  id: string;
  key: string;
  type: BuilderPropType;
  label: string;
  description: string;
  required: boolean;
  defaultValueText: string;
  defaultValueBool: boolean;
};

// Der kanonische Satz aus lib/page-builder/types.ts. Vorher stand hier eine
// eigene Union mit 7 statt 15 Mitgliedern: jeder Typ, der hier fehlte (select,
// link, group, repeater, …), fiel in resolvePropType() still auf einen anderen
// zurück und verlor dabei seine Definition — dieselbe Fehlerklasse wie der
// verworfene `flat`-Marker.
const PROP_TYPES: BuilderPropType[] = [...BUILDER_PROP_TYPES];

const HTML_SNIPPETS: Array<{ label: string; snippet: string }> = [
  {
    label: "Abschnitt",
    snippet:
      "<section class=\"px-4 py-10\">\n  <div class=\"mx-auto max-w-5xl\">\n    <h2 class=\"text-3xl font-semibold\">Titel</h2>\n    <p class=\"mt-3 text-muted-foreground\">Beschreibung...</p>\n  </div>\n</section>",
  },
  {
    label: "Überschrift",
    snippet: "<h2 class=\"text-3xl font-semibold tracking-tight\">Titel</h2>",
  },
  {
    label: "Absatz",
    snippet:
      "<p class=\"text-base leading-7 text-muted-foreground\">Textabschnitt...</p>",
  },
  {
    label: "Button",
    snippet:
      "<a href=\"/contact\" class=\"inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground\">Jetzt starten</a>",
  },
  {
    label: "Bild",
    snippet:
      "<img src=\"/placeholder.png\" alt=\"Bild\" class=\"h-auto w-full rounded-xl object-cover\" />",
  },
  {
    label: "Karte",
    snippet:
      "<article class=\"rounded-xl border border-border bg-card p-4\">\n  <h3 class=\"text-lg font-semibold\">Karten-Titel</h3>\n  <p class=\"mt-2 text-sm text-muted-foreground\">Karten-Text …</p>\n</article>",
  },
  {
    label: "2-Spalten-Raster",
    snippet:
      "<div class=\"grid gap-4 md:grid-cols-2\">\n  <div class=\"rounded-xl border border-border p-4\">Spalte 1</div>\n  <div class=\"rounded-xl border border-border p-4\">Spalte 2</div>\n</div>",
  },
  {
    label: "Liste",
    snippet:
      "<ul class=\"space-y-2 text-sm\">\n  <li>- Punkt 1</li>\n  <li>- Punkt 2</li>\n  <li>- Punkt 3</li>\n</ul>",
  },
];

function normalizeKey(input: string) {
  return input.trim().toLowerCase().replace(/\s+/g, "-");
}

function createRowId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function resolvePropType(
  propKey: string,
  value: unknown,
  schemaType: unknown,
): BuilderPropType {
  if (typeof schemaType === "string" && PROP_TYPES.includes(schemaType as BuilderPropType)) {
    return schemaType as BuilderPropType;
  }

  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return "number";
  if (Array.isArray(value)) {
    if (
      /(images|image|img|gallery|photos|mockimages|thumbnails|slides)/i.test(propKey) &&
      value.every((item) => typeof item === "string")
    ) {
      return "image_list";
    }
    return "json";
  }
  if (value && typeof value === "object") return "json";

  if (typeof value === "string") {
    if (/(image|img|logo|icon|photo|banner|src|url)/i.test(propKey)) {
      return "image";
    }

    return value.length > 140 || value.includes("\n") ? "longtext" : "text";
  }

  return "text";
}

function defaultValueToText(type: BuilderPropType, value: unknown) {
  if (value === undefined || value === null) {
    return "";
  }

  if (type === "boolean") {
    return "";
  }

  if (type === "number") {
    return typeof value === "number" ? String(value) : "";
  }

  if (type === "image_list") {
    if (!Array.isArray(value)) {
      return "";
    }

    return value.filter((item) => typeof item === "string").join("\n");
  }

  if (type === "json") {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return "";
    }
  }

  return typeof value === "string" ? value : String(value);
}

function rowsFromProps(
  defaultProps: Record<string, unknown>,
  propsSchemaInput: Record<string, unknown> | undefined,
) {
  const propsSchema = normalizePropsSchema(propsSchemaInput);
  const keys = new Set<string>([
    ...Object.keys(defaultProps ?? {}),
    ...Object.keys(propsSchema),
  ]);

  const rows: PropRow[] = [];

  keys.forEach((key) => {
    const schemaEntry = propsSchema[key] ?? { type: "text" as BuilderPropType };
    const sourceValue =
      key in defaultProps
        ? defaultProps[key]
        : "defaultValue" in schemaEntry
          ? schemaEntry.defaultValue
          : undefined;
    const type = resolvePropType(key, sourceValue, schemaEntry.type);

    rows.push({
      id: createRowId(),
      key,
      type,
      label: typeof schemaEntry.label === "string" ? schemaEntry.label : "",
      description:
        typeof schemaEntry.description === "string" ? schemaEntry.description : "",
      required: Boolean(schemaEntry.required),
      defaultValueText: defaultValueToText(type, sourceValue),
      defaultValueBool: Boolean(sourceValue),
    });
  });

  return rows;
}

function parseRowsToPayload(rows: PropRow[]) {
  const defaultProps: Record<string, unknown> = {};
  const propsSchema: Record<string, unknown> = {};
  const keySet = new Set<string>();

  rows.forEach((row, index) => {
    const key = row.key.trim();
    if (!key) {
      throw new Error(`Prop #${index + 1}: key is required.`);
    }

    if (keySet.has(key)) {
      throw new Error(`Duplicate prop key: "${key}".`);
    }
    keySet.add(key);

    let parsedValue: unknown;
    let hasDefaultValue = true;

    if (row.type === "boolean") {
      parsedValue = row.defaultValueBool;
    } else if (row.type === "number") {
      const text = row.defaultValueText.trim();
      if (!text) {
        hasDefaultValue = false;
      } else {
        const numeric = Number(text);
        if (Number.isNaN(numeric)) {
          throw new Error(`Prop "${key}": default value must be a number.`);
        }
        parsedValue = numeric;
      }
    } else if (row.type === "image_list") {
      const values = row.defaultValueText
        .split(/\r?\n|,/g)
        .map((item) => item.trim())
        .filter(Boolean);
      if (values.length === 0) {
        hasDefaultValue = false;
      } else {
        parsedValue = values;
      }
    } else if (row.type === "json") {
      const text = row.defaultValueText.trim();
      if (!text) {
        parsedValue = {};
      } else {
        try {
          parsedValue = JSON.parse(text);
        } catch {
          throw new Error(`Prop "${key}": invalid JSON default value.`);
        }
      }
    } else {
      const text = row.defaultValueText;
      if (text.trim().length === 0) {
        hasDefaultValue = false;
      } else {
        parsedValue = text;
      }
    }

    if (hasDefaultValue) {
      defaultProps[key] = parsedValue;
    }

    const schemaEntry: Record<string, unknown> = {
      type: row.type,
    };

    if (row.label.trim()) {
      schemaEntry.label = row.label.trim();
    }

    if (row.description.trim()) {
      schemaEntry.description = row.description.trim();
    }

    if (row.required) {
      schemaEntry.required = true;
    }

    if (hasDefaultValue) {
      schemaEntry.defaultValue = parsedValue;
    }

    propsSchema[key] = schemaEntry;
  });

  return { defaultProps, propsSchema };
}

const TYPE_LABELS: Record<BuilderPropType, string> = {
  text: "Text",
  longtext: "Langtext",
  html: "HTML",
  number: "Zahl",
  boolean: "Ja/Nein",
  image: "Bild",
  image_list: "Bildliste",
  video: "Video",
  text_list: "Textliste",
  select: "Auswahl",
  link: "Link",
  group: "Gruppe",
  repeater: "Wiederholung",
  color: "Farbe",
  json: "JSON",
};

function getTypeLabel(type: BuilderPropType) {
  return TYPE_LABELS[type] ?? type;
}

function cloneRows(rows: PropRow[]) {
  return rows.map((row) => ({ ...row, id: createRowId() }));
}

function defaultValueSeedForType(type: BuilderPropType) {
  if (type === "number") return "0";
  if (type === "json") return "{}";
  return "";
}

function createEmptyPropRow(type: BuilderPropType = "text"): PropRow {
  return {
    id: createRowId(),
    key: "",
    type,
    label: "",
    description: "",
    required: false,
    defaultValueText: defaultValueSeedForType(type),
    defaultValueBool: false,
  };
}

function isImageFile(name: string) {
  return /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(name);
}

export default function ComponentEditor({
  initialKey,
  initialName,
  initialHtml,
  initialSourceCode,
  initialDefaultProps,
  initialPropsSchema,
  readOnly = false,
  propsOnly = false,
  lockReason,
  isCreate = false,
}: ComponentEditorProps) {
  const router = useRouter();
  const htmlTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const initialRows = useMemo(
    () => rowsFromProps(initialDefaultProps ?? {}, initialPropsSchema),
    [initialDefaultProps, initialPropsSchema],
  );

  const [componentKey, setComponentKey] = useState(initialKey);
  const [componentName, setComponentName] = useState(initialName);
  const [html, setHtml] = useState(initialHtml);
  const [sourceCode, setSourceCode] = useState(initialSourceCode ?? "");
  const [propRows, setPropRows] = useState<PropRow[]>(initialRows);
  const [propSearchTerm, setPropSearchTerm] = useState("");
  const [newPropType, setNewPropType] = useState<BuilderPropType>("text");
  const [collapsedPropRows, setCollapsedPropRows] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialRows.map((row) => [row.id, true])),
  );
  const [savedPropRows, setSavedPropRows] = useState<PropRow[]>(initialRows);
  const [writeFile, setWriteFile] = useState(false);
  // Only "loading" when there is an existing component to fetch. New components
  // (or a missing key) have nothing to load, so they start ready.
  const [isLoadingData, setIsLoadingData] = useState(!isCreate && Boolean(initialKey));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isError, setIsError] = useState(false);
  const [mediaTargetRowId, setMediaTargetRowId] = useState<string | null>(null);
  const [mediaTargetMode, setMediaTargetMode] = useState<"replace" | "append-list">(
    "replace",
  );
  const [mediaEntries, setMediaEntries] = useState<MediaEntry[]>([]);
  const [mediaBucket, setMediaBucket] = useState("frontend");
  const [mediaPath, setMediaPath] = useState("");
  const [mediaParentPath, setMediaParentPath] = useState("");
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const normalizedKey = useMemo(() => normalizeKey(componentKey), [componentKey]);

  const generatedPayloadPreview = useMemo(() => {
    try {
      return parseRowsToPayload(propRows);
    } catch {
      return { defaultProps: {}, propsSchema: {} };
    }
  }, [propRows]);
  const previewHtml = useMemo(
    () => renderBuilderRuntimeHtml(html, generatedPayloadPreview.defaultProps) ?? "",
    [generatedPayloadPreview.defaultProps, html],
  );
  const normalizedPropSearch = propSearchTerm.trim().toLowerCase();
  const visiblePropRows = useMemo(() => {
    if (!normalizedPropSearch) return propRows;
    return propRows.filter((row) => {
      const haystack = [row.key, row.type, row.label, row.description]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedPropSearch);
    });
  }, [normalizedPropSearch, propRows]);
  const duplicateKeys = useMemo(() => {
    const counts = new Map<string, number>();
    propRows.forEach((row) => {
      const key = row.key.trim();
      if (!key) return;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    const duplicates = new Set<string>();
    counts.forEach((count, key) => {
      if (count > 1) {
        duplicates.add(key);
      }
    });
    return duplicates;
  }, [propRows]);
  const requiredCount = useMemo(
    () => propRows.filter((row) => row.required).length,
    [propRows],
  );

  useEffect(() => {
    // Nothing to fetch for new components or a missing key; the initial
    // `isLoadingData` state already reflects "ready" in that case.
    if (isCreate || !initialKey) {
      return;
    }

    let isMounted = true;

    async function loadComponent() {
      try {
        const response = await fetch(
          `/api/admin/componenten/${encodeURIComponent(initialKey)}`,
        );
        const body = (await response.json().catch(() => ({}))) as
          | LoadComponentResponse
          | { error?: string };

        if (!isMounted || !response.ok || !("ok" in body && body.ok)) {
          return;
        }

        setComponentName(body.component.name ?? body.component.key);
        setHtml(body.component.template_html ?? "");
        setSourceCode(body.component.source_code ?? "");
        const loadedRows = rowsFromProps(
          body.component.default_props ?? {},
          normalizePropsSchema(body.component.props_schema),
        );
        setPropRows(loadedRows);
        setSavedPropRows(loadedRows);
      } finally {
        if (isMounted) {
          setIsLoadingData(false);
        }
      }
    }

    void loadComponent();

    return () => {
      isMounted = false;
    };
  }, [initialKey, isCreate]);

  // Keep the collapsed-state map in sync with the current rows: preserve user
  // toggles for existing rows, default new rows to collapsed, drop removed rows.
  // Adjusted during render (rather than in an effect) by tracking the prop-row
  // id signature — see https://react.dev/learn/you-might-not-need-an-effect.
  const propRowIdSignature = propRows.map((row) => row.id).join("|");
  const [lastPropRowIdSignature, setLastPropRowIdSignature] =
    useState(propRowIdSignature);
  if (lastPropRowIdSignature !== propRowIdSignature) {
    setLastPropRowIdSignature(propRowIdSignature);
    setCollapsedPropRows((current) => {
      const next: Record<string, boolean> = {};
      for (const row of propRows) {
        next[row.id] = row.id in current ? Boolean(current[row.id]) : true;
      }
      return next;
    });
  }

  const insertHtmlSnippet = (snippet: string) => {
    if (readOnly || propsOnly) return;

    const textarea = htmlTextareaRef.current;

    if (!textarea) {
      setHtml((current) => `${current}\n${snippet}`.trim());
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const next = html.slice(0, start) + snippet + html.slice(end);

    setHtml(next);

    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + snippet.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const addPropRow = (type: BuilderPropType = newPropType) => {
    setPropRows((current) => [
      ...current,
      createEmptyPropRow(type),
    ]);
  };

  const removePropRow = (id: string) => {
    setPropRows((current) => current.filter((row) => row.id !== id));
  };

  const duplicatePropRow = (id: string) => {
    setPropRows((current) => {
      const index = current.findIndex((row) => row.id === id);
      if (index === -1) return current;
      const target = current[index];
      const duplicated: PropRow = {
        ...target,
        id: createRowId(),
        key: target.key.trim() ? `${target.key.trim()}_copy` : "",
      };
      return [...current.slice(0, index + 1), duplicated, ...current.slice(index + 1)];
    });
  };

  const movePropRow = (id: string, direction: "up" | "down") => {
    setPropRows((current) => {
      const index = current.findIndex((row) => row.id === id);
      if (index === -1) return current;
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= current.length) return current;

      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
    });
  };

  const updatePropRow = (id: string, patch: Partial<PropRow>) => {
    setPropRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const togglePropRowCollapsed = (id: string) => {
    setCollapsedPropRows((current) => ({ ...current, [id]: !current[id] }));
  };

  const setAllPropRowsCollapsed = (collapsed: boolean) => {
    if (!collapsed) {
      setCollapsedPropRows({});
      return;
    }

    const next: Record<string, boolean> = {};
    propRows.forEach((row) => {
      next[row.id] = true;
    });
    setCollapsedPropRows(next);
  };

  const loadMediaEntries = async (path = "") => {
    const normalizedPath = normalizeStoragePath(path);
    setMediaLoading(true);
    setMediaError(null);

    try {
      const response = await fetch(
        `/api/admin/media/list?path=${encodeURIComponent(normalizedPath)}`,
        { cache: "no-store" },
      );
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        bucket?: string;
        path?: string;
        parentPath?: string;
        entries?: MediaEntry[];
      };

      if (!response.ok || !body.ok) {
        throw new Error(body.error ?? "Mediathek konnte nicht geladen werden.");
      }

      setMediaEntries(body.entries ?? []);
      setMediaBucket(body.bucket ?? "frontend");
      setMediaPath(body.path ?? "");
      setMediaParentPath(body.parentPath ?? "");
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : "Mediathek konnte nicht geladen werden.");
    } finally {
      setMediaLoading(false);
    }
  };

  const openMediaPicker = async (
    rowId: string,
    mode: "replace" | "append-list" = "replace",
  ) => {
    setMediaTargetRowId(rowId);
    setMediaTargetMode(mode);
    await loadMediaEntries(mediaPath);
  };

  const closeMediaPicker = () => {
    setMediaTargetRowId(null);
    setMediaTargetMode("replace");
    setMediaError(null);
  };

  const applySelectedMediaUrl = (url: string) => {
    if (!mediaTargetRowId) return;

    const target = propRows.find((row) => row.id === mediaTargetRowId);
    if (!target) {
      closeMediaPicker();
      return;
    }

    if (mediaTargetMode === "append-list") {
      const existing = target.defaultValueText
        .split(/\r?\n|,/g)
        .map((item) => item.trim())
        .filter(Boolean);
      if (!existing.includes(url)) {
        existing.push(url);
      }
      updatePropRow(mediaTargetRowId, { defaultValueText: existing.join("\n") });
    } else {
      updatePropRow(mediaTargetRowId, { defaultValueText: url });
    }

    closeMediaPicker();
  };

  const onUploadMediaFile = async (file: File | null) => {
    if (!file) return;
    setUploadingMedia(true);
    setMediaError(null);
    try {
      const payload = new FormData();
      payload.append("file", file);
      payload.append("directory", mediaPath);

      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: payload,
      });
      const body = (await response.json()) as { error?: string; publicUrl?: string };
      if (!response.ok) {
        throw new Error(body.error ?? "Upload fehlgeschlagen.");
      }
      await loadMediaEntries(mediaPath);
      if (body.publicUrl) {
        applySelectedMediaUrl(body.publicUrl);
      }
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : "Upload fehlgeschlagen.");
    } finally {
      setUploadingMedia(false);
    }
  };

  const resetPropsToSaved = () => {
    setPropRows(cloneRows(savedPropRows));
    setIsError(false);
    setMessage("Props wurden auf den letzten gespeicherten Stand zurückgesetzt.");
  };

  const resetPropsToRegistryDefault = () => {
    const resolvedKey = normalizeKey(componentKey || initialKey);
    const registryDefaults = getDefaultPropsForBuilderComponent(resolvedKey);
    const registrySchema = inferPropsSchemaFromProps(registryDefaults);

    setPropRows(rowsFromProps(registryDefaults, registrySchema));
    setIsError(false);
    setMessage(
      Object.keys(registryDefaults).length > 0
        ? "Props wurden auf Registry-Defaults zurückgesetzt."
        : "Keine Registry-Defaults gefunden. Props wurden geleert.",
    );
  };

  const handleSave = async () => {
    if (readOnly) {
      return;
    }

    setIsSaving(true);
    setMessage(null);
    setWarnings([]);
    setIsError(false);

    try {
      if (!normalizedKey) {
        throw new Error("Komponenten-Key ist erforderlich.");
      }

      if (!propsOnly && !html.trim()) {
        throw new Error("HTML ist erforderlich.");
      }

      const parsedPayload = parseRowsToPayload(propRows);

      const response = await fetch(
        `/api/admin/componenten/${encodeURIComponent(normalizedKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key: normalizedKey,
            name: componentName,
            html,
            defaultProps: parsedPayload.defaultProps,
            propsSchema: parsedPayload.propsSchema,
            writeFile: propsOnly ? false : writeFile,
            saveMode: propsOnly ? "props" : "full",
          }),
        },
      );

      const body = (await response.json().catch(() => ({}))) as
        | SaveComponentResponse
        | { error?: string };

      if (!response.ok || !("ok" in body && body.ok)) {
        const errorMessage =
          "error" in body && typeof body.error === "string"
            ? body.error
            : "Komponente konnte nicht gespeichert werden.";
        throw new Error(errorMessage);
      }

      setSourceCode(body.sourceCode);
      const persistedRows = rowsFromProps(
        body.defaultProps ?? {},
        body.propsSchema ?? {},
      );
      setPropRows(persistedRows);
      setSavedPropRows(persistedRows);
      setWarnings(body.warnings ?? []);
      setMessage(
        body.fileWritten
          ? "Komponente gespeichert und Datei erzeugt."
          : "Komponente in der Datenbank gespeichert.",
      );

      if (isCreate) {
        router.replace(`/admin/components/${body.key}`);
      }
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Speichern fehlgeschlagen.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {isCreate ? "Komponente erstellen" : `Komponente bearbeiten: ${initialKey}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            {propsOnly
              ? "Registry-Komponente: Props und Props-Schema bearbeiten."
              : "Interaktiver Komponenten-Editor mit HTML-Snippets und strukturierten Props."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/admin/components")}
            className="rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
          >
            Zurück
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || readOnly}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {readOnly
              ? "Nur lesbar"
              : isSaving
                ? "Speichert …"
                : propsOnly
                  ? "Props speichern"
                  : "Komponente speichern"}
          </button>
        </div>
      </div>

      {readOnly ? (
        <div className="mb-4 rounded-md border border-amber-400/40 bg-amber-100/20 px-4 py-2 text-sm text-amber-800">
          {lockReason ??
            "Diese Komponente ist statisch und kann hier nicht bearbeitet werden."}
        </div>
      ) : null}
      {propsOnly && !readOnly ? (
        <div className="mb-4 rounded-md border border-blue-400/40 bg-blue-100/20 px-4 py-2 text-sm text-blue-800">
          Diese native Registry-Komponente nutzt Quellcode aus dem Projekt. Hier sind nur
          `default_props` und `props_schema` editierbar.
        </div>
      ) : null}

      {message ? (
        <div
          className={cn(
            "mb-4 rounded-md border px-4 py-2 text-sm",
            isError
              ? "border-red-400/50 bg-red-100/20 text-red-700"
              : "border-emerald-400/50 bg-emerald-100/20 text-emerald-700",
          )}
        >
          {message}
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div className="mb-4 rounded-md border border-amber-400/40 bg-amber-100/20 px-4 py-2 text-sm text-amber-800">
          {warnings.map((warning, index) => (
            <p key={`${warning}-${index}`}>{warning}</p>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Editor
          </h2>

          <label className="grid gap-1 text-sm">
            <span>Komponenten-Key</span>
            <input
              value={componentKey}
              onChange={(event) => setComponentKey(event.target.value)}
              disabled={!isCreate || readOnly}
              className="h-10 rounded-md border border-input bg-background px-3 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Name</span>
            <input
              value={componentName}
              onChange={(event) => setComponentName(event.target.value)}
              disabled={readOnly}
              className="h-10 rounded-md border border-input bg-background px-3 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>

          {propsOnly ? null : (
            <div className="grid gap-2 text-sm">
              <span>HTML Bausteine</span>
              <div className="flex flex-wrap gap-2">
                {HTML_SNIPPETS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => insertHtmlSnippet(item.snippet)}
                    disabled={readOnly}
                    className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {propsOnly ? null : (
            <label className="grid gap-1 text-sm">
              <span>HTML</span>
              <textarea
                ref={htmlTextareaRef}
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                disabled={readOnly}
                className="min-h-[300px] rounded-md border border-input bg-background px-3 py-2 font-mono text-xs"
                placeholder="<section><h2>Meine Komponente</h2><p>Text...</p></section>"
              />
            </label>
          )}

          <div className="rounded-xl border border-border bg-background/70 p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="space-y-1">
                <p className="text-sm font-medium">Props-Baukasten</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="rounded border border-border bg-background px-2 py-0.5">
                    {propRows.length} Props
                  </span>
                  <span className="rounded border border-border bg-background px-2 py-0.5">
                    {requiredCount} Pflicht
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 ${
                      duplicateKeys.size > 0
                        ? "border-amber-500/50 bg-amber-100/20 text-amber-700"
                        : "border-border bg-background"
                    }`}
                  >
                    {duplicateKeys.size} doppelte Keys
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={newPropType}
                  onChange={(event) =>
                    setNewPropType(event.target.value as BuilderPropType)
                  }
                  disabled={readOnly}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs disabled:opacity-50"
                >
                  {PROP_TYPES.map((type) => (
                    <option key={`add-${type}`} value={type}>
                      {getTypeLabel(type)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => addPropRow()}
                  disabled={readOnly}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                >
                  + {getTypeLabel(newPropType)} hinzufügen
                </button>
                <button
                  type="button"
                  onClick={resetPropsToSaved}
                  disabled={readOnly}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                >
                  Auf gespeicherten Stand
                </button>
                <button
                  type="button"
                  onClick={resetPropsToRegistryDefault}
                  disabled={readOnly}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                >
                  Auf Standard zurücksetzen
                </button>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <input
                value={propSearchTerm}
                onChange={(event) => setPropSearchTerm(event.target.value)}
                className="h-9 min-w-56 flex-1 rounded-md border border-input bg-background px-2 text-xs"
                placeholder="Props durchsuchen …"
              />
              <button
                type="button"
                onClick={() => setAllPropRowsCollapsed(true)}
                className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                disabled={propRows.length === 0}
              >
                Alle einklappen
              </button>
              <button
                type="button"
                onClick={() => setAllPropRowsCollapsed(false)}
                className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                disabled={propRows.length === 0}
              >
                Alle ausklappen
              </button>
            </div>

            {propRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Noch keine Props definiert. Füge oben eine Prop hinzu.
              </p>
            ) : visiblePropRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Keine Props für den Suchbegriff gefunden.
              </p>
            ) : (
              <div className="space-y-3">
                {visiblePropRows.map((row) => {
                  const rowIndex = propRows.findIndex((entry) => entry.id === row.id);
                  const key = row.key.trim();
                  const rowIssues: string[] = [];

                  if (!key) {
                    rowIssues.push("Key fehlt");
                  }
                  if (key && duplicateKeys.has(key)) {
                    rowIssues.push("Key ist doppelt");
                  }
                  if (
                    row.type === "number" &&
                    row.defaultValueText.trim().length > 0 &&
                    Number.isNaN(Number(row.defaultValueText.trim()))
                  ) {
                    rowIssues.push("Default ist keine Zahl");
                  }
                  if (row.type === "json") {
                    const trimmed = row.defaultValueText.trim();
                    if (trimmed.length > 0) {
                      try {
                        JSON.parse(trimmed);
                      } catch {
                        rowIssues.push("JSON Default ist ungültig");
                      }
                    }
                  }

                  return (
                    <div
                      key={row.id}
                      className={`rounded-lg border bg-card p-3 ${
                        rowIssues.length > 0 ? "border-amber-500/60" : "border-border"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="flex min-w-0 items-center gap-2 truncate text-xs font-semibold">
                          <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            #{rowIndex + 1}
                          </span>
                          <span className="truncate">{key || "Neuer Prop"}</span>
                          <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            {getTypeLabel(row.type)}
                          </span>
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => movePropRow(row.id, "up")}
                            disabled={readOnly || rowIndex <= 0}
                            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-40"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => movePropRow(row.id, "down")}
                            disabled={readOnly || rowIndex === -1 || rowIndex >= propRows.length - 1}
                            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-40"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicatePropRow(row.id)}
                            disabled={readOnly}
                            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50"
                          >
                            Duplizieren
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePropRowCollapsed(row.id)}
                            disabled={readOnly}
                            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50"
                          >
                            {collapsedPropRows[row.id] ? "Ausklappen" : "Einklappen"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removePropRow(row.id)}
                            disabled={readOnly}
                            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50"
                          >
                            Entfernen
                          </button>
                        </div>
                      </div>

                      {rowIssues.length > 0 ? (
                        <div className="mb-2 rounded-md border border-amber-500/40 bg-amber-100/20 px-2 py-1 text-[11px] text-amber-700">
                          {rowIssues.join(" · ")}
                        </div>
                      ) : null}

                      {collapsedPropRows[row.id] ? null : (
                        <>
                          <div className="grid gap-2 md:grid-cols-2">
                            <label className="grid gap-1 text-xs">
                              <span>Key</span>
                              <input
                                value={row.key}
                                onChange={(event) =>
                                  updatePropRow(row.id, { key: event.target.value })
                                }
                                disabled={readOnly}
                                className="h-9 rounded-md border border-input bg-background px-2"
                                placeholder="title"
                              />
                            </label>

                            <label className="grid gap-1 text-xs">
                              <span>Typ</span>
                              <select
                                value={row.type}
                                onChange={(event) =>
                                  updatePropRow(row.id, {
                                    type: event.target.value as BuilderPropType,
                                    defaultValueText: defaultValueSeedForType(
                                      event.target.value as BuilderPropType,
                                    ),
                                    defaultValueBool: false,
                                  })
                                }
                                disabled={readOnly}
                                className="h-9 rounded-md border border-input bg-background px-2"
                              >
                                {PROP_TYPES.map((type) => (
                                  <option key={type} value={type}>
                                    {getTypeLabel(type)}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="grid gap-1 text-xs">
                              <span>Label</span>
                              <input
                                value={row.label}
                                onChange={(event) =>
                                  updatePropRow(row.id, { label: event.target.value })
                                }
                                disabled={readOnly}
                                className="h-9 rounded-md border border-input bg-background px-2"
                                placeholder="Titel"
                              />
                            </label>

                            <label className="grid gap-1 text-xs">
                              <span>Beschreibung</span>
                              <input
                                value={row.description}
                                onChange={(event) =>
                                  updatePropRow(row.id, {
                                    description: event.target.value,
                                  })
                                }
                                disabled={readOnly}
                                className="h-9 rounded-md border border-input bg-background px-2"
                                placeholder="Beschreibung für Editor"
                              />
                            </label>
                          </div>

                          <div className="mt-2 grid gap-2">
                            {row.type === "boolean" ? (
                              <label className="flex items-center gap-2 text-xs">
                                <input
                                  type="checkbox"
                                  checked={row.defaultValueBool}
                                  onChange={(event) =>
                                    updatePropRow(row.id, {
                                      defaultValueBool: event.target.checked,
                                    })
                                  }
                                  disabled={readOnly}
                                />
                                <span>Standardwert: true</span>
                              </label>
                            ) : row.type === "image_list" ? (
                              <div className="grid gap-1 text-xs">
                                <span>Standardwert (eine Bild-URL pro Zeile)</span>
                                <div className="flex gap-2">
                                  <textarea
                                    value={row.defaultValueText}
                                    onChange={(event) =>
                                      updatePropRow(row.id, {
                                        defaultValueText: event.target.value,
                                      })
                                    }
                                    disabled={readOnly}
                                    className="min-h-20 flex-1 rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs"
                                    placeholder="/image-a.png\n/image-b.png"
                                  />
                                  <div className="flex flex-col gap-2">
                                    <button
                                      type="button"
                                      className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50"
                                      onClick={() => {
                                        void openMediaPicker(row.id, "append-list");
                                      }}
                                      disabled={readOnly}
                                    >
                                      + Media
                                    </button>
                                    <button
                                      type="button"
                                      className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50"
                                      onClick={() =>
                                        updatePropRow(row.id, { defaultValueText: "" })
                                      }
                                      disabled={readOnly}
                                    >
                                      Clear
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : row.type === "longtext" ? (
                              <label className="grid gap-1 text-xs">
                                <span>Standardwert</span>
                                <textarea
                                  value={row.defaultValueText}
                                  onChange={(event) =>
                                    updatePropRow(row.id, {
                                      defaultValueText: event.target.value,
                                    })
                                  }
                                  disabled={readOnly}
                                  className="min-h-20 rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs"
                                  placeholder="Text …"
                                />
                              </label>
                            ) : row.type === "json" ? (
                              <div className="grid gap-1 text-xs">
                                <span>Standardwert</span>
                                <JsonObjectBuilder
                                  value={row.defaultValueText}
                                  onChange={(next) =>
                                    updatePropRow(row.id, {
                                      defaultValueText: next,
                                    })
                                  }
                                  disabled={readOnly}
                                />
                              </div>
                            ) : row.type === "image" ? (
                              <label className="grid gap-1 text-xs">
                                <span>Standardwert</span>
                                <div className="flex gap-2">
                                  <input
                                    value={row.defaultValueText}
                                    onChange={(event) =>
                                      updatePropRow(row.id, {
                                        defaultValueText: event.target.value,
                                      })
                                    }
                                    disabled={readOnly}
                                    className="h-9 flex-1 rounded-md border border-input bg-background px-2"
                                    placeholder="https://... oder /storage/..."
                                  />
                                  <button
                                    type="button"
                                    className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50"
                                    onClick={() => {
                                      void openMediaPicker(row.id);
                                    }}
                                    disabled={readOnly}
                                  >
                                    Media
                                  </button>
                                </div>
                              </label>
                            ) : (
                              <label className="grid gap-1 text-xs">
                                <span>Standardwert</span>
                                <input
                                  value={row.defaultValueText}
                                  onChange={(event) =>
                                    updatePropRow(row.id, {
                                      defaultValueText: event.target.value,
                                    })
                                  }
                                  disabled={readOnly}
                                  className="h-9 rounded-md border border-input bg-background px-2"
                                  placeholder={row.type === "number" ? "42" : "Wert"}
                                />
                              </label>
                            )}

                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-2 text-xs">
                                <input
                                  type="checkbox"
                                  checked={row.required}
                                  onChange={(event) =>
                                    updatePropRow(row.id, {
                                      required: event.target.checked,
                                    })
                                  }
                                  disabled={readOnly}
                                />
                                <span>Pflichtfeld</span>
                              </label>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {propsOnly ? null : (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={writeFile}
                disabled={readOnly}
                onChange={(event) => setWriteFile(event.target.checked)}
              />
              <span>Auch lokale TSX-Datei schreiben (nur wenn Server-Flag aktiv)</span>
            </label>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Preview
          </h2>
          {isLoadingData ? (
            <p className="text-xs text-muted-foreground">
              Aktuelle Komponentendaten werden geladen …
            </p>
          ) : null}
          <div className="rounded-md border border-border bg-background p-4">
            {previewHtml.trim().length > 0 ? (
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            ) : (
              <p className="text-sm text-muted-foreground">Noch keine Vorschau.</p>
            )}
          </div>

          <h2 className="pt-2 text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Generated TSX
          </h2>
          <pre className="max-h-[260px] overflow-auto rounded-md border border-border bg-background p-3 text-xs">
            <code>{sourceCode || "Noch nicht gespeichert."}</code>
          </pre>

          <h2 className="pt-2 text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Payload-Vorschau
          </h2>
          <div className="grid gap-2 md:grid-cols-2">
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Default Props</p>
              <pre className="max-h-[220px] overflow-auto rounded-md border border-border bg-background p-2 text-xs">
                <code>{JSON.stringify(generatedPayloadPreview.defaultProps, null, 2)}</code>
              </pre>
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Props Schema</p>
              <pre className="max-h-[220px] overflow-auto rounded-md border border-border bg-background p-2 text-xs">
                <code>{JSON.stringify(generatedPayloadPreview.propsSchema, null, 2)}</code>
              </pre>
            </div>
          </div>
        </section>
      </div>

      {mediaTargetRowId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-4xl rounded-xl border border-border bg-card p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">
                  {mediaTargetMode === "append-list"
                    ? "Bild wählen (an Liste anhängen)"
                    : "Bild aus dem Bucket wählen"}
                </p>
                <p className="text-xs text-muted-foreground">
                  bucket: {mediaBucket} / {mediaPath || ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded-md border px-2 py-1 text-xs"
                  onClick={() => {
                    void loadMediaEntries(mediaParentPath);
                  }}
                  disabled={mediaLoading || (!mediaPath && !mediaParentPath)}
                >
                  Eine Ebene hoch
                </button>
                <label className="cursor-pointer rounded-md border px-2 py-1 text-xs">
                  {uploadingMedia ? "Lädt hoch …" : "Hochladen"}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    disabled={uploadingMedia}
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      void onUploadMediaFile(file);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="rounded-md border px-2 py-1 text-xs"
                  onClick={closeMediaPicker}
                >
                  Schließen
                </button>
              </div>
            </div>

            {mediaError ? (
              <div className="mb-3 rounded-md border border-red-400/40 bg-red-100/20 px-3 py-2 text-xs text-red-700">
                {mediaError}
              </div>
            ) : null}

            <div className="max-h-[65vh] overflow-y-auto rounded-lg border border-border">
              {mediaLoading ? (
                <div className="p-4 text-sm text-muted-foreground">Mediathek wird geladen …</div>
              ) : mediaEntries.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">
                  Ordner ist leer. Lade das erste Bild hoch.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {mediaEntries.map((entry) => (
                    <li
                      key={entry.path}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{entry.name}</p>
                        <p className="text-xs text-muted-foreground">{entry.type}</p>
                      </div>
                      {entry.type === "folder" ? (
                        <button
                          type="button"
                          className="rounded-md border px-2 py-1 text-xs"
                          onClick={() => {
                            void loadMediaEntries(entry.path);
                          }}
                        >
                          Öffnen
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          {entry.publicUrl && isImageFile(entry.name) ? (
                            <img
                              src={entry.publicUrl}
                              alt={entry.name}
                              className="h-9 w-9 rounded border border-border object-cover"
                              loading="lazy"
                            />
                          ) : null}
                          <button
                            type="button"
                            className="rounded-md border px-2 py-1 text-xs"
                            onClick={() => {
                              if (entry.publicUrl) {
                                applySelectedMediaUrl(entry.publicUrl);
                              }
                            }}
                            disabled={!entry.publicUrl || !isImageFile(entry.name)}
                          >
                            {mediaTargetMode === "append-list" ? "Add" : "Use"}
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
