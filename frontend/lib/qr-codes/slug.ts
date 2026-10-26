const SLUG_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Normalize arbitrary text into a slug-safe string (a-z, 0-9, dashes). */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Generate a random short code (e.g. for the redirect slug). */
export function randomSlug(length = 7): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[Math.floor(Math.random() * SLUG_ALPHABET.length)];
  }
  return out;
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9-]{2,64}$/.test(slug);
}
