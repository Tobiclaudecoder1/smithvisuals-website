/**
 * Configuration for the thin info bar ("InfoRail") at the very top of the
 * public header. Admin-editable via /admin/settings/appearance.
 *
 * Stored in the `system_settings` table under the key `info_rail_config`.
 * When no row exists, DEFAULT_INFO_RAIL_CONFIG reproduces the original banner
 * so existing behaviour is preserved.
 */

export type InfoRailItem = {
  id: string;
  /** Lucide icon name — see INFO_RAIL_ICON_NAMES. */
  icon: string;
  /** German text (primary). */
  text: string;
  /** Optional English text; falls back to `text`. */
  textEn?: string;
  /** Optional link target; plain text when empty. */
  href?: string;
};

export type InfoRailCountdown = {
  enabled: boolean;
  /** ISO datetime the countdown runs towards (empty = unset). */
  target: string;
  /** German label shown before the timer, e.g. "Noch bis zum Start". */
  label: string;
  labelEn?: string;
  /** German text shown once the target is reached. */
  expiredText: string;
  expiredTextEn?: string;
  /** Hide the countdown entirely once the target has passed. */
  hideWhenExpired: boolean;
};

export type InfoRailStyle = {
  /** Background colour (CSS value). Empty = default muted style. */
  bgColor: string;
  /** Text colour (CSS value). Empty = default muted-foreground. */
  textColor: string;
  /** Accent colour for the first icon + timer. Empty = gold accent. */
  accentColor: string;
};

export type InfoRailConfig = {
  enabled: boolean;
  items: InfoRailItem[];
  countdown: InfoRailCountdown;
  style: InfoRailStyle;
};

/** Curated set of icons offered in the admin picker. */
export const INFO_RAIL_ICON_NAMES = [
  "Sparkles",
  "Globe2",
  "Clock",
  "Calendar",
  "MapPin",
  "Vote",
  "Megaphone",
  "Flag",
  "Users",
  "Info",
  "Phone",
  "Mail",
  "CheckCircle2",
  "Star",
  "Heart",
  "Trophy",
] as const;

export const DEFAULT_INFO_RAIL_CONFIG: InfoRailConfig = {
  enabled: false,
  items: [
    {
      id: "info-welcome",
      icon: "Sparkles",
      text: "Willkommen auf unserer Seite",
      textEn: "Welcome to our site",
    },
  ],
  countdown: {
    enabled: false,
    target: "",
    label: "Countdown",
    labelEn: "Countdown",
    expiredText: "Es ist so weit!",
    expiredTextEn: "It's here!",
    hideWhenExpired: false,
  },
  style: {
    bgColor: "",
    textColor: "",
    accentColor: "",
  },
};
