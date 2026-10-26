import type { BuilderStatus } from "@/lib/page-builder/types";

export function nullableText(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function nullableNumber(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

export function normalizeStatus(value: unknown): BuilderStatus {
  return value === "published" ? "published" : "draft";
}
