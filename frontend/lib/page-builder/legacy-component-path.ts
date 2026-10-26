export const LEGACY_DB_COMPONENT_PREFIX = "__db_html__:";

export function encodeLegacyTemplateHtmlToPath(html: string) {
  return `${LEGACY_DB_COMPONENT_PREFIX}${Buffer.from(html, "utf8").toString("base64url")}`;
}

export function decodeLegacyTemplateHtmlFromPath(pathValue: string | null | undefined) {
  if (!pathValue || !pathValue.startsWith(LEGACY_DB_COMPONENT_PREFIX)) {
    return null;
  }

  const encoded = pathValue.slice(LEGACY_DB_COMPONENT_PREFIX.length);
  if (!encoded) return null;

  try {
    return Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export function isLegacyDbHtmlPath(pathValue: string | null | undefined) {
  return Boolean(pathValue?.startsWith(LEGACY_DB_COMPONENT_PREFIX));
}
