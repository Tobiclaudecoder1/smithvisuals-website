export type BuilderComponentCategory =
  | "all"
  | "hero"
  | "pricing"
  | "social-proof"
  | "media"
  | "forms"
  | "layout"
  | "utility"
  | "animated"
  | "content";

export const BUILDER_COMPONENT_CATEGORY_OPTIONS: Array<{
  key: BuilderComponentCategory;
  label: string;
}> = [
  { key: "all", label: "All" },
  { key: "hero", label: "Hero" },
  { key: "pricing", label: "Pricing" },
  { key: "social-proof", label: "Social Proof" },
  { key: "media", label: "Media" },
  { key: "forms", label: "Forms" },
  { key: "layout", label: "Layout" },
  { key: "utility", label: "Utility" },
  { key: "animated", label: "Animated" },
  { key: "content", label: "Content" },
];

export function getBuilderComponentCategoryLabel(category: BuilderComponentCategory) {
  return (
    BUILDER_COMPONENT_CATEGORY_OPTIONS.find((item) => item.key === category)?.label ??
    "Other"
  );
}

export function inferBuilderComponentCategory(
  keyInput: string | null | undefined,
  nameInput?: string | null,
): Exclude<BuilderComponentCategory, "all"> {
  const key = (keyInput ?? "").toLowerCase();
  const name = (nameInput ?? "").toLowerCase();
  const haystack = `${key} ${name}`;

  if (haystack.includes("animated")) return "animated";
  if (haystack.includes("hero")) return "hero";
  if (/(pricing|price|plan|package)/.test(haystack)) return "pricing";
  if (/(testimonial|customer|success|trust|social|quote|proof)/.test(haystack)) {
    return "social-proof";
  }
  if (/(instagram|gallery|video|image|logo|carousel|map)/.test(haystack)) return "media";
  if (/(faq|newsletter|contact|login|form)/.test(haystack)) return "forms";
  if (/(landing_page|section|divider|split|timeline|process|steps|grid|bento)/.test(haystack)) {
    return "layout";
  }
  if (/(custom_html|scroll_progress|fixed_section_jump|announcement|metric|stats|kpi|cta)/.test(haystack)) {
    return "utility";
  }

  return "content";
}
