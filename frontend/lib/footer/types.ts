export type SocialPlatform =
  | "instagram"
  | "facebook"
  | "youtube"
  | "twitter"
  | "linkedin"
  | "github"
  | "website";

export type SocialLink = {
  platform: SocialPlatform;
  url: string;
};

/**
 * Which nav_items menu feeds the big link block in the footer.
 * `header`  — reuse the same menu the navbar renders (scope `landing`/`default`)
 * `footer`  — use the dedicated `footer` scope only
 */
export type FooterNavSource = "header" | "footer";

export type FooterConfig = {
  /** Where the footer link block gets its menu from */
  navSource: FooterNavSource;
  /** Override site name in footer */
  siteName: string;
  /** Subtitle below site name */
  subtitle: string;
  /** Show theme dark/light toggle */
  showThemeSwitcher: boolean;
  /** Show "Powered by" credit line */
  showPoweredBy: boolean;
  /** Number of columns for nav links (1 or 2) */
  navColumns: 1 | 2;
  /** Copyright text template — {{year}} and {{siteName}} are replaced */
  copyrightText: string;
  /** Navigation heading label */
  navHeading: string;
  /** Social media links shown below the subtitle */
  socialLinks: SocialLink[];
  /** Contact email shown in the footer (mailto) */
  email: string;
  /** Optional phone number */
  phone: string;
  /** Organisation / Verantwortlicher (Copyright-Zeile) */
  organizationName: string;
  /** Anschrift für die Copyright-Zeile, einzeilig */
  addressLine: string;
  /** V.i.S.d.P. — verantwortliche Person (Text hinter dem Label) */
  visdp: string;
  /** Ersteller-Credit: Name */
  creatorName: string;
  /** Ersteller-Credit: URL */
  creatorUrl: string;
};

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  navSource: "header",
  siteName: "",
  subtitle: "Ein CMS-Template mit Page-Builder, Blog und Terminverwaltung.",
  showThemeSwitcher: true,
  showPoweredBy: true,
  navColumns: 2,
  copyrightText: "© {{year}} {{siteName}}",
  navHeading: "Navigation",
  socialLinks: [],
  // Neutral defaults — greifen auch ohne system_settings-Row (Fresh-Setup).
  email: "kontakt@example.com",
  phone: "",
  organizationName: "",
  addressLine: "",
  visdp: "",
  creatorName: "",
  creatorUrl: "",
};
