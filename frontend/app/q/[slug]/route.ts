import { NextResponse, after } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getQrCodeBySlug, recordScan } from "@/lib/qr-codes/repository";
import { parseUserAgent } from "@/lib/analytics/user-agent-parser";

export const dynamic = "force-dynamic";

function sanitizeText(value: string | null, maxLength: number): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

function normalizeReferrer(value: string | null) {
  const maybe = sanitizeText(value, 2048);
  if (!maybe) return { url: null as string | null, host: null as string | null };
  try {
    const parsed = new URL(maybe);
    return { url: parsed.toString().slice(0, 2048), host: parsed.host.slice(0, 255) };
  } catch {
    return { url: null as string | null, host: null as string | null };
  }
}

/** Make sure the destination is an absolute, navigable URL. */
function normalizeTarget(target: string): string {
  const trimmed = target.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return trimmed;
  return `https://${trimmed}`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  // Modul aus -> kein Redirect, kein Scan-Log: die Kurz-URL existiert nicht.
  const config = await getModuleConfig();
  if (!config.qrCodes) {
    return new NextResponse("Not found", { status: 404 });
  }

  const origin = new URL(request.url).origin;

  let code;
  try {
    code = await getQrCodeBySlug(slug);
  } catch (error) {
    console.error(`[qr] lookup failed for slug "${slug}"`, error);
    return NextResponse.redirect(origin, 307);
  }

  // Unknown or disabled code → bounce to the homepage instead of erroring.
  if (!code || !code.is_active) {
    return NextResponse.redirect(origin, 307);
  }

  const userAgent = sanitizeText(request.headers.get("user-agent"), 1024);
  const referrer = normalizeReferrer(request.headers.get("referer"));

  // Log the scan AFTER responding so the redirect isn't blocked by the insert.
  // No visitor IP is read or stored — see the analytics pageview route.
  after(async () => {
    try {
      const ua = parseUserAgent(userAgent);
      await recordScan({
        qr_code_id: code.id,
        user_agent: userAgent,
        referrer_url: referrer.url,
        referrer_host: referrer.host,
        device_type: ua.deviceType,
        browser: ua.browser,
        os: ua.os,
      });
    } catch (error) {
      // Tracking is best-effort; never let it break the redirect.
      console.error(`[qr] scan tracking failed for slug "${slug}"`, error);
    }
  });

  return NextResponse.redirect(normalizeTarget(code.target_url), 307);
}
