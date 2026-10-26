import { NextResponse } from "next/server";

/**
 * Input caps for PUBLIC write endpoints — the trust boundary where the caller
 * is anonymous and the payload lands in unbounded `text`/`jsonb` columns.
 *
 * `next.config.ts` sets `proxyClientMaxBodySize: "50mb"` for media uploads; a
 * booking or a review has no business being anywhere near that. Without a cap
 * here a single anonymous POST can write ~1 MB of text, which turns any
 * rate-limit gap into direct database growth (proven live: a 900 KB
 * registration was stored verbatim).
 */
export const MAX_JSON_BODY_BYTES = 32 * 1024;

/** Thrown by the helpers below; routes map it to a 400. */
export class InvalidInput extends Error {}

function tooLarge(maxBytes: number) {
  return NextResponse.json(
    { error: `Anfrage zu groß (max. ${Math.floor(maxBytes / 1024)} KB).` },
    { status: 413 },
  );
}

/**
 * Read and size-cap a JSON request body. Returns the parsed body or a
 * ready-made error response — never both.
 *
 * When the client omits Content-Length we buffer the body before
 * measuring it, so the real ceiling is the proxy's 50mb, not `maxBytes`.
 * That still costs the attacker nothing but memory for one request and writes
 * nothing to the DB. Swap in a streaming reader that aborts mid-body if
 * memory pressure from that ever shows up.
 */
export async function readJsonBody<T>(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<{ ok: true; body: T } | { ok: false; response: NextResponse }> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, response: tooLarge(maxBytes) };
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch (error) {
    console.error("[input] reading request body failed:", error);
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid request body." }, { status: 400 }),
    };
  }

  if (Buffer.byteLength(raw) > maxBytes) {
    return { ok: false, response: tooLarge(maxBytes) };
  }

  try {
    return { ok: true, body: JSON.parse(raw) as T };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }),
    };
  }
}

/**
 * Trimmed free-text field, length-capped. REJECTS rather than truncates —
 * silently storing half of what someone typed is its own bug.
 */
export function text(
  value: unknown,
  field: string,
  opts: { max: number; required?: boolean },
): string | null {
  if (value === undefined || value === null || value === "") {
    if (opts.required) throw new InvalidInput(`Feld "${field}" ist erforderlich.`);
    return null;
  }
  if (typeof value !== "string") {
    throw new InvalidInput(`Feld "${field}" muss Text sein.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    if (opts.required) throw new InvalidInput(`Feld "${field}" ist erforderlich.`);
    return null;
  }
  if (trimmed.length > opts.max) {
    throw new InvalidInput(`Feld "${field}" ist zu lang (max. ${opts.max} Zeichen).`);
  }
  return trimmed;
}

/**
 * Validated, normalised email. 254 is the RFC 5321 maximum for a full address.
 * A shape check, not a deliverability check — the only real proof is
 * a mail that arrives, and none of these endpoints needs that today.
 */
export function email(value: unknown, field = "email"): string {
  const raw = text(value, field, { max: 254, required: true })!;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    throw new InvalidInput(`Feld "${field}" ist keine gültige E-Mail-Adresse.`);
  }
  return raw.toLowerCase();
}

/**
 * Cap a free-form JSON blob (`form_data` & friends) that goes into a jsonb
 * column. The body cap above already bounds the total; this keeps one field
 * from eating all of it and rejects non-objects.
 */
export function jsonObject(
  value: unknown,
  field: string,
  maxBytes = 8 * 1024,
): Record<string, unknown> | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new InvalidInput(`Feld "${field}" muss ein Objekt sein.`);
  }
  if (Buffer.byteLength(JSON.stringify(value)) > maxBytes) {
    throw new InvalidInput(
      `Feld "${field}" ist zu groß (max. ${Math.floor(maxBytes / 1024)} KB).`,
    );
  }
  return value as Record<string, unknown>;
}

/** `InvalidInput` -> 400, anything else -> rethrow. */
export function invalidInputResponse(error: unknown): NextResponse | null {
  return error instanceof InvalidInput
    ? NextResponse.json({ error: error.message }, { status: 400 })
    : null;
}
