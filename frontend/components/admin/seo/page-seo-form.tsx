"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { scoreSeo, seoScoreBadgeClass } from "@/lib/seo/score";
import type { PageSeo } from "@/lib/seo/types";
import { SITE_NAME } from "@/lib/brand-config";
import { Loader2, Sparkles } from "lucide-react";

// ---------------------------------------------------------------------------
// Kompakter SEO-Editor für EINE Seite — SEO-Tab in /admin/seiten/[slug].
// Nur die Felder, die den Score treiben; alles Weitere im SEO-Manager
// (/admin/seo, unter „Erweitert").
// ---------------------------------------------------------------------------

export type PageSeoFormValues = {
  meta_title: string;
  meta_description: string;
  focus_keyword: string;
  og_image_url: string;
  canonical_url: string;
  no_index: boolean;
};

type PageSeoFormProps = {
  route: string;
  pageLabel: string;
  initial: PageSeoFormValues;
  saveAction: (values: PageSeoFormValues) => Promise<{ error: string | null }>;
  aiAvailable: boolean;
  generateTitle?: (route: string, pageLabel: string) => Promise<{ text: string; error: string | null }>;
  generateDescription?: (route: string, pageLabel: string, existingTitle?: string) => Promise<{ text: string; error: string | null }>;
};

export default function PageSeoForm({
  route,
  pageLabel,
  initial,
  saveAction,
  aiAvailable,
  generateTitle,
  generateDescription,
}: PageSeoFormProps) {
  const [values, setValues] = useState<PageSeoFormValues>(initial);
  const [isPending, startTransition] = useTransition();
  const [aiPending, setAiPending] = useState<"title" | "description" | null>(null);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; msg: string } | null>(null);

  const seo = useMemo(
    () =>
      scoreSeo({
        meta_title: values.meta_title,
        meta_description: values.meta_description,
        focus_keyword: values.focus_keyword,
        og_image_url: values.og_image_url || null,
        canonical_url: values.canonical_url || null,
        no_index: values.no_index,
      } as Partial<PageSeo>),
    [values],
  );

  function set<K extends keyof PageSeoFormValues>(key: K, value: PageSeoFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setStatus(null);
  }

  function handleSave() {
    startTransition(async () => {
      const result = await saveAction(values);
      setStatus(
        result.error
          ? { kind: "error", msg: result.error }
          : { kind: "ok", msg: "SEO gespeichert." },
      );
    });
  }

  async function handleAiTitle() {
    if (!generateTitle) return;
    setAiPending("title");
    const r = await generateTitle(route, pageLabel);
    if (!r.error && r.text) set("meta_title", r.text.trim());
    setAiPending(null);
  }

  async function handleAiDescription() {
    if (!generateDescription) return;
    setAiPending("description");
    const r = await generateDescription(route, pageLabel, values.meta_title || undefined);
    if (!r.error && r.text) set("meta_description", r.text.trim());
    setAiPending(null);
  }

  const inputCls =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      {/* Formular */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="seo-title">
              Meta-Title <span className="opacity-60">({values.meta_title.length}/60)</span>
            </label>
            {aiAvailable && generateTitle ? (
              <button
                type="button"
                onClick={handleAiTitle}
                disabled={aiPending !== null}
                className="flex items-center gap-1 text-xs text-accent-ink hover:underline disabled:opacity-50"
              >
                {aiPending === "title" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                KI-Vorschlag
              </button>
            ) : null}
          </div>
          <input
            id="seo-title"
            type="text"
            value={values.meta_title}
            onChange={(e) => set("meta_title", e.target.value)}
            placeholder={`${pageLabel} · ${SITE_NAME}`}
            className={cn(inputCls, "mt-1")}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="seo-desc">
              Meta-Description <span className="opacity-60">({values.meta_description.length}/160)</span>
            </label>
            {aiAvailable && generateDescription ? (
              <button
                type="button"
                onClick={handleAiDescription}
                disabled={aiPending !== null}
                className="flex items-center gap-1 text-xs text-accent-ink hover:underline disabled:opacity-50"
              >
                {aiPending === "description" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                KI-Vorschlag
              </button>
            ) : null}
          </div>
          <textarea
            id="seo-desc"
            value={values.meta_description}
            onChange={(e) => set("meta_description", e.target.value)}
            rows={3}
            className={cn(inputCls, "mt-1 resize-y")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground" htmlFor="seo-kw">
              Fokus-Keyword
            </label>
            <input
              id="seo-kw"
              type="text"
              value={values.focus_keyword}
              onChange={(e) => set("focus_keyword", e.target.value)}
              placeholder="z. B. Page Builder CMS"
              className={cn(inputCls, "mt-1")}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground" htmlFor="seo-og">
              OG-Bild (URL, z. B. aus der Mediathek)
            </label>
            <input
              id="seo-og"
              type="text"
              value={values.og_image_url}
              onChange={(e) => set("og_image_url", e.target.value)}
              placeholder="https://…/storage/…/bild.jpg"
              className={cn(inputCls, "mt-1")}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={values.no_index}
              onChange={(e) => set("no_index", e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Nicht indexieren (noindex)
          </label>
          <Link
            href="/admin/seo"
            className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Erweiterte Einstellungen (OG-Texte, Canonical, Schema) →
          </Link>
        </div>

        <div className="flex items-center gap-3 border-t border-border pt-4">
          <Button size="sm" onClick={handleSave} disabled={isPending}>
            {isPending ? "Speichern..." : "SEO speichern"}
          </Button>
          {status ? (
            <span
              className={cn(
                "text-xs",
                status.kind === "ok" ? "text-green-600 dark:text-green-400" : "text-destructive",
              )}
            >
              {status.msg}
            </span>
          ) : null}
        </div>
      </div>

      {/* Live-Score */}
      <aside className="h-fit rounded-md border border-border bg-muted/30 p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-muted-foreground">SEO-Score</p>
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
              seoScoreBadgeClass(seo.score),
            )}
          >
            {seo.score}/100
          </span>
        </div>
        <ul className="mt-3 space-y-1.5">
          {seo.checks.map((check) => (
            <li key={check.label} className="flex items-start gap-2 text-xs">
              <span
                className={cn(
                  "mt-1 inline-block h-2 w-2 shrink-0 rounded-full",
                  check.pass ? "bg-green-500" : "bg-red-500",
                )}
              />
              {check.label}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
