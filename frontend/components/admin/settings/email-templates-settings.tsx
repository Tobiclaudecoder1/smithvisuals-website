"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { CheckCircle2, Code2, Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { EmailTemplateRow } from "@/lib/email/template-cache";

// Re-export for backwards compatibility with existing imports
export type { EmailTemplateRow };

const CATEGORY_LABELS: Record<string, string> = {
  layout: "Layout",
  contact: "Kontakt",
  events: "Events",
};

const CATEGORY_ORDER = ["layout", "contact", "events"];

/* --- Template Section --- */

export function TemplateSection({
  templates,
  saveTemplate,
}: {
  templates: EmailTemplateRow[];
  saveTemplate: (
    id: number,
    html: string,
  ) => Promise<{ error: string | null }>;
}) {
  // Group templates by category
  const grouped = new Map<string, EmailTemplateRow[]>();
  for (const tpl of templates) {
    const cat = tpl.category ?? "layout";
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(tpl);
  }

  // Sort categories in defined order, then alphabetically for unknown ones
  const sortedCategories = [...grouped.keys()].sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(a);
    const bi = CATEGORY_ORDER.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Code2 className="h-5 w-5" />
          E-Mail Templates
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-8">
        <p className="text-sm text-muted-foreground">
          Alle E-Mail-Templates des Systems. Jedes Template kann individuell
          angepasst werden. Die verfügbaren Platzhalter werden als Badges
          angezeigt.
        </p>
        {sortedCategories.map((category) => (
          <div key={category} className="space-y-4">
            <div className="border-b border-border pb-2 mb-4">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {CATEGORY_LABELS[category] ?? category}
              </h3>
            </div>
            {grouped.get(category)!.map((tpl) => (
              <TemplateEditor
                key={tpl.id}
                template={tpl}
                saveTemplate={saveTemplate}
              />
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function TemplateEditor({
  template,
  saveTemplate,
}: {
  template: EmailTemplateRow;
  saveTemplate: (
    id: number,
    html: string,
  ) => Promise<{ error: string | null }>;
}) {
  const [html, setHtml] = useState(template.html);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasChanges = html !== template.html;

  function handleSave() {
    setSaved(false);
    setError(null);
    startTransition(async () => {
      const result = await saveTemplate(template.id, html);
      if (result.error) {
        setError(result.error);
      } else {
        setSaved(true);
        template.html = html;
        setTimeout(() => setSaved(false), 2000);
      }
    });
  }

  // Build a preview by replacing common placeholders with sample values
  const previewHtml = html
    .replace(/\{\{BRAND\}\}/g, "Beispiel GmbH")
    .replace(/\{\{YEAR\}\}/g, new Date().getFullYear().toString())
    .replace(
      /\{\{SUBTITLE\}\}/g,
      '<p style="margin: 4px 0 0; font-size: 12px; color: #737373; text-transform: uppercase; letter-spacing: 0.1em;">Beispiel Subtitle</p>',
    )
    .replace(/\{\{NAME\}\}/g, "Max Mustermann")
    .replace(/\{\{EVENT_NAME\}\}/g, "Jahrestreffen 2026")
    .replace(/\{\{EVENT_DATE\}\}/g, "Samstag, 15. November 2026")
    .replace(/\{\{ROLE\}\}/g, "Teilnehmer")
    .replace(/\{\{LOCATION_BLOCK\}\}/g, '<p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Ort</p><p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">Stadthalle Musterstadt</p>')
    .replace(/\{\{GREETING\}\}/g, "Hallo Max")
    .replace(/\{\{SENDER\}\}/g, "Admin")
    .replace(/\{\{SUBJECT\}\}/g, "Beispiel-Betreff")
    .replace(/\{\{MESSAGE\}\}/g, "Dies ist eine Beispiel-Nachricht.")
    .replace(/\{\{REQUEST_ID\}\}/g, "REQ-ABC123")
    .replace(/\{\{FORM_NAME\}\}/g, "Kontaktformular")
    .replace(/\{\{CUSTOMER_ROWS\}\}/g, '<tr><td style="padding: 8px 0; color: #737373;">Name</td><td style="padding: 8px 0;">Max Mustermann</td></tr>')
    .replace(/\{\{EXTRA_ROWS\}\}/g, "")
    .replace(/\{\{PAYLOAD_ROWS\}\}/g, '<tr><td style="padding: 6px 0; color: #737373;">Betreff</td><td style="padding: 6px 0;">Beispiel-Betreff</td></tr>')
    .replace(/\{\{TICKET_BUTTON\}\}/g, '<div style="margin-top: 20px; text-align: center;"><a href="#" style="display: inline-block; padding: 12px 24px; background: #fff; color: #000; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px;">Ticket öffnen</a></div>')
    .replace(/\{\{REGISTRANT_NAME\}\}/g, "Max Mustermann")
    .replace(/\{\{REGISTRANT_EMAIL\}\}/g, "max@example.com")
    .replace(/\{\{REGISTRATION_ID\}\}/g, "REG-XYZ789");

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h4 className="text-sm font-medium">{template.label}</h4>
          {template.description && (
            <p className="text-xs text-muted-foreground">
              {template.description}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Key:{" "}
            <code className="bg-muted px-1 py-0.5 rounded">
              {template.key}
            </code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="flex items-center gap-1 text-xs text-green-400">
              <CheckCircle2 className="h-3 w-3" /> Gespeichert
            </span>
          )}
          {error && (
            <span className="flex items-center gap-1 text-xs text-red-400">
              <X className="h-3 w-3" /> {error}
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={handleSave}
            disabled={isPending || !hasChanges}
          >
            {isPending ? (
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <Save className="mr-1 h-3 w-3" />
            )}
            Speichern
          </Button>
        </div>
      </div>

      {/* Placeholder badges */}
      {template.placeholders && template.placeholders.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {template.placeholders.map((ph) => (
            <code
              key={ph}
              className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground"
            >
              {ph}
            </code>
          ))}
        </div>
      )}

      <Textarea
        value={html}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
          setHtml(e.target.value)
        }
        className="min-h-[160px] font-mono text-xs"
        placeholder="HTML Template..."
      />
      <div className="rounded-lg border border-border bg-background p-3">
        <p className="mb-2 text-xs text-muted-foreground">Vorschau:</p>
        <div
          className="rounded border border-border/50 overflow-hidden"
          style={{ background: "#141414" }}
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </div>
    </div>
  );
}
