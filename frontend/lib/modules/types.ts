// Modul-Registry — die einzige Stelle, an der ein Modul definiert wird.
//
// Vorher standen Keys, Defaults, Sidebar-Zuordnung und die Beschreibung in der
// Settings-UI in drei getrennten Listen. Ein neues Modul musste in alle drei
// eingetragen werden, und nichts erzwang, dass sie zusammenpassen: fehlte der
// UI-Eintrag, existierte das Modul — nur nicht schaltbar.
//
// Jetzt: ein Objekt, alles andere ist daraus abgeleitet. Einzige Ausnahme sind
// Icon und Farbe (JSX, siehe components/admin/settings/modules-settings.tsx) —
// die haben einen Fallback, ein Modul kann dadurch nicht mehr verschwinden.
//
// Was hier NICHT hingehört: Autorisierung. Ein Modul-Schalter räumt die
// Oberfläche auf, er ist keine Sicherheitsgrenze — der Admin-Guard läuft
// zuerst, und ein Admin kann jeden Schalter ohnehin umlegen.

export type ModuleGroup = "inhalte" | "interaktion" | "vertrieb" | "betrieb" | "system";

export const MODULE_GROUP_LABELS: Record<ModuleGroup, string> = {
  inhalte: "Inhalte",
  interaktion: "Interaktion",
  vertrieb: "Vertrieb",
  betrieb: "Betrieb",
  system: "System",
};

/** Reihenfolge der Gruppen in der Settings-UI. */
export const MODULE_GROUP_ORDER: ModuleGroup[] = [
  "inhalte",
  "interaktion",
  "vertrieb",
  "betrieb",
  "system",
];

type ModuleDef = {
  label: string;
  description: string;
  group: ModuleGroup;
  /** Zustand einer frischen Installation. */
  default: boolean;
  /** Sidebar-Einträge, die mit dem Modul verschwinden (`adminMenuData`-IDs). */
  sidebar: string[];
  /**
   * Module, ohne die dieses nicht funktioniert. Wird erzwungen, nicht nur
   * angezeigt: ein Modul ohne erfüllte Abhängigkeit gilt als aus.
   *
   * Typ ist `string[]` und nicht `ModuleKey[]`, weil `ModuleKey` aus genau
   * diesem Objekt abgeleitet wird — TypeScript kann den Zirkel nicht auflösen.
   * Dass jeder Eintrag ein existierendes Modul ist (und die Kette zyklenfrei
   * bleibt), prüft `lib/modules/__check.ts` und damit `pnpm check`.
   */
  requires: readonly string[];
};

export const MODULES = {
  /* — Inhalte — */
  blog: {
    label: "Blog",
    description:
      "Beiträge mit Kategorien, Entwurf/Veröffentlicht-Status und geplanter Veröffentlichung. Aus: /blog und /blog/… antworten mit 404, /admin/blog ebenso, und die Beiträge verschwinden aus der Sitemap.",
    group: "inhalte",
    default: true,
    sidebar: ["admin-blog"],
    requires: [],
  },
  testimonials: {
    label: "Testimonials & Rezensionen",
    description:
      "Kundenstimmen und Bewertungen verwalten. Nutzer können Rezensionen abgeben, die nach Freigabe unter /testimonials erscheinen.",
    group: "inhalte",
    default: true,
    sidebar: ["admin-testimonials-list"],
    requires: [],
  },

  /* — Interaktion — */
  termine: {
    label: "Termine / Kalender",
    description:
      "Buchungssystem mit Services, Zeitfenstern, Kalenderansicht und Zugangscodes. Aus: /booking und die öffentlichen Termin-APIs antworten mit 404.",
    group: "interaktion",
    default: true,
    sidebar: ["admin-termine"],
    requires: [],
  },
  events: {
    label: "Events",
    description:
      "Events mit Anmeldung als Teilnehmer:in oder Zuschauer:in, optionale Paywall. Aus: /api/public/events antwortet mit 404.",
    group: "interaktion",
    default: true,
    sidebar: ["admin-events"],
    requires: [],
  },
  quiz: {
    label: "Quiz",
    description:
      "Quizze mit Fragen, Auswertung und Ergebnisseite. Aus: /quiz und /quiz/… antworten mit 404, /admin/quiz ebenso, und die Quizze verschwinden aus der Sitemap.",
    group: "interaktion",
    default: false,
    sidebar: ["admin-quiz"],
    requires: [],
  },
  newsletter: {
    label: "Newsletter",
    description:
      "Abonnent:innen, Kategorien und Kampagnen-Versand über die konfigurierte E-Mail-Anbindung. Aus: das Anmeldeformular verschwindet, /api/public/newsletter/… und /admin/newsletter antworten mit 404.",
    group: "interaktion",
    default: false,
    sidebar: ["admin-newsletter"],
    requires: [],
  },

  /* — Vertrieb — */
  shop: {
    label: "Shop",
    description:
      "Produkte, Bestellungen und Rabattcodes inklusive Stripe-Zahlungsabwicklung.",
    group: "vertrieb",
    default: false,
    sidebar: ["admin-shop"],
    requires: [],
  },

  /* — Betrieb — */
  kunden: {
    label: "Kunden",
    description:
      "Kundenstamm mit Privat- und Firmenkunden, Rechnungs- und Lieferadresse, USt-IdNr. und Ansprechpartnern. Fundament für Abrechnung, Aufträge und Kundenportal. Aus: /admin/kunden antwortet mit 404.",
    group: "betrieb",
    default: false,
    sidebar: ["admin-kunden"],
    requires: [],
  },

  /* — System — */
  mcp: {
    label: "Schnittstellen (API & MCP)",
    description:
      "Gibt die Inhalte dieser Instanz nach aussen: als REST-API unter /api/v1 (fuer Skripte, Automatisierung, andere Anwendungen) und als MCP-Server unter /api/mcp (fuer KI-Werkzeuge wie Claude oder Cursor). Beide teilen sich Token, Protokoll und Ruecknahme — ein Schluessel aus /admin/mcp gilt fuer beide. Aus: /api/v1 und /api/mcp antworten mit 404 und /admin/mcp ist zu.",
    group: "system",
    default: false,
    sidebar: ["admin-mcp"],
    requires: [],
  },
  qrCodes: {
    label: "QR-Codes",
    description:
      "QR-Codes mit Zielweiterleitung, Kampagnen-Zuordnung, Batch-Erstellung und Scan-Statistik. Aus: die Kurz-URLs /q/… leiten nicht mehr weiter (404) und /admin/qr-codes ist zu.",
    group: "system",
    default: false,
    sidebar: ["admin-qr-codes"],
    requires: [],
  },
  analytics: {
    label: "Analyse",
    description:
      "Seitenaufrufe, Referrer und Geräte-Verteilung im Admin-Dashboard. Aus: es werden keine Aufrufe mehr erfasst (/api/public/analytics/pageview antwortet mit 404) und /admin/analytics ist zu.",
    group: "system",
    default: true,
    sidebar: ["admin-analytics"],
    requires: [],
  },
  bugs: {
    label: "Bug Tracker",
    description:
      "Interne Fehlermeldungen mit Status und Kommentaren, nur im Admin-Bereich. Aus: /admin/bugs antwortet mit 404.",
    group: "system",
    default: false,
    sidebar: ["admin-bugs-list"],
    requires: [],
  },
} as const satisfies Record<string, ModuleDef>;

