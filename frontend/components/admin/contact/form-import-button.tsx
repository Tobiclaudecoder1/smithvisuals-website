"use client";

/**
 * FormImportButton
 *
 * Supports importing contact form templates from:
 *  - Custom XML (our own format + generic <frage>/<field>/<question> XML)
 *  - WordPress Contact Form 7 (tag-based)
 *  - WordPress Gravity Forms (JSON export)
 *  - JotForm (JSON export)
 *  - Typeform (JSON export)
 *  - Google Forms (JSON from Apps Script export)
 */

import { Button } from "@/components/ui/button";
import type { ContactFieldDefinition, ContactFieldType } from "@/lib/contact/types";
import { useState } from "react";
import { useRouter } from "next/navigation";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ParsedForm = {
  name: string;
  description: string;
  fields: ContactFieldDefinition[];
  source: string;
};

type ImportState =
  | { step: "idle" }
  | { step: "parsed"; form: ParsedForm }
  | { step: "saving" }
  | { step: "error"; message: string };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toKey(input: string): string {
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

function guessType(typeStr: string, label: string): ContactFieldType {
  const t = (typeStr ?? "").toLowerCase().trim();
  const l = (label ?? "").toLowerCase();
  if (t === "email" || l.includes("e-mail") || l.includes("email")) return "email";
  if (
    ["textarea", "long", "paragraph", "freitext", "kommentar", "bemerkung"].some((x) =>
      t.includes(x),
    )
  )
    return "textarea";
  if (l.includes("beschreibung") || l.includes("sonstiges") || l.includes("anmerkung") || l.includes("freitext"))
    return "textarea";
  if (["select", "list", "dropdown", "radio", "checkbox", "auswahl", "choice"].some((x) => t.includes(x)))
    return "select";
  if (["image", "file", "photo", "foto", "bild", "upload"].some((x) => t.includes(x) || l.includes(x)))
    return "image";
  return "text";
}

// ---------------------------------------------------------------------------
// Parsers
// ---------------------------------------------------------------------------

function parseCustomXml(doc: Document): ParsedForm {
  const root = doc.documentElement;

  // Form name: try many common attribute/element patterns
  const formName =
    root.getAttribute("name") ??
    root.getAttribute("title") ??
    root.getAttribute("bezeichnung") ??
    doc.querySelector("title, name, formname, fragebogenname, bezeichnung, header > title")
      ?.textContent?.trim() ??
    root.tagName.replace(/_/g, " ") ??
    "Importiertes Formular";

  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();

  const addField = (
    rawKey: string,
    rawLabel: string,
    rawType: string,
    required: boolean,
    options: string[],
    placeholder = "",
    helpText = "",
  ) => {
    // Strip leading numbers like "1. " or "2) "
    const label = rawLabel.replace(/^\s*\d+[\.\):\-]\s*/, "").trim();
    if (!label || label.length < 2) return;
    const key = rawKey ? toKey(rawKey) : toKey(label);
    let u = key;
    let n = 0;
    while (seen.has(u)) u = `${key}_${++n}`;
    seen.add(u);
    const type = guessType(rawType, label);
    fields.push({
      key: u,
      label,
      type,
      required: required || undefined,
      placeholder: placeholder.trim() || undefined,
      helpText: helpText.trim() || undefined,
      options: type === "select" && options.length > 0 ? options : undefined,
    });
  };

  // Strategy 1: common field element tag names (German + English)
  const fieldTags = ["field", "frage", "question", "item", "feld", "eingabe", "formfield"];
  for (const tag of fieldTags) {
    const els = Array.from(doc.querySelectorAll(tag));
    if (els.length === 0) continue;
    for (const el of els) {
      // Key: prefer explicit attribute, else id/name
      const key =
        el.getAttribute("key") ??
        el.getAttribute("id") ??
        el.getAttribute("name") ??
        el.getAttribute("feldname") ??
        "";
      // Label: attribute first, then child element text
      const labelAttr =
        el.getAttribute("label") ??
        el.getAttribute("text") ??
        el.getAttribute("bezeichnung") ??
        el.getAttribute("frage") ??
        "";
      const labelChild =
        el.querySelector(
          "label, text, title, bezeichnung, fragetext, fragentext, question, name, beschriftung",
        )?.textContent?.trim() ?? "";
      // For simple <frage>Text der Frage</frage> with no children
      const directText =
        el.children.length === 0 ? el.textContent?.trim() ?? "" : "";
      const rawLabel = labelAttr || labelChild || directText;
      // Type
      const rawType =
        el.getAttribute("type") ??
        el.getAttribute("typ") ??
        el.getAttribute("feldtyp") ??
        el.getAttribute("inputtype") ??
        el.querySelector("type, typ, feldtyp")?.textContent?.trim() ??
        "text";
      // Required
      const required =
        el.getAttribute("required") === "true" ||
        el.getAttribute("required") === "1" ||
        el.getAttribute("pflicht") === "ja" ||
        el.getAttribute("pflicht") === "true" ||
        el.getAttribute("mandatory") === "true" ||
        el.querySelector("required, pflicht")?.textContent?.trim() === "true";
      // Options for select/radio
      const opts = Array.from(
        el.querySelectorAll("option, choice, antwort, auswahloption, item > value"),
      )
        .map((o) => o.textContent?.trim() ?? "")
        .filter(Boolean);
      // Placeholder / help
      const placeholder =
        el.getAttribute("placeholder") ??
        el.querySelector("placeholder, hinweis")?.textContent?.trim() ??
        "";
      const helpText =
        el.getAttribute("helptext") ??
        el.getAttribute("hint") ??
        el.getAttribute("hilfetext") ??
        el.querySelector("helptext, hint, hilfetext, beschreibung")?.textContent?.trim() ??
        "";
      addField(key, rawLabel, rawType, required, opts, placeholder, helpText);
    }
    if (fields.length > 0) break;
  }

  // Strategy 2: section/group structure → flatten all nested field-like elements
  if (fields.length === 0) {
    const sectionTags = ["abschnitt", "section", "group", "gruppe", "bereich"];
    for (const st of sectionTags) {
      const sections = Array.from(doc.querySelectorAll(st));
      if (sections.length === 0) continue;
      for (const section of sections) {
        // Try child elements as fields
        for (const child of Array.from(section.children)) {
          const label =
            child.getAttribute("label") ??
            child.getAttribute("text") ??
            child.textContent?.trim() ??
            "";
          const type = child.getAttribute("type") ?? child.getAttribute("typ") ?? "text";
          const required = child.getAttribute("required") === "true" || child.getAttribute("pflicht") === "ja";
          const opts = Array.from(child.querySelectorAll("option, choice, antwort"))
            .map((o) => o.textContent?.trim() ?? "").filter(Boolean);
          addField(child.getAttribute("key") ?? child.getAttribute("id") ?? "", label, type, required, opts);
        }
      }
      if (fields.length > 0) break;
    }
  }

  // Strategy 3: <row> elements (LimeSurvey, generic table-style exports)
  if (fields.length === 0) {
    const rows = Array.from(doc.querySelectorAll("row"));
    const lsTypeMap: Record<string, ContactFieldType> = {
      S: "text", T: "textarea", L: "select", "!": "select",
      M: "select", Q: "textarea", Y: "select", N: "text", D: "text",
    };
    for (const row of rows) {
      const title = row.querySelector("title")?.textContent?.trim() ?? "";
      const question = row.querySelector("question")?.textContent?.trim() ?? title;
      const type = row.querySelector("type")?.textContent?.trim() ?? "S";
      if (!question) continue;
      addField(title, question, lsTypeMap[type] ?? "text", false, []);
    }
  }

  // Strategy 4: pure leaf text nodes as questions (last resort)
  if (fields.length === 0) {
    const leafEls = Array.from(doc.querySelectorAll("*")).filter(
      (el) =>
        el.children.length === 0 &&
        (el.textContent?.trim().length ?? 0) > 2 &&
        (el.textContent?.trim().length ?? 0) < 250,
    );
    for (const el of leafEls.slice(0, 60)) {
      addField("", el.textContent?.trim() ?? "", "text", false, []);
    }
  }

  return { name: formName, description: "", fields, source: "Custom XML" };
}

