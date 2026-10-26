"use client";

import { useCallback, useEffect, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { setLocale } from "@/lib/i18n/actions";
import {
  LOCALES,
  IS_MULTILINGUAL,
  LOCALE_LABELS,
  DEFAULT_LOCALE,
  type Locale,
} from "@/lib/i18n/config";
import { LayoutDashboard, FileText, Pencil, X, Menu, PanelBottom, Loader2 } from "lucide-react";

// Edit-Mode-Bundles erst laden, wenn ?editmode=... aktiv ist —
// normale Seitenaufrufe (auch für Admins) bleiben davon unberührt.
const EditMode = dynamic(() => import("@/components/site/edit-mode"), { ssr: false });
const ChromeEditMode = dynamic(() => import("@/components/site/chrome-edit-mode"), { ssr: false });

/** Locale-Präfix aus dem Pfad lesen (/en/programm → "en"), Deutsch = kein Präfix. */
function localeFromPath(pathname: string): Locale {
  const seg = pathname.split("/")[1];
  return (LOCALES as readonly string[]).includes(seg) && seg !== DEFAULT_LOCALE
    ? (seg as Locale)
    : DEFAULT_LOCALE;
}

/** Pfad ohne Locale-Präfix. */
function barePath(pathname: string): string {
  const seg = pathname.split("/")[1];
  const hasPrefix = (LOCALES as readonly string[]).includes(seg) && seg !== DEFAULT_LOCALE;
  return hasPrefix ? pathname.slice(seg.length + 1) || "/" : pathname;
}

/** Pfad für eine Ziel-Locale (Deutsch = ohne Präfix). */
function localizePath(pathname: string, locale: Locale): string {
  const bare = barePath(pathname);
  if (locale === DEFAULT_LOCALE) return bare;
  return `/${locale}${bare === "/" ? "" : bare}`;
}

/** Pfad → pages.slug (nur Code-Seiten mit Sektions-Defs sind editierbar). */
function slugFromPath(pathname: string): string | null {
  const bare = barePath(pathname);
  if (bare === "/") return "home";
  const seg = bare.replace(/^\/+|\/+$/g, "");
  if (!seg || seg.includes("/")) return null;
  return seg;
}

export default function AdminBar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [langPending, startLangTransition] = useTransition();

  const slug = slugFromPath(pathname ?? "");
  const lang = localeFromPath(pathname ?? "/");
  const editable = Boolean(slug && PAGE_SECTION_DEFS[slug]);
  // URL ist die Quelle des Modus: deep-linkbar, überlebt Reload/Refresh.
  // editmode=true → Seiteninhalte · editmode=nav → Header · editmode=footer → Footer
  const rawMode = searchParams.get("editmode");
  const mode: "content" | "nav" | "footer" | null =
    rawMode === "nav" ? "nav"
    : rawMode === "footer" ? "footer"
    : rawMode === "true" && editable ? "content"
    : null;

  const setMode = useCallback(
    (next: "content" | "nav" | "footer" | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === null) params.delete("editmode");
      else params.set("editmode", next === "content" ? "true" : next);
      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Edit-Sprache wechseln: Site-Locale-Cookie setzen + auf die Locale-URL
  // derselben Seite navigieren (Seite rendert dann in dieser Sprache und der
  // Editor bearbeitet genau deren default_props_i18n-Slot).
  const switchLang = useCallback(
    (next: Locale) => {
      startLangTransition(async () => {
        await setLocale(next);
        const qs = searchParams.toString();
        router.push(`${localizePath(pathname ?? "/", next)}${qs ? `?${qs}` : ""}`, {
          scroll: false,
        });
        router.refresh();
      });
    },
    [pathname, router, searchParams],
  );

  // WordPress-Style: Bar oben fixiert, Seite rutscht um Barhöhe nach unten.
  useEffect(() => {
    document.body.style.paddingTop = "2.25rem";
    return () => {
      document.body.style.paddingTop = "";
    };
  }, []);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[200] flex h-9 items-center gap-1 bg-[#1d2327] px-3 text-xs text-white/90">
        <span className="mr-2 font-semibold tracking-wide text-white">Admin</span>

        <Link
          href="/admin"
          className="flex items-center gap-1.5 rounded px-2 py-1 hover:bg-white/10"
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          Dashboard
        </Link>

        <Link
          href={editable && slug ? `/admin/seiten/${slug}` : "/admin/seiten"}
          className="flex items-center gap-1.5 rounded px-2 py-1 hover:bg-white/10"
        >
          <FileText className="h-3.5 w-3.5" />
          {editable ? "Seiten-Editor" : "Seiten"}
        </Link>

        <div className="ml-auto" />

        {mode === "content" ? (
          <>
            <span className="mr-1 hidden text-[11px] text-white/60 lg:inline">
              Klick auf Text/Bild = direkt bearbeiten
            </span>
            {/* Edit-Sprache: bearbeitet den default_props_i18n-Slot dieser Sprache */}
            {IS_MULTILINGUAL ? (
            <label className="flex items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-white/50">
                Sprache
              </span>
              {langPending ? <Loader2 className="h-3 w-3 animate-spin text-white/60" /> : null}
              <select
                value={lang}
                disabled={langPending}
                onChange={(e) => switchLang(e.target.value as Locale)}
                className="h-6 rounded border border-white/20 bg-[#2c3338] px-1.5 text-xs text-white outline-none"
              >
                {LOCALES.map((l) => (
                  <option key={l} value={l}>
                    {LOCALE_LABELS[l]}
                  </option>
                ))}
              </select>
            </label>
            ) : null}
          </>
        ) : null}

        {/* Navbar-/Footer-Live-Edit — auf jeder Seite verfügbar */}
        <button
          type="button"
          onClick={() => setMode(mode === "nav" ? null : "nav")}
          className={
            mode === "nav"
              ? "flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 font-semibold text-white"
              : "flex items-center gap-1.5 rounded px-2.5 py-1 hover:bg-white/10"
          }
        >
          <Menu className="h-3.5 w-3.5" />
          Navbar
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "footer" ? null : "footer")}
          className={
            mode === "footer"
              ? "flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 font-semibold text-white"
              : "flex items-center gap-1.5 rounded px-2.5 py-1 hover:bg-white/10"
          }
        >
          <PanelBottom className="h-3.5 w-3.5" />
          Footer
        </button>

        {editable ? (
          <button
            type="button"
            onClick={() => setMode(mode === "content" ? null : "content")}
            className={
              mode === "content"
                ? "flex items-center gap-1.5 rounded bg-red-500/90 px-2.5 py-1 font-semibold text-white hover:bg-red-500"
                : "flex items-center gap-1.5 rounded bg-[#F57A26] px-2.5 py-1 font-semibold text-[#2e2723] hover:opacity-90"
            }
          >
            {mode === "content" ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
            {mode === "content" ? "Bearbeiten beenden" : "Seite bearbeiten"}
          </button>
        ) : null}
      </div>

      {mode === "content" && slug ? <EditMode key={`${slug}-${lang}`} slug={slug} lang={lang} /> : null}
      {mode === "nav" || mode === "footer" ? (
        <ChromeEditMode mode={mode} onClose={() => setMode(null)} />
      ) : null}
    </>
  );
}
