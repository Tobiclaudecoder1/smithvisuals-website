export type NavbarConfig = {
  /** Logo image URL for light mode */
  logoSrc: string;
  /** Alt text for the logo image */
  logoAlt: string;
  /** Logo image URL for dark mode — falls back to logoSrc if empty */
  logoSrcDark: string;
};

export const DEFAULT_NAVBAR_CONFIG: NavbarConfig = {
  logoSrc: "",
  logoAlt: "",
  logoSrcDark: "",
};
