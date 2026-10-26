"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { setLocale } from "@/lib/i18n/actions";
import {
  LOCALES,
  IS_MULTILINGUAL,
  LOCALE_LABELS,
  LOCALE_SHORT_LABELS,
  DEFAULT_LOCALE,
  type Locale,
} from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Map the current path to the equivalent path for `locale`: strip any existing
 * locale prefix, then prepend the new one (German = no prefix / bare root URL).
 */
function localizePath(pathname: string, locale: Locale): string {
  const seg = pathname.split("/")[1];
  const hasPrefix = (LOCALES as readonly string[]).includes(seg) && seg !== DEFAULT_LOCALE;
  const bare = hasPrefix ? pathname.slice(seg.length + 1) || "/" : pathname;
  if (locale === DEFAULT_LOCALE) return bare;
  return `/${locale}${bare === "/" ? "" : bare}`;
}

type Props = {
  current: Locale;
  className?: string;
  /** Open the menu upward (e.g. inside a bottom-anchored mobile footer). */
  dropUp?: boolean;
};

function GlobeIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={cn("h-4 w-4", className)}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M3 12h18M12 3c2.5 2.5 2.5 15.5 0 18M12 3c-2.5 2.5-2.5 15.5 0 18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Language switcher: a compact dropdown listing the native language names.
 * Choosing a language persists the NEXT_LOCALE cookie via a server action and
 * navigates to that locale's URL (bare root for the default locale, /<locale>/…
 * otherwise). Renders nothing while only one locale is served — a switcher with
 * a single option is noise.
 */
export function LanguageSwitcher({ current, className, dropUp = false }: Props) {
  if (!IS_MULTILINGUAL) return null;
  return <LanguageSwitcherMenu current={current} className={className} dropUp={dropUp} />;
}

function LanguageSwitcherMenu({ current, className, dropUp = false }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(locale: Locale) {
    setOpen(false);
    if (locale === current || isPending) return;
    const target = localizePath(pathname, locale);
    startTransition(async () => {
      // Persist the choice (so bare-URL visits restore it) and navigate to the
      // locale's prefixed URL so the address bar shows the canonical per-locale URL.
      await setLocale(locale);
      router.push(target);
    });
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={isPending}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={LOCALE_LABELS[current]}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-foreground/80 transition-colors hover:text-primary",
          isPending && "opacity-60",
        )}
      >
        <GlobeIcon />
        {LOCALE_SHORT_LABELS[current]}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute end-0 z-[60] min-w-[10rem] overflow-hidden rounded-lg border border-border bg-background p-1 shadow-xl",
            dropUp ? "bottom-full mb-2" : "mt-2",
          )}
        >
          {LOCALES.map((locale) => {
            const active = locale === current;
            return (
              <button
                key={locale}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => choose(locale)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-start text-sm transition-colors",
                  active
                    ? "bg-secondary font-semibold text-primary"
                    : "text-foreground/80 hover:bg-secondary hover:text-primary",
                )}
              >
                <span>{LOCALE_LABELS[locale]}</span>
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {LOCALE_SHORT_LABELS[locale]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
