import { HOME_PAGE_SLUG } from "./page-types";
import { normalizeBuilderSlug } from "./reserved-slugs";

export type JsonObject = Record<string, unknown>;

export function isJsonObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizeJsonObject(value: unknown): JsonObject {
  if (isJsonObject(value)) {
    return value;
  }

  return {};
}

export function parseJsonObject(raw: string, fieldName: string): JsonObject {
  if (!raw.trim()) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${fieldName} must be valid JSON.`);
  }

  if (!isJsonObject(parsed)) {
    throw new Error(`${fieldName} must be a JSON object.`);
  }

  return parsed;
}

export function mergeJsonObjects(base: unknown, override: unknown): unknown {
  if (override === undefined) return base;
  if (Array.isArray(override)) return override;

  if (isJsonObject(base) && isJsonObject(override)) {
    const next: JsonObject = { ...base };

    Object.entries(override).forEach(([key, value]) => {
      next[key] = mergeJsonObjects(base[key], value);
    });

    return next;
  }

  return override;
}

export function normalizePageTargetKey(input: string) {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || trimmed === "/" || trimmed === "index" || trimmed === "root") {
    return HOME_PAGE_SLUG;
  }

  if (trimmed.startsWith("/")) {
    const routePart = trimmed.replace(/^\/+|\/+$/g, "");
    if (!routePart) return HOME_PAGE_SLUG;
    return normalizeBuilderSlug(routePart.replace(/\//g, "-"));
  }

  return normalizeBuilderSlug(trimmed);
}

export function normalizeScope(input: string | null | undefined) {
  const normalized = (input ?? "").trim().toLowerCase();
  return normalized || "default";
}

export function isMissingTableError(message: string, table: string) {
  const text = message.toLowerCase();
  return (
    ((text.includes("relation") || text.includes("table")) && text.includes("does not exist")) ||
    text.includes(table.toLowerCase())
  );
}

export function isMissingColumnError(message: string, columnName: string) {
  const text = message.toLowerCase();
  return text.includes("column") && text.includes(columnName.toLowerCase());
}
