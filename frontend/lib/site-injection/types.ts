/** A single external script entry */
export type ScriptEntry = {
  id: string;
  /** Human-readable label */
  label: string;
  /** Full URL or inline script content */
  src: string;
  /** Where to inject */
  position: "head" | "body-start" | "body-end";
  /** Load strategy */
  strategy: "async" | "defer" | "blocking" | "inline";
  /** Only load when this cookie category is accepted */
  requiredCookieCategory: string;
  /** Active toggle */
  enabled: boolean;
};

/** Global custom CSS + scripts config */
export type SiteInjectionConfig = {
  /** Custom CSS injected globally */
  customCss: string;
  /** External scripts */
  scripts: ScriptEntry[];
};

export const DEFAULT_SITE_INJECTION_CONFIG: SiteInjectionConfig = {
  customCss: "",
  scripts: [],
};
