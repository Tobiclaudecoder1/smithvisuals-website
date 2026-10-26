"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ContactFieldDefinition, ContactFieldType } from "@/lib/contact/types";
import { normalizeContactFormKey, normalizeFields } from "@/lib/contact/utils";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { type FormEvent, useMemo, useState } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

import type { FormEmailSettings } from "@/lib/contact/types";
import { DEFAULT_EMAIL_SETTINGS } from "@/lib/contact/types";

type ContactTemplateEditorProps = {
  isCreate?: boolean;
  initialKey: string;
  initialName: string;
  initialDescription: string;
  initialSubmitLabel: string;
  initialSuccessMessage: string;
  initialFieldsJson: string;
  initialSortOrder: number;
  initialIsActive: boolean;
  initialEmailSettings?: FormEmailSettings | null;
};

type EditorMode = "builder" | "json";

type FieldRow = {
  id: string;
  key: string;
  label: string;
  type: ContactFieldType;
  required: boolean;
  placeholder: string;
  helpText: string;
  optionsText: string;
  /** range / number */
  min: string;
  max: string;
  step: string;
};

const FIELD_TYPES: ContactFieldType[] = [
  "text",
  "email",
  "phone",
  "number",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "range",
  "date",
  "image",
  "step_break",
];

const FIELD_TYPE_LABELS: Record<ContactFieldType, string> = {
  text: "Text",
  email: "E-Mail",
  phone: "Telefon",
  number: "Zahl",
  textarea: "Textarea",
  select: "Dropdown",
  radio: "Radio",
  checkbox: "Checkbox",
  range: "Slider",
  date: "Datum",
  image: "Bild",
  label: "Info-Label",
  step_break: "Schritt-Trenner",
};

const TYPE_COLORS: Record<ContactFieldType, string> = {
  text: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  email: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  phone: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  number: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  textarea: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  select: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  radio: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  checkbox: "bg-lime-100 text-lime-700 dark:bg-lime-900/40 dark:text-lime-300",
  range: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  date: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  image: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  label: "bg-stone-100 text-stone-600 dark:bg-stone-800/60 dark:text-stone-400",
  step_break: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800/60 dark:text-zinc-400",
};

// ---------------------------------------------------------------------------
// XML Import helpers
// ---------------------------------------------------------------------------

type XmlImportState = {
  open: boolean;
  parsedFields: ContactFieldDefinition[];
  parsedName: string;
  parseError: string | null;
};

function toFieldKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/[äÄ]/g, "ae")
    .replace(/[öÖ]/g, "oe")
    .replace(/[üÜ]/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "field";
}

function guessContactFieldType(typeStr: string, labelStr: string): ContactFieldType {
  const t = typeStr.toLowerCase().trim();
  const l = labelStr.toLowerCase();
  if (t === "email" || l.includes("e-mail") || l.includes("email")) return "email";
  if (
    ["textarea", "long", "text_area", "kommentar", "freitext", "bemerkung", "anmerkung"].some(
      (x) => t.includes(x),
    ) ||
    ["lt", "yt"].includes(t)
  )
    return "textarea";
  if (
    l.includes("beschreibung") ||
    l.includes("sonstiges") ||
    l.includes("freitext") ||
    l.includes("anmerkung") ||
    l.includes("kommentar")
  )
    return "textarea";
  if (
    ["select", "list", "choice", "dropdown", "auswahl", "radio"].some((x) => t.includes(x))
  )
    return "select";
  if (["image", "file", "photo", "foto", "bild", "upload"].some((x) => t.includes(x) || l.includes(x)))
    return "image";
  return "text";
}

// ---------------------------------------------------------------------------
// HappyForms PHP-serialized data helpers
// ---------------------------------------------------------------------------

function phpUnserializeString(data: string, key: string): string | null {
  const re = new RegExp(`s:\\d+:"${key}";s:\\d+:"`, "g");
  const m = re.exec(data);
  if (!m) return null;
  const start = m.index + m[0].length;
  const closeIdx = data.indexOf('";', start);
  if (closeIdx === -1) return data.substring(start);
  return data.substring(start, closeIdx);
}

function phpUnserializeInt(data: string, key: string): number | null {
  const re = new RegExp(`s:\\d+:"${key}";i:(\\d+);`);
  const m = re.exec(data);
  return m ? parseInt(m[1], 10) : null;
}

function phpExtractOptionLabels(data: string): string[] {
  // Find the "options" array in serialized PHP
  const optIdx = data.indexOf('"options";a:');
  if (optIdx === -1) return [];
  const sub = data.substring(optIdx);
  // Extract all label values from within the options block
  const labels: string[] = [];
  const re = /s:\d+:"label";s:\d+:"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sub)) !== null) {
    const start = m.index + m[0].length;
    const closeIdx = sub.indexOf('";', start);
    if (closeIdx !== -1) labels.push(sub.substring(start, closeIdx));
  }
  return labels;
}

function happyFormsTypeToContactType(hfType: string, label: string): ContactFieldType {
  const l = label.toLowerCase();
  if (l.includes("e-mail") || l.includes("email")) return "email";
  if (l.includes("telefon") || l.includes("phone") || l.includes("handy")) return "phone";
  switch (hfType) {
    case "single_line_text": return "text";
    case "multi_line_text": return "textarea";
    case "radio": return "radio";
    case "select": return "select";
    case "checkbox": return "checkbox";
    case "number": return "number";
    case "attachment": return "image";
    case "image": return "image";
    case "scale": return "range";
    case "likert_scale": return "range";
    case "layout_title": return "label";
    default: return "text";
  }
}

