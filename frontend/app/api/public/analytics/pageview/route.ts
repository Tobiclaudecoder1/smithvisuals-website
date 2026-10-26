import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { pageViewEvents } from "@/lib/db/schema";
import { parseUserAgent } from "@/lib/analytics/user-agent-parser";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { readJsonBody } from "@/lib/security/input";
import { getModuleConfig } from "@/lib/modules/module-store";

type PageViewPayload = {
  path?: unknown;
  query?: unknown;
  routeGroup?: unknown;
  title?: unknown;
  referrer?: unknown;
  utm_source?: unknown;
  utm_medium?: unknown;
  utm_campaign?: unknown;
  utm_term?: unknown;
  utm_content?: unknown;
  sessionId?: unknown;
  visitorId?: unknown;
};

function sanitizeText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function sanitizePath(value: unknown) {
  const maybe = sanitizeText(value, 512);
  if (!maybe) return null;
  if (!maybe.startsWith("/")) return null;
  return maybe;
}

function sanitizeRouteGroup(value: unknown) {
  const group = sanitizeText(value, 32);
  if (!group) return "default";

  const normalized = group.toLowerCase();
  if (["default", "landing", "admin", "other"].includes(normalized)) {
    return normalized;
  }

  return "other";
}

function normalizeReferrerUrl(value: unknown) {
  const maybe = sanitizeText(value, 2048);
  if (!maybe) return { url: null as string | null, host: null as string | null };

  try {
    const parsed = new URL(maybe);
    return {
      url: parsed.toString().slice(0, 2048),
      host: parsed.host.slice(0, 255),
    };
  } catch {
    return { url: null as string | null, host: null as string | null };
  }
}

export async function POST(request: Request) {
  const config = await getModuleConfig();
  if (!config.analytics) {
    return NextResponse.json(
      { error: "Analytics module disabled" },
      { status: 404 },
    );
  }

  // No `subject`: a pageview consumes no scarce resource and the path is
  // caller-chosen, so there is nothing here an attacker cannot rotate. The
  // global bucket rateLimitGuard always adds is what bounds this route.
  const limited = await rateLimitGuard({
    route: "public/analytics/pageview",
    maxAttempts: 200,
    windowSeconds: 60,
    blockDurationSeconds: 300,
    headers: request.headers,
  });
  if (limited) return limited;

  if (process.env.NODE_ENV === "development") {
    return NextResponse.json({ ok: true, skipped: "development" });
  }

  const parsed = await readJsonBody<PageViewPayload>(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body ?? {};

  const path = sanitizePath(body.path);
  if (!path) {
    return NextResponse.json({ error: "Invalid path." }, { status: 400 });
  }

  const { url: referrerUrl, host: referrerHost } = normalizeReferrerUrl(body.referrer);
  const userAgent = sanitizeText(request.headers.get("user-agent"), 1024);

  // No IP is read, stored or sent anywhere — the consent text
  // promises "keine Weitergabe an Dritte", so there is no geo lookup and no
  // `ip` column. Want country stats? Use a local MaxMind DB, disclose it in
  // the Datenschutzerklärung and in lib/cookies/types.ts first.
  const uaInfo = parseUserAgent(userAgent);

  try {
    await db.insert(pageViewEvents).values({
      routeGroup: sanitizeRouteGroup(body.routeGroup),
      path,
      query: sanitizeText(body.query, 1024),
      pageTitle: sanitizeText(body.title, 300),
      referrerUrl,
      referrerHost,
      utmSource: sanitizeText(body.utm_source, 150),
      utmMedium: sanitizeText(body.utm_medium, 150),
      utmCampaign: sanitizeText(body.utm_campaign, 200),
      utmTerm: sanitizeText(body.utm_term, 200),
      utmContent: sanitizeText(body.utm_content, 200),
      sessionId: sanitizeText(body.sessionId, 120),
      visitorId: sanitizeText(body.visitorId, 120),
      userAgent,
      deviceType: uaInfo.deviceType,
      browser: uaInfo.browser,
      os: uaInfo.os,
    });
  } catch (error) {
    console.error("[public/analytics/pageview] insert failed:", error);
    return NextResponse.json({ error: "Insert failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
