import { revalidateTag } from "next/cache";

export const LEGAL_PAGES_TAG = "legal:pages";

export function legalPageTag(key: string) {
  return `legal:page:${key}`;
}

export function revalidateLegalPages(key?: string) {
  revalidateTag(LEGAL_PAGES_TAG, "max");
  if (key) {
    revalidateTag(legalPageTag(key), "max");
  }
}
