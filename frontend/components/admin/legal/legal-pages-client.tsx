"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { LegalPage } from "@/lib/legal/types";
import { LEGAL_ROUTES } from "@/lib/legal/types";
import { canGenerate, type LegalProfile } from "@/lib/legal/generator";
import LegalGenerator from "@/components/admin/legal/legal-generator";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Save,
  Scale,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

type Props = {
  initialPages: LegalPage[];
  saveAction: (
    key: string,
    updates: Partial<Omit<LegalPage, "id" | "key" | "label">>,
  ) => Promise<{ error: string | null }>;
  initialProfile: LegalProfile;
  saveProfileAction: (profile: LegalProfile) => Promise<{ error: string | null }>;
};

type EditLang = "de" | "en";

/** Get the frontend slug for a given key + lang */
function getSlug(key: string, lang: EditLang): string {
  for (const [slug, info] of Object.entries(LEGAL_ROUTES)) {
    if (info.key === key && info.lang === lang) return slug;
  }
  return key;
}

export default function LegalPagesClient({
  initialPages,
  saveAction,
  initialProfile,
  saveProfileAction,
}: Props) {
  const [pages, setPages] = useState<LegalPage[]>(initialPages);
  const [selectedKey, setSelectedKey] = useState<string | null>(
    initialPages[0]?.key ?? null,
  );
  const [editLang, setEditLang] = useState<EditLang>("de");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  const selected = useMemo(
    () => pages.find((p) => p.key === selectedKey) ?? null,
    [pages, selectedKey],
  );

  // Local editable state derived from selected page
  const [titleDe, setTitleDe] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [contentDe, setContentDe] = useState("");
  const [contentEn, setContentEn] = useState("");
  const [activeDe, setActiveDe] = useState(true);
  const [activeEn, setActiveEn] = useState(true);

  // Sync local state when selection changes
  const loadPage = (page: LegalPage) => {
    setTitleDe(page.title_de);
    setTitleEn(page.title_en);
    setContentDe(page.content_de);
    setContentEn(page.content_en);
    setActiveDe(page.is_active_de);
    setActiveEn(page.is_active_en);
    setResult(null);
  };

  const handleSelect = (key: string) => {
    const page = pages.find((p) => p.key === key);
    if (page) {
      setSelectedKey(key);
      loadPage(page);
    }
  };

  // Initialize on first render
  useState(() => {
    if (selected) loadPage(selected);
  });

  const handleSave = async () => {
    if (!selectedKey) return;
    setSaving(true);
    setResult(null);

    const updates = {
      title_de: titleDe,
      title_en: titleEn,
      content_de: contentDe,
      content_en: contentEn,
      is_active_de: activeDe,
      is_active_en: activeEn,
    };

    const res = await saveAction(selectedKey, updates);
    setSaving(false);

    if (res.error) {
      setResult({ ok: false, error: res.error });
    } else {
      setResult({ ok: true });
      // Update local state
      setPages((prev) =>
        prev.map((p) =>
          p.key === selectedKey
            ? { ...p, ...updates, updated_at: new Date().toISOString() }
            : p,
        ),
      );
    }
  };

  const title = editLang === "de" ? titleDe : titleEn;
  const setTitle = editLang === "de" ? setTitleDe : setTitleEn;
  const content = editLang === "de" ? contentDe : contentEn;
  const setContent = editLang === "de" ? setContentDe : setContentEn;
  const isActive = editLang === "de" ? activeDe : activeEn;
  const setActive = editLang === "de" ? setActiveDe : setActiveEn;

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <Scale className="h-6 w-6 text-primary" />
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Rechtliche Seiten</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Impressum, Datenschutz, Nutzungsbedingungen & AGB — jeweils in Deutsch und Englisch.
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <div className="mt-6 flex gap-6">
        {/* Left: Page List */}
        <aside className="w-64 shrink-0 space-y-2">
          {pages.map((page) => {
            const isSelected = page.key === selectedKey;
            const hasDe = page.content_de.trim().length > 0;
            const hasEn = page.content_en.trim().length > 0;

            return (
              <button
                key={page.key}
                type="button"
                onClick={() => handleSelect(page.key)}
                className={cn(
                  "w-full rounded-md border p-4 text-left transition-colors",
                  isSelected
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent",
                )}
              >
                <p className="font-medium text-sm">{page.label}</p>
                <p className="mt-1 text-[11px] text-muted-foreground font-mono">
                  /{getSlug(page.key, "de")}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      page.is_active_de && hasDe
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    DE
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      page.is_active_en && hasEn
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    EN
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right: Editor */}
        <section className="flex-1 rounded-md border border-border bg-card p-6">
          {!selected ? (
            <p className="text-sm text-muted-foreground">
              Wähle eine Seite links aus.
            </p>
          ) : (
            <div className="space-y-5">
              {/* Language tabs + Active toggle */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex rounded-lg border border-border bg-muted/40 p-0.5">
                  {(["de", "en"] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setEditLang(lang)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
                        editLang === lang
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {lang === "de" ? "Deutsch" : "English"}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActive(!isActive)}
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
                    {isActive ? "Aktiv" : "Inaktiv"} ({editLang.toUpperCase()})
                  </button>

                  <a
                    href={`/${getSlug(selected.key, editLang)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Vorschau
                  </a>
                </div>
              </div>

              {/* Title */}
              <div className="grid gap-1.5">
                <Label className="text-xs">
                  Titel ({editLang === "de" ? "Deutsch" : "Englisch"})
                </Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    editLang === "de" ? "Impressum" : "Imprint"
                  }
                  className="h-9 text-sm"
                />
              </div>

              {/* Route info */}
              <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  Route: <code className="font-mono text-foreground">/{getSlug(selected.key, editLang)}</code>
                </span>
              </div>

              {/* Generator — nur für die Seiten, für die es eine Vorlage gibt */}
              {canGenerate(selected.key) ? (
                <LegalGenerator
                  pageKey={selected.key}
                  lang={editLang}
                  initialProfile={initialProfile}
                  saveProfile={saveProfileAction}
                  onApply={setContent}
                />
              ) : null}

              {/* Content editor */}
              <div className="grid gap-1.5">
                <Label className="text-xs">
                  Inhalt ({editLang === "de" ? "Deutsch" : "Englisch"}) — HTML erlaubt
                </Label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={20}
                  className="w-full rounded-md border border-input bg-transparent px-4 py-3 text-sm font-mono leading-relaxed focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring resize-y min-h-[300px]"
                  placeholder={`<h2>Abschnitt 1</h2>\n<p>Text hier eingeben...</p>`}
                />
                <p className="text-[11px] text-muted-foreground">
                  Du kannst HTML-Tags verwenden: &lt;h2&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;strong&gt;, &lt;a href=&quot;...&quot;&gt;
                </p>
              </div>

              {/* Save */}
              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Speichern & Veröffentlichen
                </Button>

                {result && (
                  <span
                    className={cn(
                      "flex items-center gap-1.5 text-sm",
                      result.ok ? "text-green-600" : "text-red-500",
                    )}
                  >
                    {result.ok ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Gespeichert — Cache invalidiert
                      </>
                    ) : (
                      <>
                        <X className="h-4 w-4" />
                        {result.error}
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
