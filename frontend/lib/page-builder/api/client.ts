import type { SavePagePayload, SavePageResponse } from "@/lib/page-builder/types";

export async function saveBuilderPageRequest(
  slug: string,
  payload: SavePagePayload,
): Promise<SavePageResponse> {
  const response = await fetch(`/api/admin/page-builder/${slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      typeof body?.error === "string" ? body.error : "Save failed",
    );
  }

  return (await response.json()) as SavePageResponse;
}
