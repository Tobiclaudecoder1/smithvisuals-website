/**
 * Seitenweites Theme — die oberste Ebene über allem, was der Page-Builder
 * rendert. Gespeichert als eine Zeile in `system_settings` unter dem Schlüssel
 * `site_theme`, Form `{ light: StyleProps; dark: StyleProps }`.
 *
 * Das erzeugte CSS ist derselbe Generator wie auf Seiten-/Sektions-/
 * Komponenten-Ebene (`styleToDeclarations` & Co. aus lib/page-builder/
 * style-props.ts) — hier hängt er nur an `:root` statt an einer Section-ID.
 */
import {
  sanitizeStyleProps,
  styleToDeclarations,
  styleToMobileDeclarations,
  styleToNestedRules,
  type StyleProps,
} from "@/lib/page-builder/style-props";
import { getSetting, setSetting } from "@/lib/settings/settings-store";

const SITE_THEME_KEY = "site_theme";

/**
 * Welche Hälfte des Themes die öffentliche Seite benutzt.
 * `system` folgt der Betriebssystem-Einstellung des Besuchers.
 *
 * Default ist `light`, weil der Dunkelmodus vorher hart abgeschaltet war
 * (`forcedTheme="light"` im Root-Layout) und noch nie über alle Seiten
 * gelaufen ist. Umschalten ist damit eine bewusste Entscheidung im Admin,
 * keine Überraschung beim nächsten Deploy.
 */
export type SiteThemeMode = "light" | "dark" | "system";

const SITE_THEME_MODES: readonly SiteThemeMode[] = ["light", "dark", "system"];

export type SiteTheme = { mode: SiteThemeMode; light: StyleProps; dark: StyleProps };

function sanitizeMode(value: unknown): SiteThemeMode {
  return SITE_THEME_MODES.includes(value as SiteThemeMode)
    ? (value as SiteThemeMode)
    : "light";
}

/**
 * Nie werfend: fehlt die Zeile oder ist die DB weg, ist ein leeres Theme das
 * Ergebnis — die Defaults aus globals.css greifen dann einfach weiter.
 * Auch beim *Lesen* saniert, ein alter Datensatz muss keine heutige
 * Validierung bestanden haben.
 */
export async function getSiteTheme(): Promise<SiteTheme> {
  try {
    const raw = await getSetting<{ mode?: unknown; light?: unknown; dark?: unknown }>(
      SITE_THEME_KEY,
    );
    return {
      mode: sanitizeMode(raw?.mode),
      light: sanitizeStyleProps(raw?.light),
      dark: sanitizeStyleProps(raw?.dark),
    };
  } catch {
    return { mode: "light", light: {}, dark: {} };
  }
}

/** Achtung: guarded NICHT. Aufrufer muss `requireAdminAccess()` gemacht haben. */
export async function saveSiteTheme(theme: SiteTheme): Promise<{ error: string | null }> {
  // `theme` kommt über eine Server Action, also ungeprüft von außen — der
  // Typ sagt nichts. sanitizeStyleProps() schluckt jeden Wert, nur der
  // Zugriff selbst muss abgesichert sein.
  return setSetting(SITE_THEME_KEY, {
    mode: sanitizeMode(theme?.mode),
    light: sanitizeStyleProps(theme?.light),
    dark: sanitizeStyleProps(theme?.dark),
  });
}

/**
 * `:root:not(.dark){…}` + `:root.dark{…}` für den `<style>`-Block im
 * Root-Layout. Leerer String, wenn nichts gesetzt ist — dann gibt das Layout
 * gar kein `<style>` aus.
 *
 * Warum nicht schlicht `:root` und `.dark`: beide hätten dieselbe Spezifität
 * (0,1,0) wie die Defaults in globals.css, es entschiede die Quellreihenfolge —
 * und die Hell-Hälfte würde im Dunkelmodus die `.dark`-Defaults überschreiben,
 * sobald ein Feld nur hell gesetzt ist. Die beiden Selektoren hier sind
 * (0,2,0), schlagen globals.css also unabhängig von der Reihenfolge, und
 * schließen sich gegenseitig aus.
 */
export function buildSiteThemeCss(theme: SiteTheme): string {
  const out: string[] = [];

  const halves = [
    [":root:not(.dark)", theme.light, theme.mode !== "dark"],
    [":root.dark", theme.dark, theme.mode !== "light"],
  ] as const;

  // Die abgeschaltete Hälfte gar nicht erst ausgeben — bei mode "light" kann
  // `.dark` nie matchen, das wäre nur totes CSS in jedem Seitenaufruf.
  for (const [selector, style, active] of halves) {
    if (!active) continue;
    const decls = styleToDeclarations(style);
    if (decls) out.push(`${selector}{${decls}}`);

    const nested = styleToNestedRules(style, selector);
    if (nested) out.push(nested);

    const mobile = styleToMobileDeclarations(style);
    if (mobile) out.push(`@media (max-width:768px){${selector}{${mobile}}}`);
  }

  return out.join("\n");
}