export type ModuleKey = keyof typeof MODULES;
export type ModuleConfig = Record<ModuleKey, boolean>;

export const MODULE_KEYS = Object.keys(MODULES) as ModuleKey[];

/** `requires` als Modul-Keys — die Existenz garantiert `__check.ts`. */
export function requiresOf(key: ModuleKey): ModuleKey[] {
  return [...MODULES[key].requires] as ModuleKey[];
}

export const DEFAULT_MODULE_CONFIG: ModuleConfig = Object.fromEntries(
  MODULE_KEYS.map((key) => [key, MODULES[key].default]),
) as ModuleConfig;

/** Modul-Key → Sidebar-Sektionen, die ausgeblendet werden. */
export const MODULE_SIDEBAR_MAP = Object.fromEntries(
  MODULE_KEYS.map((key) => [key, MODULES[key].sidebar]),
) as unknown as Record<ModuleKey, readonly string[]>;

/**
 * Setzt jedes Modul auf aus, dessen Abhängigkeiten nicht erfüllt sind — bis
 * sich nichts mehr ändert, damit auch Ketten (A braucht B braucht C) greifen.
 *
 * Läuft auf beiden Seiten: beim Speichern und beim Lesen. Die zweite Stelle ist
 * die wichtigere — die Konfiguration liegt als jsonb in `system_settings` und
 * kann per psql, Import oder Backup-Restore in einen Zustand geraten, den die
 * UI nie erzeugt hätte. Ein Modul, dessen Unterbau fehlt, ist dann aus statt
 * halb funktionsfähig.
 */
export function normalizeModuleConfig(config: ModuleConfig): ModuleConfig {
  const result = { ...config };

  let changed = true;
  while (changed) {
    changed = false;
    for (const key of MODULE_KEYS) {
      if (!result[key]) continue;
      if (requiresOf(key).every((dep) => result[dep])) continue;
      result[key] = false;
      changed = true;
    }
  }

  return result;
}

/** Module, die ausgehen würden, wenn `key` abgeschaltet wird (transitiv). */
export function dependentsOf(key: ModuleKey, config: ModuleConfig): ModuleKey[] {
  const without = normalizeModuleConfig({ ...config, [key]: false });
  return MODULE_KEYS.filter((k) => k !== key && config[k] && !without[k]);
}

/**
 * Startpunkte für eine frische Installation. Der Anwendungsfall dieses
 * Templates ist ein Klon pro Betrieb — ein Preset ist die Antwort auf „was für
 * eine Art Kunde ist das", nicht auf „welche elf Häkchen brauche ich".
 * Nicht genannte Module sind aus.
 */
export const MODULE_PRESETS = {
  website: {
    label: "Website",
    description: "Klassischer Auftritt: Seiten, Blog, Kundenstimmen, Terminbuchung.",
    modules: ["blog", "testimonials", "termine", "analytics"],
  },
  shop: {
    label: "Website + Shop",
    description: "Wie Website, plus Produktverkauf mit Stripe und Newsletter.",
    modules: ["blog", "testimonials", "termine", "analytics", "shop", "newsletter"],
  },
  betrieb: {
    label: "Betrieb",
    description:
      "Kundenstamm und Terminvergabe im Vordergrund, wenig öffentliche Inhalte. Grundlage für Abrechnung und die Branchenmodule.",
    modules: ["kunden", "termine", "analytics"],
  },
  minimal: {
    label: "Minimal",
    description: "Nur der Kern: Seiten, Navigation, Einstellungen. Alles andere aus.",
    modules: [],
  },
} as const satisfies Record<
  string,
  { label: string; description: string; modules: readonly ModuleKey[] }
>;

export type ModulePresetKey = keyof typeof MODULE_PRESETS;

export function configFromPreset(preset: ModulePresetKey): ModuleConfig {
  const on = new Set<string>(MODULE_PRESETS[preset].modules);
  return normalizeModuleConfig(
    Object.fromEntries(MODULE_KEYS.map((key) => [key, on.has(key)])) as ModuleConfig,
  );
}