function parseHappyFormsXml(doc: Document): {
  fields: ContactFieldDefinition[];
  formName: string;
} | null {
  // Detect HappyForms namespace
  const root = doc.documentElement;
  if (root.tagName !== "root" || !root.getAttribute("xmlns:hf")) return null;

  const ns = root.getAttribute("xmlns:hf") ?? "";
  if (!ns.includes("happyforms")) return null;

  // Get form name
  const titleEl = doc.getElementsByTagNameNS(ns, "post_title")[0];
  const formName = titleEl?.textContent?.trim() ?? "";

  // Get layout order
  const metas = Array.from(doc.getElementsByTagNameNS(ns, "meta"));
  const layoutMeta = metas.find((m) => m.getAttribute("name") === "_happyforms_layout");
  if (!layoutMeta) return null;

  const layoutText = layoutMeta.textContent ?? "";
  // Extract ordered field IDs from PHP serialized array
  const fieldIds: string[] = [];
  const idRe = /s:\d+:"([^"]+)"/g;
  let idMatch: RegExpExecArray | null;
  while ((idMatch = idRe.exec(layoutText)) !== null) {
    fieldIds.push(idMatch[1]);
  }

  // Build a map of meta name → text content
  const metaMap = new Map<string, string>();
  for (const m of metas) {
    const name = m.getAttribute("name") ?? "";
    metaMap.set(name, m.textContent ?? "");
  }

  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();

  for (const fieldId of fieldIds) {
    // Meta name pattern: _happyforms_{fieldId}
    const metaName = `_happyforms_${fieldId}`;
    const data = metaMap.get(metaName);
    if (!data) continue;

    const hfType = phpUnserializeString(data, "type") ?? fieldId.replace(/_\d+$/, "");
    const label = phpUnserializeString(data, "label") ?? "";

    // Skip non-field elements
    if (["divider", "signature"].includes(hfType)) continue;
    if (hfType === "image" && !label) continue; // decorative image
    if (hfType === "placeholder" && (!label || label === "?")) continue;

    const type = happyFormsTypeToContactType(hfType, label);
    const required = phpUnserializeInt(data, "required") === 1;
    const description = phpUnserializeString(data, "description") ?? "";

    // Generate unique key
    const key = toFieldKey(fieldId);
    let unique = key;
    let n = 0;
    while (seen.has(unique)) unique = `${key}_${++n}`;
    seen.add(unique);

    // Extract options for radio/select/checkbox
    const optionLabels =
      ["radio", "select", "checkbox"].includes(type)
        ? phpExtractOptionLabels(data)
        : [];

    // For step_break, use label as the step title
    if (type === "step_break") {
      fields.push({ key: unique, label: label || "Abschnitt", type: "step_break" });
      continue;
    }

    // For placeholder with label, add as informational text field
    if (hfType === "placeholder" && label) {
      fields.push({ key: unique, label, type: "text", helpText: description || undefined });
      continue;
    }

    fields.push({
      key: unique,
      label,
      type,
      required: required || undefined,
      helpText: description || undefined,
      options: optionLabels.length > 0 ? optionLabels : undefined,
    });
  }

  return { fields, formName };
}

function parseXmlToFields(xmlStr: string): {
  fields: ContactFieldDefinition[];
  formName: string;
  error: string | null;
} {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlStr, "text/xml");
    const parseErr = doc.querySelector("parsererror");
    if (parseErr) {
      return {
        fields: [],
        formName: "",
        error: "XML-Fehler: " + (parseErr.textContent?.slice(0, 120) ?? "ungültiges XML"),
      };
    }

    // Strategy 0: HappyForms XML (WordPress)
    const happyForms = parseHappyFormsXml(doc);
    if (happyForms && happyForms.fields.length > 0) {
      return { fields: happyForms.fields, formName: happyForms.formName, error: null };
    }

    const formName =
      doc.documentElement.getAttribute("name") ??
      doc.documentElement.getAttribute("title") ??
      doc.querySelector("title, name, formname, fragebogenname")?.textContent?.trim() ??
      "";

    const fields: ContactFieldDefinition[] = [];
    const seen = new Set<string>();

    const addField = (
      rawKey: string,
      rawLabel: string,
      rawType: string,
      required: boolean,
      options: string[],
      placeholder: string,
      helpText: string,
    ) => {
      const label = rawLabel.replace(/^\s*\d+[\.\):\-]\s*/, "").trim();
      if (!label || label.length < 2) return;
      const key = rawKey ? toFieldKey(rawKey) : toFieldKey(label);
      let unique = key;
      let n = 0;
      while (seen.has(unique)) unique = `${key}_${++n}`;
      seen.add(unique);
      const type = guessContactFieldType(rawType, label);
      fields.push({
        key: unique,
        label,
        type,
        required: required || undefined,
        placeholder: placeholder.trim() || undefined,
        helpText: helpText.trim() || undefined,
        options: type === "select" && options.length > 0 ? options : undefined,
      });
    };

    // Strategy 1: explicit field/question/frage elements
    for (const tag of ["field", "frage", "question", "item", "feld"]) {
      const els = Array.from(doc.querySelectorAll(tag));
      if (els.length === 0) continue;
      for (const el of els) {
        const key =
          el.getAttribute("key") ??
          el.getAttribute("id") ??
          el.getAttribute("name") ??
          "";
        const labelAttr = el.getAttribute("label") ?? el.getAttribute("text") ?? "";
        const labelChild =
          el.querySelector("label, text, title, frage, question, name")?.textContent?.trim() ?? "";
        const rawLabel = labelAttr || labelChild || (el.childNodes[0]?.textContent?.trim() ?? "");
        const rawType =
          el.getAttribute("type") ??
          el.getAttribute("typ") ??
          el.getAttribute("fieldtype") ??
          el.querySelector("type, typ")?.textContent?.trim() ??
          "text";
        const required =
          el.getAttribute("required") === "true" ||
          el.getAttribute("required") === "1" ||
          el.getAttribute("pflicht") === "ja" ||
          el.querySelector("required")?.textContent?.trim() === "true";
        const opts = Array.from(el.querySelectorAll("option, choice, antwort"))
          .map((o) => o.textContent?.trim() ?? "")
          .filter(Boolean);
        const placeholder =
          el.getAttribute("placeholder") ??
          el.querySelector("placeholder")?.textContent?.trim() ??
          "";
        const helpText =
          el.getAttribute("helptext") ??
          el.getAttribute("hint") ??
          el.querySelector("helptext, hint, hilfe")?.textContent?.trim() ??
          "";
        addField(key, rawLabel, rawType, required, opts, placeholder, helpText);
      }
      if (fields.length > 0) return { fields, formName, error: null };
    }

    // Strategy 2: rows/sections with a label-like child
    for (const rowTag of ["row", "section", "page", "group", "block", "entry"]) {
      const rows = Array.from(doc.querySelectorAll(rowTag));
      if (rows.length === 0) continue;
      for (const row of rows) {
        const labelEl = row.querySelector(
          "label,title,name,text,caption,question,frage,heading",
        );
        const rawLabel = labelEl?.textContent?.trim() ?? "";
        const typeEl = row.querySelector("type,typ,fieldtype,inputtype");
        const rawType =
          typeEl?.textContent?.trim() ?? row.getAttribute("type") ?? "text";
        const opts = Array.from(row.querySelectorAll("option,choice,item,antwort"))
          .map((o) => o.textContent?.trim() ?? "")
          .filter(Boolean);
        const keyAttr =
          row.getAttribute("key") ??
          row.getAttribute("id") ??
          row.getAttribute("name") ??
          "";
        const required =
          row.getAttribute("required") === "true" ||
          row.getAttribute("required") === "1" ||
          row.querySelector("required")?.textContent?.trim() === "true";
        if (rawLabel.length >= 3) {
          addField(keyAttr, rawLabel, rawType, required, opts, "", "");
        }
      }
      if (fields.length > 0) return { fields, formName, error: null };
    }

    // Strategy 3: leaf text nodes — strictly filtered to avoid colors/dates/numbers
    const isLikelyLabel = (txt: string): boolean => {
      if (txt.length < 4 || txt.length > 200) return false;
      // Exclude CSS hex colors (#abc, #aabbcc, #aabbccdd)
      if (/^#?[0-9a-fA-F]{3,8}$/.test(txt)) return false;
      // Exclude timestamps / date-like strings (e.g. 05-19 15:18:25)
      // RegExp constructed at runtime so Tailwind's scanner doesn't pick up
      // the character classes as arbitrary-value CSS class names.
      if (/^\d\d[-./:]/.test(txt) || /^\d{4}[-./:]/.test(txt)) return false;
      // Exclude pure numbers, decimals or percentage values
      if (/^[\d\s.,%;()\-+]+$/.test(txt)) return false;
      // Exclude CSS unit values (12px, 1.5em, 100%)
      if (/^\d+(\.\d+)?(px|em|rem|%|pt|vh|vw|deg|ms|s)$/i.test(txt)) return false;
      // Must contain at least one letter
      if (!/[a-zA-ZäöüÄÖÜß]/.test(txt)) return false;
      // Single-word entries: require at least 5 chars
      if (!/\s/.test(txt) && txt.length < 5) return false;
      // Exclude CSS/code-like patterns
      if (/^[{[<>|/\\]|[}\]>]$/.test(txt)) return false;
      return true;
    };

    const leafEls = Array.from(doc.querySelectorAll("*")).filter((el) => {
      if (el.children.length > 0) return false;
      const txt = el.textContent?.trim() ?? "";
      return isLikelyLabel(txt);
    });
    for (const el of leafEls.slice(0, 60)) {
      const txt = el.textContent?.trim() ?? "";
      addField("", txt, "text", false, [], "", "");
    }
    if (fields.length > 0) return { fields, formName, error: null };

    return {
      fields: [],
      formName,
      error: "Keine Felder erkannt. Prüfe das XML-Format oder nutze den JSON-Modus.",
    };
  } catch (e) {
    return {
      fields: [],
      formName: "",
      error: e instanceof Error ? e.message : "Unbekannter Parse-Fehler",
    };
  }
}

