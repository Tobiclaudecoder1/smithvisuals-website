// ---------------------------------------------------------------------------
// Image credits registry — attribution metadata for third-party (licensed)
// images. Keyed by the image's PUBLIC PATH (the same value stored in
// nav_items.image_url / page props). This is the single source of truth that
// drives the <CreditedImage> attribution badge and the /bildnachweise page.
//
// Own / commissioned photos are intentionally NOT listed: they need no
// third-party credit.
// ---------------------------------------------------------------------------

export type ImageCredit = {
  /** Photographer / author as required by the licence. */
  author: string;
  /** Short licence name, e.g. "CC BY-SA 4.0". */
  license: string;
  /** Deed URL for the licence. */
  licenseUrl?: string;
  /** Source page (e.g. the Wikimedia Commons file page). */
  source?: string;
  /** Human-readable title of the work. */
  title?: string;
};

// Empty by default — add an entry here per licensed third-party image, keyed
// by its public path, once you have one.
export const IMAGE_CREDITS: Record<string, ImageCredit> = {};

/** Look up the credit for an image by its public path. Returns null if none. */
export function getImageCredit(src?: string | null): ImageCredit | null {
  if (!src) return null;
  return IMAGE_CREDITS[src] ?? null;
}

/** All credits, for the /bildnachweise page. */
export function listImageCredits(): Array<{ src: string; credit: ImageCredit }> {
  return Object.entries(IMAGE_CREDITS).map(([src, credit]) => ({ src, credit }));
}