function parseCF7Xml(doc: Document): ParsedForm | null {
  // CF7 uses [text* your-name] shortcode tags stored in <post_content> or <wpcf7_contact_form>
  const content =
    doc.querySelector("post_content")?.textContent ??
    doc.querySelector("content")?.textContent ??
    doc.documentElement.textContent ??
    "";
  const title =
    doc.querySelector("title, post_title, name")?.textContent?.trim() ?? "CF7 Import";
  if (!content.includes("[")) return null;

  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();

  // Match CF7 shortcodes: [type* key placeholder] or [type key "Placeholder"]
  const re = /\[(\w[\w-]*)\*?\s+([\w-]+)(?:\s+[^\]]+)?\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    const [, type, key] = m;
    if (["submit", "acceptance", "quiz", "captchac", "response"].includes(type)) continue;
    let u = toKey(key);
    let n = 0;
    while (seen.has(u)) u = `${toKey(key)}_${++n}`;
    seen.add(u);
    fields.push({ key: u, label: key.replace(/-/g, " "), type: guessType(type, key) });
  }

  if (fields.length === 0) return null;
  return { name: title, description: "", fields, source: "WordPress CF7" };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseGravityJson(data: any): ParsedForm | null {
  if (!data?.fields || !Array.isArray(data.fields)) return null;
  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const f of data.fields as any[]) {
    if (!f.label) continue;
    const rawType: string = f.type ?? "text";
    if (["html", "section", "page", "captcha"].includes(rawType)) continue;
    let key = toKey(f.adminLabel ?? f.label);
    let n = 0;
    while (seen.has(key)) key = `${toKey(f.label)}_${++n}`;
    seen.add(key);
    const opts: string[] = Array.isArray(f.choices)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (f.choices as any[]).map((c: any) => c.text ?? c.value ?? "").filter(Boolean)
      : [];
    fields.push({
      key,
      label: f.label,
      type: guessType(rawType, f.label),
      required: f.isRequired || undefined,
      options: opts.length > 0 ? opts : undefined,
    });
  }
  if (fields.length === 0) return null;
  return {
    name: data.title ?? "Gravity Forms Import",
    description: data.description ?? "",
    fields,
    source: "WordPress Gravity Forms",
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseJotformJson(data: any): ParsedForm | null {
  const questions = data?.questions ?? data?.content?.questions;
  if (!questions) return null;
  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qList: any[] = Array.isArray(questions) ? questions : Object.values(questions);
  for (const q of qList) {
    if (!q.text && !q.name) continue;
    const label: string = q.text ?? q.name ?? "";
    const rawType: string = q.type ?? "control_textbox";
    if (rawType.includes("pagebreak") || rawType.includes("button")) continue;
    let key = toKey(q.name ?? label);
    let n = 0;
    while (seen.has(key)) key = `${toKey(label)}_${++n}`;
    seen.add(key);
    const opts: string[] = Array.isArray(q.options)
      ? q.options
      : (q.options ?? "")
          .split("|")
          .map((o: string) => o.trim())
          .filter(Boolean);
    fields.push({
      key,
      label,
      type: guessType(rawType, label),
      required: q.required === "Yes" || q.required === true || undefined,
      options: opts.length > 0 ? opts : undefined,
    });
  }
  if (fields.length === 0) return null;
  return {
    name: data.title ?? data.form_title ?? "JotForm Import",
    description: "",
    fields,
    source: "JotForm",
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseTypeformJson(data: any): ParsedForm | null {
  if (!data?.fields && !data?.items) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: any[] = data.fields ?? data.items ?? [];
  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const label: string = item.title ?? item.label ?? "";
    if (!label) continue;
    const rawType: string = item.type ?? "short_text";
    if (["statement", "welcome_screen", "thankyou_screen"].includes(rawType)) continue;
    let key = toKey(item.ref ?? label);
    let n = 0;
    while (seen.has(key)) key = `${toKey(label)}_${++n}`;
    seen.add(key);
    const opts: string[] = (item.properties?.choices ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (c: any) => c.label ?? c.value ?? "",
    ).filter(Boolean);
    fields.push({
      key,
      label,
      type: guessType(rawType, label),
      required: item.validations?.required || undefined,
      options: opts.length > 0 ? opts : undefined,
    });
  }
  if (fields.length === 0) return null;
  return {
    name: data.title ?? data.id ?? "Typeform Import",
    description: "",
    fields,
    source: "Typeform",
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseGoogleFormsJson(data: any): ParsedForm | null {
  // Apps Script export: { title, description, items: [ { title, type, isRequired, choices } ] }
  const items = data?.items ?? data?.responses;
  if (!Array.isArray(items)) return null;
  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const item of items as any[]) {
    const label: string = item.title ?? item.question ?? "";
    if (!label) continue;
    const rawType: string = item.type ?? item.questionType ?? "TEXT";
    if (rawType === "PAGE_BREAK" || rawType === "SECTION_HEADER") continue;
    let key = toKey(label);
    let n = 0;
    while (seen.has(key)) key = `${toKey(label)}_${++n}`;
    seen.add(key);
    const choices: string[] = Array.isArray(item.choices)
      ? item.choices.map((c: string | { value?: string }) =>
          typeof c === "string" ? c : (c.value ?? ""),
        ).filter(Boolean)
      : [];
    fields.push({
      key,
      label,
      type: guessType(rawType, label),
      required: item.isRequired || undefined,
      options: choices.length > 0 ? choices : undefined,
    });
  }
  if (fields.length === 0) return null;
  return {
    name: data.title ?? "Google Forms Import",
    description: data.description ?? "",
    fields,
    source: "Google Forms",
  };
}

function parseHappyFormsXml(doc: Document): ParsedForm | null {
  const root = doc.documentElement;
  // Detect HappyForms namespace — check both attribute and namespace lookup
  const ns =
    root.getAttribute("xmlns:hf") ??
    root.lookupNamespaceURI("hf") ??
    "";
  if (!ns.includes("happyforms")) return null;

  const titleEl = doc.getElementsByTagNameNS(ns, "post_title")[0];
  const formName = titleEl?.textContent?.trim() ?? "HappyForms Import";

  const metas = Array.from(doc.getElementsByTagNameNS(ns, "meta"));
  const layoutMeta = metas.find((m) => m.getAttribute("name") === "_happyforms_layout");
  if (!layoutMeta) return null;

  // Extract ordered field IDs from PHP serialized layout array
  const layoutText = layoutMeta.textContent ?? "";
  const fieldIds: string[] = [];
  const idRe = /s:\d+:"([^"]+)"/g;
  let idM: RegExpExecArray | null;
  while ((idM = idRe.exec(layoutText)) !== null) fieldIds.push(idM[1]);

  // Build meta lookup
  const metaMap = new Map<string, string>();
  for (const m of metas) metaMap.set(m.getAttribute("name") ?? "", m.textContent ?? "");

  // PHP-serialized helpers
  // Note: PHP s:N uses byte length, JS substring uses char length.
  // For UTF-8 with multibyte chars we read until the closing ";
  const phpStr = (data: string, key: string): string | null => {
    const re = new RegExp(`s:\\d+:"${key}";s:\\d+:"`, "g");
    const m2 = re.exec(data);
    if (!m2) return null;
    const start = m2.index + m2[0].length;
    // Find closing "; — the pattern is VALUE";s: or VALUE";} at end
    const closeIdx = data.indexOf('";', start);
    if (closeIdx === -1) return data.substring(start);
    return data.substring(start, closeIdx);
  };
  const phpInt = (data: string, key: string): number | null => {
    const re = new RegExp(`s:\\d+:"${key}";i:(\\d+);`);
    const m2 = re.exec(data);
    return m2 ? parseInt(m2[1], 10) : null;
  };
  const phpOptionLabels = (data: string): string[] => {
    const idx = data.indexOf('"options";a:');
    if (idx === -1) return [];
    const sub = data.substring(idx);
    const labels: string[] = [];
    const re = /s:\d+:"label";s:\d+:"/g;
    let m2: RegExpExecArray | null;
    while ((m2 = re.exec(sub)) !== null) {
      const start = m2.index + m2[0].length;
      const closeIdx = sub.indexOf('";', start);
      if (closeIdx !== -1) labels.push(sub.substring(start, closeIdx));
    }
    return labels;
  };

  const hfTypeMap: Record<string, ContactFieldType> = {
    single_line_text: "text",
    multi_line_text: "textarea",
    radio: "radio",
    select: "select",
    checkbox: "checkbox",
    number: "number",
    attachment: "image",
    image: "image",
    scale: "range",
    likert_scale: "range",
    layout_title: "label",
  };

  const fields: ContactFieldDefinition[] = [];
  const seen = new Set<string>();

  for (const fieldId of fieldIds) {
    const data = metaMap.get(`_happyforms_${fieldId}`);
    if (!data) continue;

    const hfType = phpStr(data, "type") ?? fieldId.replace(/_\d+$/, "");
    const label = phpStr(data, "label") ?? "";

    if (["divider", "signature"].includes(hfType)) continue;
    if (hfType === "image" && !label) continue; // decorative image, skip
    if (hfType === "placeholder" && (!label || label === "?")) continue;

    const l = label.toLowerCase();
    const type: ContactFieldType =
      l.includes("e-mail") || l.includes("email") ? "email"
      : l.includes("telefon") || l.includes("phone") ? "phone"
      : hfTypeMap[hfType] ?? "text";

    const required = phpInt(data, "required") === 1;
    const description = phpStr(data, "description") ?? "";

    const key = toKey(fieldId);
    let u = key;
    let n = 0;
    while (seen.has(u)) u = `${key}_${++n}`;
    seen.add(u);

    if (type === "step_break") {
      fields.push({ key: u, label: label || "Abschnitt", type: "step_break" });
      continue;
    }

    const optionLabels = ["radio", "select", "checkbox"].includes(type) ? phpOptionLabels(data) : [];

    fields.push({
      key: u,
      label,
      type,
      required: required || undefined,
      helpText: description || undefined,
      options: optionLabels.length > 0 ? optionLabels : undefined,
    });
  }

  if (fields.length === 0) return null;
  return { name: formName, description: "", fields, source: "WordPress HappyForms" };
}

function parseFile(content: string, filename: string): ParsedForm {
  const isXml = filename.endsWith(".xml") || content.trimStart().startsWith("<");

  if (isXml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/xml");
    // HappyForms (WordPress)
    const hf = parseHappyFormsXml(doc);
    if (hf) return hf;
    const cf7 = parseCF7Xml(doc);
    if (cf7) return cf7;
    return parseCustomXml(doc);
  }

  // JSON path
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any;
  try {
    data = JSON.parse(content);
  } catch {
    throw new Error("Datei ist weder gültiges XML noch JSON.");
  }

  // NextCMS round-trip export
  if (data._source === "nextcms" && Array.isArray(data.fields)) {
    return {
      name: String(data.title ?? data.key ?? "Import"),
      description: String(data.description ?? ""),
      fields: data.fields as ContactFieldDefinition[],
      source: "NextCMS Export",
    };
  }

  const gravity = parseGravityJson(data);
  if (gravity) return gravity;

  const jot = parseJotformJson(data);
  if (jot) return jot;

  const tf = parseTypeformJson(data);
  if (tf) return tf;

  const gf = parseGoogleFormsJson(data);
  if (gf) return gf;

  throw new Error("Format nicht erkannt. Unterstützt: Custom XML, CF7, Gravity Forms, JotForm, Typeform, Google Forms.");
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function FormImportButton() {
  const [state, setState] = useState<ImportState>({ step: "idle" });
  const router = useRouter();

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      try {
        const form = parseFile(content, file.name);
        setState({ step: "parsed", form });
      } catch (e) {
        setState({ step: "error", message: e instanceof Error ? e.message : "Unbekannter Fehler" });
      }
    };
    reader.readAsText(file, "utf-8");
  };

  const handleSave = async (form: ParsedForm) => {
    setState({ step: "saving" });
    const key = toKey(form.name);
    try {
      const res = await fetch(`/api/admin/contact/forms/${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key,
          name: form.name,
          description: form.description,
          submitLabel: "Anfrage senden",
          successMessage: "Danke! Deine Anfrage wurde erfolgreich übermittelt.",
          fields: form.fields,
          sortOrder: 100,
          isActive: true,
        }),
      });
      const result = await res.json() as { ok?: boolean; error?: string; key?: string };
      if (!res.ok || !result.ok) throw new Error(result.error ?? "Fehler beim Speichern");
      router.push(`/admin/contact/forms/${result.key as string}`);
      router.refresh();
    } catch (e) {
      setState({ step: "error", message: e instanceof Error ? e.message : "Speicherfehler" });
    }
  };

  const reset = () => setState({ step: "idle" });

  return (
    <>
      <label
        htmlFor="form-import-file"
        className="cursor-pointer rounded-md border border-dashed border-border px-4 py-2 text-sm hover:bg-accent"
      >
        Import (XML / JSON)
        <input
          id="form-import-file"
          type="file"
          accept=".xml,.json,text/xml,application/json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
      </label>

      {/* Modal */}
      {state.step !== "idle" ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={reset}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-border bg-background p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {state.step === "error" ? (
              <>
                <h2 className="text-lg font-semibold text-red-500">Import fehlgeschlagen</h2>
                <p className="mt-2 text-sm text-muted-foreground">{state.message}</p>
                <div className="mt-4 space-y-1 rounded-lg border border-border bg-background/60 p-3 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">Unterstützte Formate:</p>
                  <p>• <strong>Custom XML</strong> — eigene <code>&lt;frage&gt;</code>/<code>&lt;field&gt;</code>/<code>&lt;question&gt;</code> Struktur</p>
                  <p>• <strong>WordPress CF7</strong> — Contact Form 7 XML-Export</p>
                  <p>• <strong>WordPress Gravity Forms</strong> — JSON-Export</p>
                  <p>• <strong>JotForm</strong> — JSON-Export (Dashboard → Mehr → Exportieren)</p>
                  <p>• <strong>Typeform</strong> — JSON via API <code>/forms/FORM_ID</code></p>
                  <p>• <strong>Google Forms</strong> — JSON via Apps Script Export</p>
                </div>
                <Button type="button" variant="outline" className="mt-4" onClick={reset}>
                  Schließen
                </Button>
              </>
            ) : state.step === "saving" ? (
              <p className="text-sm text-muted-foreground">Wird gespeichert…</p>
            ) : state.step === "parsed" ? (
              <>
                <div className="sticky top-0 z-10 mb-4 flex items-center justify-between border-b border-border bg-background pb-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      {state.form.source}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold">{state.form.name}</h2>
                  </div>
                  <Button type="button" variant="outline" className="h-8 px-3" onClick={reset}>
                    Abbrechen
                  </Button>
                </div>

                <p className="mb-3 text-sm text-muted-foreground">
                  <strong>{state.form.fields.length}</strong> Felder erkannt. Überprüfe und übernehme:
                </p>

                <div className="space-y-1.5 rounded-md border border-border bg-background/50 p-3">
                  {state.form.fields.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-md border border-border px-3 py-2 text-sm"
                    >
                      <span className="mt-0.5 w-5 shrink-0 text-xs text-muted-foreground">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{f.label}</p>
                        <p className="text-xs text-muted-foreground">
                          <code>{f.key}</code> ·{" "}
                          <span className="text-primary">{f.type}</span>
                          {f.required ? <span className="ml-1 text-red-500">· required</span> : null}
                          {f.options && f.options.length > 0 ? (
                            <span className="ml-1">· {f.options.length} Optionen</span>
                          ) : null}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button type="button" onClick={() => void handleSave(state.form)}>
                    Template erstellen
                  </Button>
                  <Button type="button" variant="outline" onClick={reset}>
                    Abbrechen
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
