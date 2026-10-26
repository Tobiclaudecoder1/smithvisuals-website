"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { Cookie, Settings, Shield, X } from "lucide-react";
import type { CookieBannerConfig } from "@/lib/cookies/types";
import { clearConsent, readConsent, useHasDecided, writeConsent } from "@/lib/cookies/consent";

// ---------------------------------------------------------------------------
// Shared hooks & logic
// ---------------------------------------------------------------------------
// Consent itself lives in `lib/cookies/consent.ts` — the banner only writes it;
// analytics and injected scripts read the same store.

const defaultCategoryStates = (config: CookieBannerConfig): Record<string, boolean> => {
  const initial: Record<string, boolean> = {};
  config.categories.forEach((cat) => {
    initial[cat.id] = cat.required || cat.defaultEnabled;
  });
  return initial;
};

function useCookieBanner(config: CookieBannerConfig) {
  // `dismissing` is the exit-animation latch: once the user consents, consent
  // is persisted (store flips), but we keep the banner mounted for the 300ms
  // close transition before it's removed.
  const [dismissing, setDismissing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [categoryStates, setCategoryStates] = useState<Record<string, boolean>>(() =>
    defaultCategoryStates(config),
  );

  const hasConsented = useHasDecided() && config.enabled;

  // Banner is shown while enabled, no consent yet — or still animating out.
  const visible = config.enabled && (!hasConsented || dismissing);

  // Drive the entrance transition once the banner is shown. setState only runs
  // inside the rAF callback, never synchronously in the effect body.
  useEffect(() => {
    if (!visible) return;
    let raf1 = 0;
    const raf0 = requestAnimationFrame(() => {
      raf1 = requestAnimationFrame(() => setMounted(true));
    });
    return () => {
      cancelAnimationFrame(raf0);
      cancelAnimationFrame(raf1);
    };
  }, [visible]);

  const dismiss = useCallback(() => {
    // Keep the banner mounted through the close animation even though consent
    // is already persisted (which flips the store/`visible` source).
    setDismissing(true);
    setMounted(false);
    setTimeout(() => setDismissing(false), 300);
  }, []);

  const handleAcceptAll = useCallback(() => {
    writeConsent(config.categories.map((c) => c.id));
    dismiss();
  }, [config.categories, dismiss]);

  const handleRejectAll = useCallback(() => {
    writeConsent(config.categories.filter((c) => c.required).map((c) => c.id));
    dismiss();
  }, [config.categories, dismiss]);

  const handleSavePreferences = useCallback(() => {
    writeConsent(
      Object.entries(categoryStates)
        .filter(([, v]) => v)
        .map(([k]) => k),
    );
    dismiss();
  }, [categoryStates, dismiss]);

  const toggleCategory = useCallback((id: string, checked: boolean) => {
    setCategoryStates((prev) => ({ ...prev, [id]: checked }));
  }, []);

  const reopen = useCallback(() => {
    setShowSettings(false);
    // Prefill the toggles with the choice that is about to be revoked, so the
    // visitor sees their current state instead of the factory defaults.
    const previous = readConsent();
    setCategoryStates(
      previous
        ? Object.fromEntries(
            config.categories.map((c) => [c.id, c.required || previous.accepted.includes(c.id)]),
          )
        : defaultCategoryStates(config),
    );
    // Clearing consent flips the store → `visible` becomes true → the entrance
    // effect re-runs and animates the banner back in.
    clearConsent();
  }, [config]);

  return {
    visible,
    mounted,
    showSettings,
    setShowSettings,
    hasConsented,
    categoryStates,
    handleAcceptAll,
    handleRejectAll,
    handleSavePreferences,
    toggleCategory,
    reopen,
  };
}

// ---------------------------------------------------------------------------
// Category toggles (shared)
// ---------------------------------------------------------------------------

function CategoryToggles({
  config,
  categoryStates,
  toggleCategory,
  compact = false,
}: {
  config: CookieBannerConfig;
  categoryStates: Record<string, boolean>;
  toggleCategory: (id: string, checked: boolean) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col", compact ? "gap-2" : "gap-3")}>
      {config.categories.map((cat) => (
        <div
          key={cat.id}
          className={cn(
            "flex items-center justify-between gap-3 rounded-lg border border-border",
            compact ? "p-2" : "bg-muted/50 p-3",
          )}
        >
          <div className="flex flex-col gap-0.5">
            {cat.label && (
              <Label
                htmlFor={`cookie-cat-${cat.id}`}
                className={cn(
                  "font-medium text-foreground cursor-pointer",
                  compact ? "text-xs" : "text-sm",
                )}
              >
                {cat.label}
                {cat.required && (
                  <span className="ml-2 text-xs text-muted-foreground">(erforderlich)</span>
                )}
              </Label>
            )}
            {cat.description && (
              <span
                className={cn(
                  "leading-relaxed text-muted-foreground",
                  compact ? "text-[10px]" : "text-xs",
                )}
              >
                {cat.description}
              </span>
            )}
          </div>
          <Switch
            id={`cookie-cat-${cat.id}`}
            checked={categoryStates[cat.id] ?? false}
            onCheckedChange={(checked) => toggleCategory(cat.id, checked)}
            disabled={cat.required}
            className="shrink-0"
          />
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Footer links (shared)
// ---------------------------------------------------------------------------

function FooterLinks({ config, className }: { config: CookieBannerConfig; className?: string }) {
  const hasPrivacy = config.privacyHref && config.privacyLabel;
  const hasImprint = config.imprintHref && config.imprintLabel;
  if (!hasPrivacy && !hasImprint) return null;

  return (
    <div className={cn("flex items-center gap-3 border-t border-border pt-3", className)}>
      {hasPrivacy && (
        <Link
          href={config.privacyHref}
          className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          {config.privacyLabel}
        </Link>
      )}
      {hasPrivacy && hasImprint && <span className="text-xs text-muted-foreground/50">|</span>}
      {hasImprint && (
        <Link
          href={config.imprintHref}
          className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          {config.imprintLabel}
        </Link>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reopen Button
// ---------------------------------------------------------------------------

function ReopenButton({
  config,
  onReopen,
}: {
  config: CookieBannerConfig;
  onReopen: () => void;
}) {
  if (!config.showReopenButton) return null;

  return (
    <button
      type="button"
      onClick={onReopen}
      className={cn(
        "fixed z-9998 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/90 shadow-lg backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:bg-card hover:shadow-xl",
        config.reopenPosition === "bottom-right" ? "bottom-4 right-4" : "bottom-4 left-4",
      )}
      aria-label="Cookie-Einstellungen öffnen"
    >
      <Cookie className="h-4 w-4 text-muted-foreground" />
    </button>
  );
}

// ===========================================================================
// VARIANT 1: Minimal — slim bottom bar
// ===========================================================================

function MinimalBanner({
  config,
  state,
}: {
  config: CookieBannerConfig;
  state: ReturnType<typeof useCookieBanner>;
}) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-9999 transition-all duration-300",
        state.mounted ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
      )}
    >
      <div className="border-t border-border bg-card/95 shadow-2xl backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-3">
          {/* Compact row */}
          {!state.showSettings && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Cookie className="h-4 w-4 shrink-0 text-primary" />
                <p className="text-sm text-muted-foreground">
                  {config.description}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {config.settingsLabel && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => state.setShowSettings(true)}
                    className="text-xs text-muted-foreground"
                  >
                    {config.settingsLabel}
                  </Button>
                )}
                {config.rejectAllLabel && (
                  <Button variant="outline" size="sm" onClick={state.handleRejectAll} className="text-xs">
                    {config.rejectAllLabel}
                  </Button>
                )}
                {config.acceptAllLabel && (
                  <Button size="sm" onClick={state.handleAcceptAll} className="text-xs">
                    {config.acceptAllLabel}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Expanded settings */}
          {state.showSettings && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                {config.headline && (
                  <h3 className="text-sm font-semibold text-foreground">{config.headline}</h3>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground"
                  onClick={() => state.setShowSettings(false)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
              <CategoryToggles
                config={config}
                categoryStates={state.categoryStates}
                toggleCategory={state.toggleCategory}
                compact
              />
              <div className="flex flex-wrap items-center gap-2">
                {config.saveLabel && (
                  <Button size="sm" onClick={state.handleSavePreferences} className="text-xs">
                    {config.saveLabel}
                  </Button>
                )}
                {config.acceptAllLabel && (
                  <Button variant="secondary" size="sm" onClick={state.handleAcceptAll} className="text-xs">
                    {config.acceptAllLabel}
                  </Button>
                )}
              </div>
              <FooterLinks config={config} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// VARIANT 2: Classic — full banner or centered modal
// ===========================================================================

function ClassicBanner({
  config,
  state,
}: {
  config: CookieBannerConfig;
  state: ReturnType<typeof useCookieBanner>;
}) {
  const isCenter = config.position === "center";

  return (
    <div
      className={cn(
        // pointer-events-none: der Wrapper spannt das ganze Viewport auf, darf
        // aber nur dort Klicks schlucken, wo wirklich Banner/Backdrop liegt.
        "pointer-events-none fixed inset-0 z-9999 flex",
        isCenter ? "items-center justify-center" : "items-end justify-center",
        "transition-opacity duration-300",
        state.mounted ? "opacity-100" : "opacity-0",
      )}
    >
      {/* Backdrop */}
      {isCenter && config.backdropBlur && (
        <div
          className={cn(
            "pointer-events-auto absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300",
            state.mounted ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      {/* Banner Container */}
      <div
        className={cn(
          "pointer-events-auto relative w-full border-border bg-card/95 shadow-2xl backdrop-blur-xl",
          "transition-all duration-300 ease-out",
          isCenter
            ? cn(
                "max-w-lg rounded-xl border mx-4",
                state.mounted ? "scale-100 translate-y-0" : "scale-95 translate-y-4",
              )
            : cn("border-t", state.mounted ? "translate-y-0" : "translate-y-full"),
        )}
      >
        <div className={cn("mx-auto flex flex-col gap-4 p-6", !isCenter && "max-w-5xl")}>
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div>
                {config.headline && (
                  <h3 className="text-lg font-semibold tracking-tight text-foreground">
                    {config.headline}
                  </h3>
                )}
              </div>
            </div>
            {isCenter && (
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground hover:text-foreground"
                onClick={state.handleRejectAll}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Description */}
          {config.description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{config.description}</p>
          )}

          {/* Settings / Categories */}
          <div
            className={cn(
              "grid transition-all duration-300 ease-in-out",
              state.showSettings ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="overflow-hidden">
              <div className="pb-2 pt-1">
                <CategoryToggles
                  config={config}
                  categoryStates={state.categoryStates}
                  toggleCategory={state.toggleCategory}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {state.showSettings ? (
              <>
                {config.saveLabel && (
                  <Button onClick={state.handleSavePreferences} className="w-full sm:w-auto">
                    {config.saveLabel}
                  </Button>
                )}
                {config.acceptAllLabel && (
                  <Button variant="secondary" onClick={state.handleAcceptAll} className="w-full sm:w-auto">
                    {config.acceptAllLabel}
                  </Button>
                )}
              </>
            ) : (
              <>
                {config.acceptAllLabel && (
                  <Button onClick={state.handleAcceptAll} className="w-full sm:w-auto">
                    {config.acceptAllLabel}
                  </Button>
                )}
                {config.settingsLabel && (
                  <Button
                    variant="secondary"
                    onClick={() => state.setShowSettings(true)}
                    className="w-full sm:w-auto"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    {config.settingsLabel}
                  </Button>
                )}
                {config.rejectAllLabel && (
                  <Button
                    variant="ghost"
                    onClick={state.handleRejectAll}
                    className="w-full text-muted-foreground hover:text-foreground sm:w-auto"
                  >
                    {config.rejectAllLabel}
                  </Button>
                )}
              </>
            )}
          </div>

          <FooterLinks config={config} />
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// VARIANT 3: Floating — elegant bottom-corner card
// ===========================================================================

function FloatingBanner({
  config,
  state,
}: {
  config: CookieBannerConfig;
  state: ReturnType<typeof useCookieBanner>;
}) {
  return (
    <>
      {/* Backdrop blur overlay */}
      {config.backdropBlur && (
        <div
          className={cn(
            "fixed inset-0 z-9998 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300",
            state.mounted ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      <div
        className={cn(
          "fixed bottom-4 right-4 z-9999 w-[min(400px,calc(100vw-2rem))]",
          "transition-all duration-300 ease-out",
          state.mounted
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-95 opacity-0",
        )}
      >
        <div className="overflow-hidden rounded-2xl border border-border bg-card/95 shadow-2xl backdrop-blur-xl">
          {/* Accent line */}
          <div className="h-1 w-full bg-linear-to-r from-primary/60 via-primary to-primary/60" />

          <div className="flex flex-col gap-3 p-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Shield className="h-4 w-4 text-primary" />
                </div>
                {config.headline && (
                  <h3 className="text-base font-semibold tracking-tight text-foreground">
                    {config.headline}
                  </h3>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={state.handleRejectAll}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Description */}
            {config.description && !state.showSettings && (
              <p className="text-xs leading-relaxed text-muted-foreground">{config.description}</p>
            )}

            {/* Categories (settings expanded) */}
            {state.showSettings && (
              <CategoryToggles
                config={config}
                categoryStates={state.categoryStates}
                toggleCategory={state.toggleCategory}
                compact
              />
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2">
              {state.showSettings ? (
                <>
                  {config.saveLabel && (
                    <Button size="sm" onClick={state.handleSavePreferences} className="w-full text-xs">
                      {config.saveLabel}
                    </Button>
                  )}
                  {config.acceptAllLabel && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={state.handleAcceptAll}
                      className="w-full text-xs"
                    >
                      {config.acceptAllLabel}
                    </Button>
                  )}
                </>
              ) : (
                <>
                  {config.acceptAllLabel && (
                    <Button size="sm" onClick={state.handleAcceptAll} className="w-full text-xs">
                      {config.acceptAllLabel}
                    </Button>
                  )}
                  <div className="flex gap-2">
                    {config.settingsLabel && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => state.setShowSettings(true)}
                        className="flex-1 text-xs"
                      >
                        <Settings className="mr-1.5 h-3.5 w-3.5" />
                        {config.settingsLabel}
                      </Button>
                    )}
                    {config.rejectAllLabel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={state.handleRejectAll}
                        className="flex-1 text-xs text-muted-foreground"
                      >
                        {config.rejectAllLabel}
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>

            <FooterLinks config={config} className="pt-2" />
          </div>
        </div>
      </div>
    </>
  );
}

// ===========================================================================
// Main export
// ===========================================================================

export default function CookieBanner({ config }: { config: CookieBannerConfig }) {
  const state = useCookieBanner(config);

  if (!config.enabled) return null;

  // Show reopen button when consent was given
  if (!state.visible && state.hasConsented) {
    return <ReopenButton config={config} onReopen={state.reopen} />;
  }

  if (!state.visible) return null;

  switch (config.variant) {
    case "minimal":
      return <MinimalBanner config={config} state={state} />;
    case "floating":
      return <FloatingBanner config={config} state={state} />;
    case "classic":
    default:
      return <ClassicBanner config={config} state={state} />;
  }
}

// Re-export for admin preview
export { MinimalBanner, ClassicBanner, FloatingBanner, useCookieBanner };
