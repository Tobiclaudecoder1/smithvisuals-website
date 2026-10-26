"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type JsonFieldType = "text" | "number" | "boolean" | "object" | "array" | "null";
type JsonContainerType = "object" | "array";

type JsonContainer =
  | {
      kind: "object";
      value: Record<string, unknown>;
    }
  | {
      kind: "array";
      value: unknown[];
    };

type JsonFieldRow = {
  id: string;
  key: string;
  type: JsonFieldType;
  valueText: string;
  valueBool: boolean;
};

type JsonObjectBuilderProps = {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  className?: string;
  nested?: boolean;
};

function createRowId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseContainer(value: string) {
  const text = value.trim();
  if (!text) {
    return {
      container: { kind: "object", value: {} } as JsonContainer,
      error: null as string | null,
    };
  }

  try {
    const parsed = JSON.parse(text) as unknown;
    if (Array.isArray(parsed)) {
      return {
        container: { kind: "array", value: parsed } as JsonContainer,
        error: null as string | null,
      };
    }

    if (parsed && typeof parsed === "object") {
      return {
        container: { kind: "object", value: parsed as Record<string, unknown> } as JsonContainer,
        error: null as string | null,
      };
    }

    return { container: null, error: "JSON muss ein Objekt oder Array sein." };
  } catch {
    return { container: null, error: "JSON ist ungültig." };
  }
}

function inferType(value: unknown): JsonFieldType {
  if (value === null) return "null";
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return "number";
  if (Array.isArray(value)) return "array";
  if (value && typeof value === "object") return "object";
  return "text";
}

function valueToText(type: JsonFieldType, value: unknown) {
  if (type === "boolean") return "";
  if (type === "null") return "";
  if (type === "number") return typeof value === "number" ? String(value) : "";

  if (type === "object") {
    try {
      return JSON.stringify(value ?? {}, null, 2);
    } catch {
      return "{}";
    }
  }

  if (type === "array") {
    try {
      return JSON.stringify(Array.isArray(value) ? value : [], null, 2);
    } catch {
      return "[]";
    }
  }

  return typeof value === "string" ? value : String(value ?? "");
}

function rowsFromContainer(container: JsonContainer): JsonFieldRow[] {
  const sourceEntries =
    container.kind === "object"
      ? Object.entries(container.value)
      : container.value.map((entry, index) => [String(index), entry] as const);

  return sourceEntries.map(([key, value]) => {
    const type = inferType(value);
    return {
      id: createRowId(),
      key,
      type,
      valueText: valueToText(type, value),
      valueBool: Boolean(value),
    };
  });
}

function parseRowValue(row: JsonFieldRow, label: string) {
  if (row.type === "boolean") {
    return row.valueBool;
  }

  if (row.type === "null") {
    return null;
  }

  if (row.type === "number") {
    const text = row.valueText.trim();
    if (!text) {
      throw new Error(`"${label}" muss eine Zahl sein.`);
    }

    const numeric = Number(text);
    if (Number.isNaN(numeric)) {
      throw new Error(`"${label}" muss eine Zahl sein.`);
    }

    return numeric;
  }

  if (row.type === "object" || row.type === "array") {
    const text = row.valueText.trim();
    if (!text) {
      return row.type === "array" ? [] : {};
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`"${label}" hat ungültiges JSON.`);
    }

    if (row.type === "array") {
      if (!Array.isArray(parsed)) {
        throw new Error(`"${label}" muss ein JSON-Array sein.`);
      }
      return parsed;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`"${label}" muss ein JSON-Objekt sein.`);
    }

    return parsed;
  }

  return row.valueText;
}

export function rowsToJsonValue(rows: JsonFieldRow[], containerType: JsonContainerType) {
  if (containerType === "array") {
    return rows.map((row, index) => parseRowValue(row, `Item ${index + 1}`));
  }

  const result: Record<string, unknown> = {};
  const seen = new Set<string>();

  for (const row of rows) {
    const key = row.key.trim();
    if (!key) continue;

    if (seen.has(key)) {
      throw new Error(`"${key}" ist doppelt vorhanden.`);
    }
    seen.add(key);

    result[key] = parseRowValue(row, key);
  }

  return result;
}

function defaultValueTextByType(type: JsonFieldType) {
  if (type === "number") return "0";
  if (type === "object") return "{}";
  if (type === "array") return "[]";
  return "";
}