// ---------------------------------------------------------------------------
// CopyBlock
// ---------------------------------------------------------------------------

function CopyBlock({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
      <code className="flex-1 break-all text-xs text-foreground">{value}</code>
      <button
        type="button"
        className="shrink-0 rounded px-2 py-0.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        onClick={() => {
          void navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "✓ Kopiert" : "Copy"}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PreviewField
// ---------------------------------------------------------------------------

function PreviewField({ field }: { field: ContactFieldDefinition }) {
  if (field.type === "step_break") {
    return (
      <div className="flex items-center gap-3 py-1">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium text-muted-foreground">{field.label || "Neuer Schritt"}</span>
        <div className="h-px flex-1 bg-border" />
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <textarea
        disabled
        placeholder={field.placeholder ?? ""}
        className="min-h-24 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-sm"
      />
    );
  }

  if (field.type === "select") {
    return (
      <select disabled className="h-10 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-sm">
        <option>Bitte wählen</option>
        {(field.options ?? []).map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  }

  if (field.type === "radio") {
    return (
      <div className="flex flex-wrap gap-2">
        {(field.options ?? ["Option A", "Option B"]).map((o) => (
          <span key={o} className="rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
            {o}
          </span>
        ))}
      </div>
    );
  }

  if (field.type === "checkbox") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border p-3">
        <input type="checkbox" disabled className="rounded" />
        <span className="text-sm text-muted-foreground">{field.label}</span>
      </div>
    );
  }

  if (field.type === "range") {
    const min = field.min ?? 1;
    const max = field.max ?? 10;
    const mid = Math.round((min + max) / 2);
    return (
      <div className="rounded-md border border-input bg-background/70 px-3 py-3">
        <div className="mb-2 flex justify-between text-xs text-muted-foreground">
          <span>{min}</span><span className="font-medium">{mid}</span><span>{max}</span>
        </div>
        <input type="range" disabled min={min} max={max} defaultValue={mid} className="h-2 w-full accent-primary" />
      </div>
    );
  }

  if (field.type === "image") {
    return (
      <div className="rounded-md border border-dashed border-input bg-background/70 px-3 py-4 text-center text-sm text-muted-foreground">
        📎 Datei hochladen
      </div>
    );
  }

  if (field.type === "date") {
    return <input disabled type="date" className="h-10 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-sm" />;
  }

  if (field.type === "phone") {
    return <input disabled type="tel" placeholder={field.placeholder ?? "+49 123 456789"} className="h-10 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-sm" />;
  }

  if (field.type === "number") {
    return <input disabled type="number" placeholder={field.placeholder ?? "0"} className="h-10 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-sm" />;
  }

  return (
    <input
      disabled
      type={field.type === "email" ? "email" : "text"}
      placeholder={field.placeholder ?? ""}
      className="h-10 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-sm"
    />
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createRowId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeFieldKey(input: string) {
  return input.trim().toLowerCase().replace(/\s+/g, "_");
}

function parseJsonFields(raw: string) {
  if (!raw.trim()) return [];
  const parsed = JSON.parse(raw);
  return normalizeFields(parsed);
}

const HAS_OPTIONS: ContactFieldType[] = ["select", "radio"];

function rowsFromFields(fields: ContactFieldDefinition[]): FieldRow[] {
  return fields.map((field) => ({
    id: createRowId(),
    key: field.key,
    label: field.label,
    type: field.type,
    required: Boolean(field.required),
    placeholder: field.placeholder ?? "",
    helpText: field.helpText ?? "",
    optionsText: field.options?.join("\n") ?? "",
    min: field.min != null ? String(field.min) : "",
    max: field.max != null ? String(field.max) : "",
    step: field.step != null ? String(field.step) : "",
  }));
}

function rowsToFields(rows: FieldRow[]): ContactFieldDefinition[] {
  const fields: ContactFieldDefinition[] = [];

  rows.forEach((row) => {
    const label = row.label.trim();
    // step_break only needs a label (key is auto-generated)
    const key = row.type === "step_break"
      ? `step_break_${rows.indexOf(row)}`
      : normalizeFieldKey(row.key);

    if (!key || !label) return;

    const options = HAS_OPTIONS.includes(row.type)
      ? row.optionsText.split("\n").map((o) => o.trim()).filter(Boolean)
      : [];

    const minNum = row.min !== "" ? Number(row.min) : undefined;
    const maxNum = row.max !== "" ? Number(row.max) : undefined;
    const stepNum = row.step !== "" ? Number(row.step) : undefined;

    fields.push({
      key,
      label,
      type: row.type,
      required: row.required ? true : undefined,
      placeholder: row.placeholder.trim() || undefined,
      helpText: row.helpText.trim() || undefined,
      options: HAS_OPTIONS.includes(row.type) && options.length > 0 ? options : undefined,
      min: minNum,
      max: maxNum,
      step: stepNum,
    });
  });

  return fields;
}

function formatFieldsJson(fields: ContactFieldDefinition[]) {
  return JSON.stringify(fields, null, 2);
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function ContactTemplateEditor({
  isCreate = false,
  initialKey,
  initialName,
  initialDescription,
  initialSubmitLabel,
  initialSuccessMessage,
  initialFieldsJson,
  initialSortOrder,
  initialIsActive,
  initialEmailSettings,
}: ContactTemplateEditorProps) {
  const router = useRouter();
  const initialFields = useMemo(() => {
    try {
      return parseJsonFields(initialFieldsJson);
    } catch {
      return [];
    }
  }, [initialFieldsJson]);

  const [keyValue, setKeyValue] = useState(initialKey);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [submitLabel, setSubmitLabel] = useState(initialSubmitLabel);
  const [successMessage, setSuccessMessage] = useState(initialSuccessMessage);
  const [fieldsJson, setFieldsJson] = useState(
    initialFields.length > 0 ? formatFieldsJson(initialFields) : initialFieldsJson,
  );
  const [fieldRows, setFieldRows] = useState<FieldRow[]>(rowsFromFields(initialFields));
  const [editorMode, setEditorMode] = useState<EditorMode>("builder");
  const [sortOrder, setSortOrder] = useState(initialSortOrder);
  const [isActive, setIsActive] = useState(initialIsActive);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedFieldId, setExpandedFieldId] = useState<string | null>(null);
  const [xmlImport, setXmlImport] = useState<XmlImportState>({
    open: false,
    parsedFields: [],
    parsedName: "",
    parseError: null,
  });
  const [emailSettings, setEmailSettings] = useState<FormEmailSettings>(
    initialEmailSettings ?? { ...DEFAULT_EMAIL_SETTINGS },
  );
  const [showEmailSettings, setShowEmailSettings] = useState(Boolean(initialEmailSettings));

  const builderFields = useMemo(() => rowsToFields(fieldRows), [fieldRows]);
  const previewFields = useMemo(() => {
    if (editorMode === "builder") {
      return { fields: builderFields, parseError: null as string | null };
    }
    try {
      return { fields: parseJsonFields(fieldsJson), parseError: null as string | null };
    } catch {
      return {
        fields: [] as ContactFieldDefinition[],
        parseError: "JSON ist ungültig – Vorschau nicht verfügbar.",
      };
    }
  }, [builderFields, editorMode, fieldsJson]);

  const previewSteps = useMemo(() => {
    const fields = previewFields.fields;
    if (!fields.some((f) => f.type === "step_break")) return null;
    const groups: { title: string; fields: ContactFieldDefinition[] }[] = [];
    let current: ContactFieldDefinition[] = [];
    let currentTitle = "";
    for (const field of fields) {
      if (field.type === "step_break") {
        if (current.length > 0) groups.push({ title: currentTitle, fields: current });
        current = [];
        currentTitle = field.label || "";
      } else {
        current.push(field);
      }
    }
    if (current.length > 0) groups.push({ title: currentTitle, fields: current });
    return groups;
  }, [previewFields.fields]);

  const switchMode = (nextMode: EditorMode) => {
    if (nextMode === editorMode) return;

    if (nextMode === "json") {
      setFieldsJson(formatFieldsJson(builderFields));
      setEditorMode("json");
      setError(null);
      return;
    }

    try {
      const parsedFields = parseJsonFields(fieldsJson);
      setFieldRows(rowsFromFields(parsedFields));
      setFieldsJson(formatFieldsJson(parsedFields));
      setEditorMode("builder");
      setError(null);
    } catch {
      setError("Fields JSON ist ungültig. Bitte erst korrigieren.");
    }
  };

  const addFieldRow = (type: ContactFieldType = "text") => {
    const newId = createRowId();
    setFieldRows((prev) => [
      ...prev,
      {
        id: newId,
        key: "",
        label: type === "step_break" ? "Neuer Schritt" : "",
        type,
        required: false,
        placeholder: "",
        helpText: "",
        optionsText: "",
        min: type === "range" ? "1" : "",
        max: type === "range" ? "10" : "",
        step: "",
      },
    ]);
    setExpandedFieldId(newId);
  };

  const updateFieldRow = (id: string, patch: Partial<FieldRow>) => {
    setFieldRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const removeFieldRow = (id: string) => {
    setFieldRows((prev) => prev.filter((row) => row.id !== id));
    if (expandedFieldId === id) setExpandedFieldId(null);
  };

  const moveFieldRowUp = (id: string) => {
    setFieldRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx <= 0) return prev;
      const next = [...prev];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next;
    });
  };

  const moveFieldRowDown = (id: string) => {
    setFieldRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx < 0 || idx >= prev.length - 1) return prev;
      const next = [...prev];
      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
      return next;
    });
  };

  const resetFieldRows = () => {
    setFieldRows(rowsFromFields(initialFields));
    setFieldsJson(initialFields.length > 0 ? formatFieldsJson(initialFields) : "[]");
    setExpandedFieldId(null);
    setError(null);
  };

  const saveTemplate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const normalizedKey = normalizeContactFormKey(keyValue);
    if (!normalizedKey) {
      setError("Key ist erforderlich.");
      return;
    }

    let fields: unknown;
    try {
      if (editorMode === "json") {
        fields = JSON.parse(fieldsJson);
      } else {
        fields = builderFields;
      }
    } catch {
      setError("Fields JSON ist ungültig.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/admin/contact/forms/${encodeURIComponent(normalizedKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key: normalizedKey,
            name,
            description,
            submitLabel,
            successMessage,
            fields,
            sortOrder,
            isActive,
            emailSettings: showEmailSettings ? emailSettings : null,
          }),
        },
      );

      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
        key?: string;
      };

      if (!response.ok || !result.ok || !result.key) {
        throw new Error(result.error ?? "Template konnte nicht gespeichert werden.");
      }

      router.push(`/admin/contact/forms/${result.key}`);
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Template konnte nicht gespeichert werden.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const normalizedKey = normalizeContactFormKey(keyValue);

  return (
    <form onSubmit={saveTemplate} className="flex h-full flex-col">
      {/* ------------------------------------------------------------------ */}
      {/* Page Header                                                         */}
      {/* ------------------------------------------------------------------ */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <button
              type="button"
              onClick={() => router.push("/admin/contact/forms")}
              className="hover:text-foreground transition-colors"
            >
              Contact Forms
            </button>
            <span>/</span>
            <span className="text-foreground font-medium">
              {name.trim() || (isCreate ? "Neues Template" : keyValue)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Active toggle */}
            <button
              type="button"
              onClick={() => setIsActive((v) => !v)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                isActive
                  ? "border-green-400/40 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                  : "border-border bg-muted text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isActive ? "bg-green-500" : "bg-muted-foreground",
                )}
              />
              {isActive ? "Aktiv" : "Inaktiv"}
            </button>

            <Button
              type="button"
              variant="outline"
              className="h-8 px-3 text-sm"
              onClick={() => router.push("/admin/contact/forms")}
            >
              Abbrechen
            </Button>
            <Button type="submit" disabled={isSaving} className="h-8 px-4 text-sm">
              {isSaving ? "Speichere…" : isCreate ? "Template erstellen" : "Speichern"}
            </Button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Main Content — Split Pane                                          */}
      {/* ------------------------------------------------------------------ */}
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 gap-6 px-6 py-6">

        {/* LEFT: Settings + Fields ----------------------------------------- */}
        <div className="flex w-full flex-col gap-5 lg:w-[58%]">

          {/* Settings Card */}
          <section className="rounded-md border border-border bg-card p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Template Einstellungen
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="template-key" className="text-xs">
                  Key <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="template-key"
                  value={keyValue}
                  onChange={(e) => setKeyValue(e.target.value)}
                  placeholder="projektanfrage"
                  disabled={!isCreate}
                  className={cn("h-9 text-sm font-mono", !isCreate && "bg-muted opacity-70")}
                />
                {!isCreate && (
                  <p className="text-[11px] text-muted-foreground">Key kann nicht geändert werden</p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="template-name" className="text-xs">Name</Label>
                <Input
                  id="template-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Individual Coaching Anfrage"
                  className="h-9 text-sm"
                />
              </div>

              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="template-description" className="text-xs">Beschreibung</Label>
                <textarea
                  id="template-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring resize-none"
                  placeholder="Kurze Beschreibung des Formulars…"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="submit-label" className="text-xs">Beschriftung Absende-Button</Label>
                <Input
                  id="submit-label"
                  value={submitLabel}
                  onChange={(e) => setSubmitLabel(e.target.value)}
                  placeholder="Jetzt anfragen"
                  className="h-9 text-sm"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="sort-order" className="text-xs">Sort Order</Label>
                <Input
                  id="sort-order"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className="h-9 text-sm"
                />
              </div>

              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="success-message" className="text-xs">Erfolgsmeldung</Label>
                <Input
                  id="success-message"
                  value={successMessage}
                  onChange={(e) => setSuccessMessage(e.target.value)}
                  placeholder="Danke! Deine Anfrage ist eingegangen."
                  className="h-9 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Email Settings Card */}
          <section className="rounded-md border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                E-Mail Benachrichtigungen
              </p>
              <button
                type="button"
                onClick={() => setShowEmailSettings((v) => !v)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  showEmailSettings
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                {showEmailSettings ? "Eigene Settings aktiv" : "Global Fallback"}
              </button>
            </div>

            {!showEmailSettings && (
              <p className="mt-3 text-xs text-muted-foreground">
                Verwendet globale E-Mail-Einstellungen (Admin → Settings). Klicke oben um eigene Settings für dieses Formular zu aktivieren.
              </p>
            )}

            {showEmailSettings && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {/* Customer email field selector */}
                <div className="grid gap-1.5">
                  <Label className="text-xs">Kunden-Email Feld</Label>
                  <select
                    value={emailSettings.customerEmailField}
                    onChange={(e) =>
                      setEmailSettings((s) => ({ ...s, customerEmailField: e.target.value }))
                    }
                    className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                  >
                    {(editorMode === "builder" ? builderFields : previewFields.fields)
                      .filter((f) => f.type === "email")
                      .map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label} ({f.key})
                        </option>
                      ))}
                    <option value="email">email (Standard)</option>
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Welches Feld wird als Empfänger-Email genutzt
                  </p>
                </div>

                {/* Admin subject prefix */}
                <div className="grid gap-1.5">
                  <Label className="text-xs">Admin Betreff-Prefix</Label>
                  <Input
                    value={emailSettings.adminSubjectPrefix}
                    onChange={(e) =>
                      setEmailSettings((s) => ({ ...s, adminSubjectPrefix: e.target.value }))
                    }
                    placeholder="NEUE NACHRICHT"
                    className="h-9 text-sm"
                  />
                </div>

                {/* CC */}
                <div className="grid gap-1.5">
                  <Label className="text-xs">CC (kommasepariert)</Label>
                  <Input
                    value={emailSettings.adminCc}
                    onChange={(e) =>
                      setEmailSettings((s) => ({ ...s, adminCc: e.target.value }))
                    }
                    placeholder="cc@example.com, team@example.com"
                    className="h-9 text-sm"
                  />
                </div>

                {/* BCC */}
                <div className="grid gap-1.5">
                  <Label className="text-xs">BCC (kommasepariert)</Label>
                  <Input
                    value={emailSettings.adminBcc}
                    onChange={(e) =>
                      setEmailSettings((s) => ({ ...s, adminBcc: e.target.value }))
                    }
                    placeholder="archiv@example.com"
                    className="h-9 text-sm"
                  />
                </div>

                {/* Toggle row */}
                <div className="grid gap-3 sm:col-span-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Benachrichtigungs-Optionen
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {([
                      { key: "sendCustomerConfirmation" as const, label: "Kunden-Bestätigung" },
                      { key: "useAuthEmail" as const, label: "Auth-Email nutzen" },
                      { key: "sendAdminNotification" as const, label: "Admin-Benachrichtigung" },
                      { key: "sendReplyToCustomer" as const, label: "Antwort an Kunde" },
                      { key: "sendReplyCopyToAdmin" as const, label: "Admin-Kopie bei Antwort" },
                    ] as const).map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setEmailSettings((s) => ({ ...s, [key]: !s[key] }))
                        }
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                          emailSettings[key]
                            ? "border-green-400/40 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                            : "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {emailSettings[key] ? "✓ " : ""}{label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Fields Editor Card */}
          <section className="rounded-md border border-border bg-card p-5">
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Felder ({editorMode === "builder" ? fieldRows.length : "JSON"})
              </p>

              <div className="flex items-center gap-2">
                {/* Mode switcher */}
                <div className="flex rounded-lg border border-border bg-muted/40 p-0.5">
                  {(["builder", "json"] as EditorMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => switchMode(mode)}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                        editorMode === mode
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {mode === "builder" ? "Builder" : "JSON"}
                    </button>
                  ))}
                </div>

                {/* XML Import */}
                <label
                  htmlFor="xml-file-import"
                  className="cursor-pointer rounded-lg border border-dashed border-border px-3 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  XML Import
                  <input
                    id="xml-file-import"
                    type="file"
                    accept=".xml,text/xml"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const xmlStr = ev.target?.result as string;
                        const result = parseXmlToFields(xmlStr);
                        setXmlImport({
                          open: true,
                          parsedFields: result.fields,
                          parsedName: result.formName,
                          parseError: result.error,
                        });
                      };
                      reader.readAsText(file, "utf-8");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            {editorMode === "builder" ? (
              <div className="space-y-3">
                {/* Add field buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {(["text","email","phone","textarea","select","radio","checkbox","range","date","number","image"] as ContactFieldType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => addFieldRow(t)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:opacity-80",
                        TYPE_COLORS[t],
                      )}
                    >
                      + {FIELD_TYPE_LABELS[t]}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => addFieldRow("label")}
                    className="rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted"
                  >
                    + Info-Label
                  </button>
                  <button
                    type="button"
                    onClick={() => addFieldRow("step_break")}
                    className="rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted"
                  >
                    + Schritt-Trenner
                  </button>
                </div>

                {fieldRows.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    Noch keine Felder. Füge dein erstes Feld hinzu.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {fieldRows.map((row, idx) => {
                      const isExpanded = expandedFieldId === row.id;
                      return (
                        <div
                          key={row.id}
                          className={cn(
                            "rounded-md border transition-colors",
                            isExpanded
                              ? "border-primary/30 bg-primary/5"
                              : "border-border bg-background hover:border-border/80",
                          )}
                        >
                          {/* Field Header (collapsed view) */}
                          <div
                            className="flex cursor-pointer items-center gap-3 px-4 py-3"
                            onClick={() =>
                              setExpandedFieldId(isExpanded ? null : row.id)
                            }
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground">
                              {idx + 1}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                                    TYPE_COLORS[row.type],
                                  )}
                                >
                                  {FIELD_TYPE_LABELS[row.type]}
                                </span>
                                <span className="truncate text-sm font-medium">
                                  {row.label || (
                                    <span className="text-muted-foreground italic">Kein Label</span>
                                  )}
                                </span>
                                {row.required && (
                                  <span className="shrink-0 text-xs text-red-500">*</span>
                                )}
                              </div>
                              {row.key && (
                                <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                                  {row.key}
                                </p>
                              )}
                            </div>

                            {/* Actions */}
                            <div
                              className="flex shrink-0 items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveFieldRowUp(row.id)}
                                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 transition-colors"
                                title="Nach oben"
                              >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                  <path d="M7 11V3M7 3L3 7M7 3l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                disabled={idx === fieldRows.length - 1}
                                onClick={() => moveFieldRowDown(row.id)}
                                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 transition-colors"
                                title="Nach unten"
                              >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                  <path d="M7 3v8M7 11l-4-4M7 11l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFieldRow(row.id)}
                                className="ml-1 rounded p-1 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                title="Entfernen"
                              >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                  <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                              </button>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 14 14"
                                fill="none"
                                className={cn(
                                  "ml-2 shrink-0 text-muted-foreground transition-transform",
                                  isExpanded && "rotate-180",
                                )}
                              >
                                <path d="M2 5l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </div>
                          </div>

                          {/* Field Detail (expanded) */}
                          {isExpanded && (
                            <div className="border-t border-border/50 px-4 pb-4 pt-3">
                              {row.type === "step_break" ? (
                                // step_break: only label (= step title)
                                <div className="grid gap-1">
                                  <label className="text-xs font-medium text-muted-foreground">
                                    Schritt-Titel <span className="font-normal">(wird als Überschrift angezeigt)</span>
                                  </label>
                                  <input
                                    className="h-8 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                    value={row.label}
                                    onChange={(e) => updateFieldRow(row.id, { label: e.target.value })}
                                    placeholder="z. B. Persönliche Angaben"
                                    autoFocus
                                  />
                                  <p className="text-[11px] text-muted-foreground">
                                    Dieser Trenner teilt das Formular in einen neuen Schritt auf (Multi-Step).
                                  </p>
                                </div>
                              ) : (
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <div className="grid gap-1">
                                    <label className="text-xs font-medium text-muted-foreground">Bezeichnung</label>
                                    <input
                                      className="h-8 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                      value={row.label}
                                      onChange={(e) => updateFieldRow(row.id, { label: e.target.value })}
                                      placeholder="Dein Name"
                                      autoFocus
                                    />
                                  </div>

                                  <div className="grid gap-1">
                                    <label className="text-xs font-medium text-muted-foreground">
                                      Key <span className="font-normal">(auto aus Label)</span>
                                    </label>
                                    <input
                                      className="h-8 rounded-lg border border-input bg-background px-3 font-mono text-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                      value={row.key}
                                      onChange={(e) => updateFieldRow(row.id, { key: e.target.value })}
                                      placeholder="dein_name"
                                    />
                                  </div>

                                  <div className="grid gap-1">
                                    <label className="text-xs font-medium text-muted-foreground">Typ</label>
                                    <select
                                      className="h-8 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                      value={row.type}
                                      onChange={(e) =>
                                        updateFieldRow(row.id, {
                                          type: e.target.value as ContactFieldType,
                                          optionsText: HAS_OPTIONS.includes(e.target.value as ContactFieldType) ? row.optionsText : "",
                                        })
                                      }
                                    >
                                      {FIELD_TYPES.filter((t) => t !== "step_break").map((type) => (
                                        <option key={type} value={type}>
                                          {FIELD_TYPE_LABELS[type]}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  {!["checkbox", "range", "date", "image"].includes(row.type) && (
                                    <div className="grid gap-1">
                                      <label className="text-xs font-medium text-muted-foreground">Placeholder</label>
                                      <input
                                        className="h-8 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                        value={row.placeholder}
                                        onChange={(e) => updateFieldRow(row.id, { placeholder: e.target.value })}
                                        placeholder="z. B. Max Mustermann"
                                      />
                                    </div>
                                  )}

                                  <div className={cn("grid gap-1", !["checkbox", "range", "date", "image"].includes(row.type) ? "sm:col-span-2" : "sm:col-span-2")}>
                                    <label className="text-xs font-medium text-muted-foreground">Hilfetext</label>
                                    <input
                                      className="h-8 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                      value={row.helpText}
                                      onChange={(e) => updateFieldRow(row.id, { helpText: e.target.value })}
                                      placeholder="Wird unter dem Feld angezeigt"
                                    />
                                  </div>

                                  {/* Options for select / radio */}
                                  {HAS_OPTIONS.includes(row.type) && (
                                    <div className="grid gap-1 sm:col-span-2">
                                      <label className="text-xs font-medium text-muted-foreground">
                                        Optionen <span className="font-normal">(eine pro Zeile)</span>
                                      </label>
                                      <textarea
                                        rows={4}
                                        className="rounded-lg border border-input bg-background px-3 py-2 font-mono text-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring resize-none"
                                        value={row.optionsText}
                                        onChange={(e) => updateFieldRow(row.id, { optionsText: e.target.value })}
                                        placeholder={"Option A\nOption B\nOption C"}
                                      />
                                    </div>
                                  )}

                                  {/* Min / Max / Step for range and number */}
                                  {(row.type === "range" || row.type === "number") && (
                                    <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                                      {[
                                        { key: "min" as const, label: "Min", placeholder: "1" },
                                        { key: "max" as const, label: "Max", placeholder: row.type === "range" ? "10" : "" },
                                        { key: "step" as const, label: "Schritt", placeholder: "1" },
                                      ].map(({ key: k, label: l, placeholder: ph }) => (
                                        <div key={k} className="grid gap-1">
                                          <label className="text-xs font-medium text-muted-foreground">{l}</label>
                                          <input
                                            type="number"
                                            className="h-8 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                                            value={row[k]}
                                            onChange={(e) => updateFieldRow(row.id, { [k]: e.target.value })}
                                            placeholder={ph}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="flex items-center gap-2 sm:col-span-2">
                                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                                      <input
                                        type="checkbox"
                                        checked={row.required}
                                        onChange={(e) => updateFieldRow(row.id, { required: e.target.checked })}
                                        className="rounded"
                                      />
                                      <span className="text-sm">Pflichtfeld</span>
                                    </label>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {fieldRows.length > 0 && (
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-xs text-muted-foreground">
                      {fieldRows.length} {fieldRows.length === 1 ? "Feld" : "Felder"}
                    </p>
                    <button
                      type="button"
                      onClick={resetFieldRows}
                      className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
                    >
                      Zurücksetzen
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-2">
                <textarea
                  id="fields-json"
                  value={fieldsJson}
                  onChange={(e) => setFieldsJson(e.target.value)}
                  rows={18}
                  className="w-full rounded-md border border-input bg-muted/30 px-4 py-3 font-mono text-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  Erlaubte Typen: <code>text</code> · <code>email</code> · <code>textarea</code> ·{" "}
                  <code>select</code> · <code>image</code>
                </p>
              </div>
            )}
          </section>

          {/* Embed & Usage Card */}
          {normalizedKey ? (
            <section className="rounded-md border border-border bg-card p-5">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Einbettung &amp; Verwendung
              </p>
              <p className="mb-4 text-xs text-muted-foreground">
                So bindest du dieses Formular auf der Website ein.
              </p>

              <div className="space-y-4">
                <div>
                  <p className="mb-1.5 text-xs font-medium">
                    1 · Direkt-URL — für Links, CTAs und Buttons
                  </p>
                  <CopyBlock value={`/contact?key=${normalizedKey}`} />
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium">
                    2 · Page Builder —{" "}
                    <code className="rounded bg-muted px-1 py-0.5 text-[11px]">contact_section_1</code> Komponente
                  </p>
                  <CopyBlock value={`formKey: "${normalizedKey}"`} />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Props Manager → <strong>Komponenten</strong> → <code>contact_section_1</code> → Feld{" "}
                    <code>formKey</code> setzen und speichern.
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium">
                    3 · Seiten-Props — Formular in einer Landing Page
                  </p>
                  <CopyBlock value={`contactSection1.formKey = "${normalizedKey}"`} />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Props Manager → <strong>Seiten</strong> → gewünschte Seite →{" "}
                    <code>contactSection1</code> öffnen → <code>formKey</code> setzen.
                  </p>
                </div>

                <div className="rounded-md border border-amber-400/30 bg-amber-50/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-400">
                  <strong>Verfügbare Props:</strong>{" "}
                  <code>formKey</code> (string) – Template-Key.{" "}
                  Optional: <code>title</code>, <code>subtitle</code>, <code>ctaLabel</code>.
                </div>
              </div>
            </section>
          ) : null}

          {/* Error display */}
          {error && (
            <div className="rounded-md border border-red-400/30 bg-red-500/5 px-4 py-3 text-sm text-red-500">
              {error}
            </div>
          )}
        </div>

        {/* RIGHT: Live Preview -------------------------------------------- */}
        <div className="hidden lg:flex lg:w-[42%] lg:flex-col">
          <div className="sticky top-6">
            <div className="rounded-md border border-border bg-card overflow-hidden">
              {/* Preview header */}
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Live Vorschau
                </p>
                <p className="mt-0.5 text-sm font-medium">
                  {name.trim() || "Form Template"}
                </p>
              </div>

              {/* Preview body */}
              <div className="max-h-[calc(100vh-220px)] overflow-y-auto px-5 py-5">
                {description.trim() && (
                  <p className="mb-5 text-sm text-muted-foreground">{description}</p>
                )}

                {previewFields.parseError ? (
                  <div className="rounded-md border border-red-400/30 bg-red-500/5 px-4 py-3 text-sm text-red-500">
                    {previewFields.parseError}
                  </div>
                ) : previewFields.fields.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    Keine Felder vorhanden. Füge Felder im Builder hinzu.
                  </div>
                ) : previewSteps ? (
                  <div className="space-y-4">
                    {previewSteps.map((group, i) => (
                      <div key={i} className="rounded-md border border-border bg-background/50 p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/20 text-[10px] font-semibold text-primary">
                            {i + 1}
                          </span>
                          <p className="text-xs font-semibold text-foreground">
                            {group.title || `Schritt ${i + 1}`}
                          </p>
                        </div>
                        <div className="space-y-4">
                          {group.fields.map((field) => (
                            <div key={field.key} className="space-y-1.5">
                              <p className="text-sm font-medium">
                                {field.label}
                                {field.required && <span className="ml-1 text-red-500">*</span>}
                              </p>
                              <PreviewField field={field} />
                              {field.helpText && (
                                <p className="text-xs text-muted-foreground">{field.helpText}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled
                      className="mt-2 w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground opacity-70"
                    >
                      {submitLabel.trim() || "Anfrage senden"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {previewFields.fields.map((field) => (
                      <div key={field.key} className="space-y-1.5">
                        <p className="text-sm font-medium">
                          {field.label}
                          {field.required && (
                            <span className="ml-1 text-red-500">*</span>
                          )}
                        </p>
                        <PreviewField field={field} />
                        {field.helpText && (
                          <p className="text-xs text-muted-foreground">{field.helpText}</p>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      disabled
                      className="mt-2 w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground opacity-70"
                    >
                      {submitLabel.trim() || "Anfrage senden"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* XML Import Modal                                                   */}
      {/* ------------------------------------------------------------------ */}
      {xmlImport.open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setXmlImport((s) => ({ ...s, open: false }))}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-border bg-background shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  XML Import
                </p>
                <h2 className="mt-0.5 text-lg font-semibold">
                  {xmlImport.parsedName || "Felder prüfen"}
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-8 px-3"
                onClick={() => setXmlImport((s) => ({ ...s, open: false }))}
              >
                Schließen
              </Button>
            </div>

            <div className="p-5">
              {xmlImport.parseError ? (
                <div className="rounded-md border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-500">
                  {xmlImport.parseError}
                </div>
              ) : xmlImport.parsedFields.length === 0 ? (
                <p className="text-sm text-muted-foreground">Keine Felder erkannt.</p>
              ) : (
                <>
                  <p className="mb-4 text-sm text-muted-foreground">
                    <strong className="text-foreground">{xmlImport.parsedFields.length}</strong>{" "}
                    Felder erkannt. Prüfe die Zuordnung und übernimm sie in den Builder.
                  </p>
                  <div className="space-y-1.5">
                    {xmlImport.parsedFields.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 rounded-md border border-border bg-muted/20 px-4 py-3"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{f.label}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <code className="text-[11px] text-muted-foreground">{f.key}</code>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                                TYPE_COLORS[f.type],
                              )}
                            >
                              {f.type}
                            </span>
                            {f.required && (
                              <span className="text-xs text-red-500">Pflicht</span>
                            )}
                            {f.options && f.options.length > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {f.options.length} Optionen
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      onClick={() => {
                        setFieldRows(rowsFromFields(xmlImport.parsedFields));
                        if (xmlImport.parsedName && !name.trim()) {
                          setName(xmlImport.parsedName);
                        }
                        setEditorMode("builder");
                        setExpandedFieldId(null);
                        setXmlImport((s) => ({ ...s, open: false }));
                      }}
                    >
                      Felder übernehmen
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setXmlImport((s) => ({ ...s, open: false }))}
                    >
                      Abbrechen
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </form>
  );
}
