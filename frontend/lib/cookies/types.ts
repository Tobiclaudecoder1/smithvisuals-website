export type CookieBannerVariant = "minimal" | "classic" | "floating";

export type CookieBannerConfig = {
  enabled: boolean;
  /** Visual variant */
  variant: CookieBannerVariant;
  /** Banner headline */
  headline: string;
  /** Banner description text */
  description: string;
  /** Label for "Accept All" button */
  acceptAllLabel: string;
  /** Label for "Reject All" / essential only button */
  rejectAllLabel: string;
  /** Label for "Save preferences" button */
  saveLabel: string;
  /** Label for "Settings" / customize button */
  settingsLabel: string;
  /** Privacy policy link href */
  privacyHref: string;
  /** Privacy policy link label */
  privacyLabel: string;
  /** Imprint link href */
  imprintHref: string;
  /** Imprint link label */
  imprintLabel: string;
  /** Cookie categories with descriptions */
  categories: CookieCategory[];
  /** Position: bottom or center (modal) — used by classic variant */
  position: "bottom" | "center";
  /** Show backdrop blur overlay */
  backdropBlur: boolean;
  /** Show small floating button to re-open settings after consent */
  showReopenButton: boolean;
  /** Reopen button position */
  reopenPosition: "bottom-left" | "bottom-right";
};

export type CookieCategory = {
  id: string;
  label: string;
  description: string;
  /** If true, the category cannot be disabled (e.g. essential) */
  required: boolean;
  /** Is this category enabled by default */
  defaultEnabled: boolean;
};

// Nur Kategorien, hinter denen auf dieser Seite auch wirklich eine Verarbeitung
// steckt. `analytics` steuert den Reichweiten-Tracker
// (components/analytics/default-route-tracker.tsx) — die id ist der Vertrag.
// Weitere Kategorien (Marketing, Karten, Video) erst anlegen, wenn ein Dienst
// tatsächlich eingebunden wird; sie sind unter /admin/settings/appearance
// jederzeit ergänzbar und über `requiredCookieCategory` an eingebundene Skripte
// koppelbar.
export const DEFAULT_COOKIE_CATEGORIES: CookieCategory[] = [
  {
    id: "essential",
    label: "Notwendig",
    description:
      "Nur Ihre eigenen Einstellungen — gespeichert im Browser, nicht an uns übertragen: diese Cookie-Auswahl, Sprache, Farbschema/Design. Beim Login zusätzlich ein Sitzungs-Cookie. Kein Tracking, keine Profilbildung.",
    required: true,
    defaultEnabled: true,
  },
  {
    id: "analytics",
    label: "Reichweitenmessung",
    description:
      "Anonyme Statistik auf unserem eigenen Server — keine Google-Dienste, keine Werbenetzwerke, keine Weitergabe an Dritte. Pro Seitenaufruf erfasst: aufgerufene Seite + Titel, Zeitpunkt, verweisende Seite, Kampagnen-Parameter (utm_*), Gerätetyp/Browser/Betriebssystem sowie eine zufällige Besucher- und Sitzungs-ID im Browser-Speicher. Ihre IP-Adresse wird dabei weder gespeichert noch ausgewertet, es findet keine Standortbestimmung statt. Ohne Ihre Zustimmung wird nichts davon gesendet oder gespeichert.",
    required: false,
    defaultEnabled: false,
  },
];

export const DEFAULT_COOKIE_BANNER_CONFIG: CookieBannerConfig = {
  enabled: false,
  variant: "classic",
  headline: "Datenschutz-Einstellungen",
  description:
    "Diese Seite bindet keine Google-Dienste, keine Werbe-Tracker und keine externen Schriftarten ein. Notwendig sind nur Einstellungen, die in Ihrem Browser bleiben. Freiwillig ist eine anonyme Reichweitenmessung auf unserem eigenen Server. Unter „Details“ steht Punkt für Punkt, was dabei erfasst wird — widerrufbar jederzeit.",
  acceptAllLabel: "Reichweitenmessung erlauben",
  rejectAllLabel: "Nur Notwendiges",
  saveLabel: "Auswahl speichern",
  settingsLabel: "Details",
  privacyHref: "/datenschutz",
  privacyLabel: "Datenschutz",
  imprintHref: "/impressum",
  imprintLabel: "Impressum",
  categories: DEFAULT_COOKIE_CATEGORIES,
  position: "bottom",
  backdropBlur: true,
  showReopenButton: true,
  reopenPosition: "bottom-left",
};

/** Consent state stored in localStorage */
export type CookieConsent = {
  /** Timestamp of consent */
  timestamp: number;
  /** Accepted category IDs */
  accepted: string[];
};

export const COOKIE_CONSENT_KEY = "cookie-consent";