export default function JsonObjectBuilder({
  value,
  onChange,
  disabled = false,
  className,
  nested = false,
}: JsonObjectBuilderProps) {
  const [mode, setMode] = useState<"builder" | "raw">("builder");
  const parsed = useMemo(() => parseContainer(value), [value]);
  const [containerType, setContainerType] = useState<JsonContainerType>(
    parsed.container?.kind ?? "object",
  );
  const [rows, setRows] = useState<JsonFieldRow[]>(() =>
    rowsFromContainer(
      parsed.container ?? {
        kind: "object",
        value: {},
      },
    ),
  );
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [collapsedRows, setCollapsedRows] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(rows.map((row) => [row.id, true])),
  );
  // Der String, den die aktuellen Zeilen darstellen. Ein bool-Flag blieb hängen,
  // wenn eine Bearbeitung dieselbe Ausgabe erzeugte (z. B. neue Zeile mit leerem
  // Key) — der nächste echte externe Wechsel wurde dann verschluckt.
  const lastPropagatedRef = useRef(value);

  useEffect(() => {
    if (mode !== "builder" || !parsed.container) return;
    if (value === lastPropagatedRef.current) return;
    lastPropagatedRef.current = value;
    setContainerType(parsed.container.kind);
    setRows(rowsFromContainer(parsed.container));
    setBuilderError(null);
  }, [mode, parsed.container, value]);

  // Reconcile collapsed-state with the current rows during render (add new rows as
  // collapsed, drop removed rows, preserve existing values) instead of in an effect.
  {
    const reconciled: Record<string, boolean> = {};
    for (const row of rows) {
      reconciled[row.id] = row.id in collapsedRows ? Boolean(collapsedRows[row.id]) : true;
    }
    const keysChanged =
      Object.keys(reconciled).length !== Object.keys(collapsedRows).length ||
      rows.some((row) => !(row.id in collapsedRows));
    if (keysChanged) {
      setCollapsedRows(reconciled);
    }
  }

  const updateRowsAndPropagate = (
    nextRows: JsonFieldRow[],
    nextContainerType: JsonContainerType = containerType,
  ) => {
    setRows(nextRows);
    try {
      const nextJson = JSON.stringify(rowsToJsonValue(nextRows, nextContainerType), null, 2);
      lastPropagatedRef.current = nextJson;
      onChange(nextJson);
      setBuilderError(null);
    } catch (error) {
      setBuilderError(error instanceof Error ? error.message : "Ungültiger Wert.");
    }
  };

  // Zeilen behalten: der Umschalter lag direkt neben dem anderen Knopf und hat
  // bei einem Fehlklick den kompletten Feldinhalt gelöscht (kein Undo im Builder).
  const switchContainerType = (nextType: JsonContainerType) => {
    if (nextType === containerType) return;
    setContainerType(nextType);
    updateRowsAndPropagate(rows, nextType);
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleRows = useMemo(() => {
    const indexedRows = rows.map((row, index) => ({ row, index }));
    if (!normalizedSearch) return indexedRows;

    return indexedRows.filter(({ row, index }) => {
      const haystack =
        containerType === "array"
          ? [`item ${index + 1}`, row.type, row.valueText].join(" ").toLowerCase()
          : [row.key, row.type, row.valueText].join(" ").toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [rows, normalizedSearch, containerType]);

  const toggleCollapsed = (id: string) => {
    setCollapsedRows((current) => ({
      ...current,
      [id]: !current[id],
    }));
  };

  // Explizit pro Zeile setzen: ein leeres Objekt füllt die Render-Reconciliation
  // oben wieder mit `true` auf — "Alle ausklappen" hätte alles eingeklappt.
  const setAllCollapsed = (collapsed: boolean) => {
    setCollapsedRows(Object.fromEntries(rows.map((row) => [row.id, collapsed])));
  };

  return (
    <div className={className}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`rounded-md border px-2 py-1 text-[11px] ${
            mode === "builder"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border hover:bg-accent"
          }`}
          onClick={() => setMode("builder")}
          disabled={disabled}
        >
          Builder
        </button>
        <button
          type="button"
          className={`rounded-md border px-2 py-1 text-[11px] ${
            mode === "raw"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border hover:bg-accent"
          }`}
          onClick={() => setMode("raw")}
          disabled={disabled}
        >
          Rohes JSON
        </button>
      </div>

      {mode === "builder" && parsed.container ? (
        <div
          className={`space-y-2 rounded-md border border-border bg-background/30 ${
            nested ? "p-2" : "p-3"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="h-8 min-w-56 flex-1 rounded border border-input bg-background px-2 text-[11px]"
              placeholder={
                containerType === "array" ? "Search JSON items..." : "Search JSON fields..."
              }
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              disabled={disabled}
            />
            <div className="flex items-center gap-1 rounded-md border border-border bg-background p-1">
              <button
                type="button"
                className={`rounded px-2 py-1 text-[11px] ${
                  containerType === "object"
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent"
                }`}
                onClick={() => switchContainerType("object")}
                disabled={disabled}
              >
                Object
              </button>
              <button
                type="button"
                className={`rounded px-2 py-1 text-[11px] ${
                  containerType === "array"
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent"
                }`}
                onClick={() => switchContainerType("array")}
                disabled={disabled}
              >
                Array
              </button>
            </div>
            <button
              type="button"
              className="h-8 rounded-md border border-border px-2 text-[11px] hover:bg-accent disabled:opacity-50"
              onClick={() => setAllCollapsed(true)}
              disabled={disabled || rows.length === 0}
            >
              Alle einklappen
            </button>
            <button
              type="button"
              className="h-8 rounded-md border border-border px-2 text-[11px] hover:bg-accent disabled:opacity-50"
              onClick={() => setAllCollapsed(false)}
              disabled={rows.length === 0}
            >
              Alle ausklappen
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              {containerType === "array" ? "Array ist leer." : "Objekt ist leer."}
            </p>
          ) : visibleRows.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Keine JSON-Einträge für den Suchbegriff gefunden.
            </p>
          ) : (
            visibleRows.map(({ row, index }) => (
              <div key={row.id} className="rounded-md border border-border bg-card p-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-medium">
                    {containerType === "array"
                      ? `Item ${index + 1}`
                      : row.key.trim() || "New Field"}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="h-7 rounded-md border px-2 text-[11px] hover:bg-accent disabled:opacity-50"
                      onClick={() => toggleCollapsed(row.id)}
                      disabled={disabled}
                    >
                      {collapsedRows[row.id] ? "Expand" : "Collapse"}
                    </button>
                    <button
                      type="button"
                      className="h-7 rounded-md border px-2 text-[11px] hover:bg-accent disabled:opacity-50"
                      onClick={() =>
                        updateRowsAndPropagate(rows.filter((item) => item.id !== row.id))
                      }
                      disabled={disabled}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {collapsedRows[row.id] ? null : (
                  <>
                    <div
                      className={
                        containerType === "array"
                          ? "grid gap-2"
                          : "grid gap-2 md:grid-cols-2 md:items-end"
                      }
                    >
                      {containerType === "object" ? (
                        <label className="grid gap-1 text-[11px]">
                          <span>Key</span>
                          <input
                            className="h-8 rounded border border-input bg-background px-2"
                            value={row.key}
                            onChange={(event) =>
                              updateRowsAndPropagate(
                                rows.map((item) =>
                                  item.id === row.id ? { ...item, key: event.target.value } : item,
                                ),
                              )
                            }
                            disabled={disabled}
                          />
                        </label>
                      ) : null}
                      <label className="grid gap-1 text-[11px]">
                        <span>Typ</span>
                        <select
                          className="h-8 rounded border border-input bg-background px-2"
                          value={row.type}
                          onChange={(event) => {
                            const nextType = event.target.value as JsonFieldType;
                            updateRowsAndPropagate(
                              rows.map((item) =>
                                item.id === row.id
                                  ? {
                                      ...item,
                                      type: nextType,
                                      valueText: defaultValueTextByType(nextType),
                                      valueBool: false,
                                    }
                                  : item,
                              ),
                            );
                          }}
                          disabled={disabled}
                        >
                          <option value="text">Text</option>
                          <option value="number">Number</option>
                          <option value="boolean">Boolean</option>
                          <option value="object">Object</option>
                          <option value="array">Array</option>
                          <option value="null">Null</option>
                        </select>
                      </label>
                    </div>

                    <div className="mt-2">
                      {row.type === "boolean" ? (
                        <label className="flex items-center gap-2 text-[11px]">
                          <input
                            type="checkbox"
                            checked={row.valueBool}
                            onChange={(event) =>
                              updateRowsAndPropagate(
                                rows.map((item) =>
                                  item.id === row.id
                                    ? { ...item, valueBool: event.target.checked }
                                    : item,
                                ),
                              )
                            }
                            disabled={disabled}
                          />
                          <span>True/False</span>
                        </label>
                      ) : row.type === "null" ? (
                        <p className="text-[11px] text-muted-foreground">
                          Wert ist auf <code>null</code> gesetzt.
                        </p>
                      ) : row.type === "object" || row.type === "array" ? (
                        <JsonObjectBuilder
                          value={row.valueText}
                          onChange={(next) =>
                            updateRowsAndPropagate(
                              rows.map((item) =>
                                item.id === row.id ? { ...item, valueText: next } : item,
                              ),
                            )
                          }
                          disabled={disabled}
                          nested
                        />
                      ) : (
                        <input
                          className="h-8 w-full rounded border border-input bg-background px-2"
                          value={row.valueText}
                          onChange={(event) =>
                            updateRowsAndPropagate(
                              rows.map((item) =>
                                item.id === row.id
                                  ? { ...item, valueText: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          disabled={disabled}
                        />
                      )}
                    </div>
                  </>
                )}
              </div>
            ))
          )}

          <button
            type="button"
            className="rounded-md border border-border px-2 py-1 text-[11px] hover:bg-accent disabled:opacity-50"
            onClick={() =>
              updateRowsAndPropagate([
                ...rows,
                {
                  id: createRowId(),
                  key: containerType === "object" ? "" : String(rows.length),
                  type: "text",
                  valueText: "",
                  valueBool: false,
                },
              ])
            }
            disabled={disabled}
          >
            {containerType === "array" ? "+ Add JSON Item" : "+ Add JSON Field"}
          </button>

          {builderError ? <p className="text-[11px] text-red-600">{builderError}</p> : null}
        </div>
      ) : (
        <textarea
          className="min-h-20 w-full rounded border border-input bg-background px-2 py-1.5 font-mono text-xs"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          placeholder='{ "key": "value" }'
        />
      )}

      {mode === "builder" && parsed.error ? (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Builder nur für gültiges JSON (Objekt oder Array). Wechsel auf Raw JSON zum
          Korrigieren.
        </p>
      ) : null}
    </div>
  );
}
