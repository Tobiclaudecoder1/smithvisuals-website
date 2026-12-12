import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { chatModel, getChatSystemPrompt, isChatAiEnabled } from "@/lib/site/chat-knowledge";
import { readJsonBody } from "@/lib/security/input";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { resolveSiteUrlOrNull } from "@/lib/site-url";

// ---------------------------------------------------------------------------
// POST /api/public/chat — optionale KI-Antworten des Chat-Assistenten.
//
// Anonym erreichbar und kostet pro Aufruf echtes Geld (Anthropic-API). Deshalb:
//   - ohne ANTHROPIC_API_KEY gibt es den Endpunkt nicht (404), noch bevor
//     irgendetwas in die DB geschrieben wird
//   - Same-Origin-Prüfung wie beim Kontakt-Upload: fremde Seiten sollen uns
//     nicht als kostenlosen KI-Proxy einbinden
//   - zwei Rate-Limits über rateLimitGuard (IP + globales Budget), eins pro
//     10 Minuten und eins pro Tag — das globale Tagesbudget ist die Kostenbremse,
//     die auch ein Angreifer mit rotierendem X-Forwarded-For nicht umgeht
//   - harte Grenzen für Body, Nachrichtenlänge und Verlauf
//   - Datenschutz: kein Chatverlauf wird gespeichert, kein Nachrichtentext
//     geloggt. Gespeichert wird nur, was jeder öffentliche Endpunkt hat: der
//     Rate-Limit-Zähler je IP (rate_limits).
// ---------------------------------------------------------------------------

const ROUTE = "public/chat";

/** Maximale Länge einer Besucher-Nachricht. Muss zum maxLength im Widget passen. */
const MAX_USER_CHARS = 500;
/** Assistenten-Antworten aus dem Verlauf kommen vom Client und sind damit fälschbar. */
const MAX_ASSISTANT_CHARS = 1200;
/** Höchstens so viele Nachrichten Verlauf (inkl. der neuen Frage). */
const MAX_MESSAGES = 8;
const MAX_BODY_BYTES = 12 * 1024;
const MAX_OUTPUT_TOKENS = 400;

type ChatMessage = { role: "user" | "assistant"; content: string };

async function siteHost(): Promise<string | null> {
  const raw = (await resolveSiteUrlOrNull()) ?? "";
  try {
    return raw ? new URL(raw).host : null;
  } catch {
    return null;
  }
}

/** Verlauf prüfen: abwechselnd, beginnt und endet mit user, Längen begrenzt. */
function parseMessages(value: unknown): ChatMessage[] | string {
  if (!Array.isArray(value) || value.length === 0) return "Keine Nachricht.";
  if (value.length > MAX_MESSAGES) return "Verlauf zu lang.";
  const out: ChatMessage[] = [];
  for (const [i, raw] of value.entries()) {
    if (!raw || typeof raw !== "object") return "Ungültige Nachricht.";
    const { role, content } = raw as Record<string, unknown>;
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (role !== expected) return "Ungültiger Verlauf.";
    if (typeof content !== "string") return "Ungültige Nachricht.";
    const text = content.trim();
    if (!text) return "Leere Nachricht.";
    const max = role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS;
    if (text.length > max) return `Nachricht zu lang (max. ${max} Zeichen).`;
    out.push({ role: expected, content: text });
  }
  if (out[out.length - 1].role !== "user") return "Ungültiger Verlauf.";
  return out;
}

export async function POST(request: Request) {
  // Ohne Key gibt es keine KI-Ebene — das Widget zeigt dann gar kein Freitextfeld.
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey || !isChatAiEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const expectedHost = await siteHost();
  if (expectedHost) {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== expectedHost) {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
    }
  }

  // Kurzfenster: 12 Fragen / 10 min je IP, global 150 / 10 min.
  const limited = await rateLimitGuard({
    route: ROUTE,
    maxAttempts: 12,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
    headers: request.headers,
    globalMaxAttempts: 150,
    message: "Gerade zu viele Fragen",
  });
  if (limited) return limited;

  // Tagesbudget: 40 Fragen je IP, global 600 — die eigentliche Kostenobergrenze.
  const dailyLimited = await rateLimitGuard({
    route: `${ROUTE}:day`,
    maxAttempts: 40,
    windowSeconds: 86400,
    blockDurationSeconds: 86400,
    headers: request.headers,
    globalMaxAttempts: Number(process.env.CHAT_GLOBAL_MAX_PER_DAY) || 600,
    message: "Das Tageskontingent des Assistenten ist erschöpft",
  });
  if (dailyLimited) return dailyLimited;

  const parsed = await readJsonBody<{ messages?: unknown }>(request, MAX_BODY_BYTES);
  if (!parsed.ok) return parsed.response;

  const messages = parseMessages(parsed.body?.messages);
  if (typeof messages === "string") {
    return NextResponse.json({ error: messages }, { status: 400 });
  }

  try {
    const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 20_000 });
    const response = await client.messages.create({
      model: chatModel(),
      max_tokens: MAX_OUTPUT_TOKENS,
      system: await getChatSystemPrompt(),
      messages,
    });

    const reply = response.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
      .trim();

    if (!reply) {
      return NextResponse.json({ error: "Keine Antwort erhalten." }, { status: 502 });
    }

    return NextResponse.json({ ok: true, data: { reply } });
  } catch (error) {
    // Nur Fehlerklasse/Status ins Log — nie den Nachrichtentext.
    const status = error instanceof Anthropic.APIError ? error.status : undefined;
    console.error(
      `[public/chat] Anthropic-Aufruf fehlgeschlagen: ${error instanceof Error ? error.name : "unknown"}${status ? ` (${status})` : ""}`,
    );
    return NextResponse.json({ error: "Der Assistent ist gerade nicht erreichbar." }, { status: 502 });
  }
}
